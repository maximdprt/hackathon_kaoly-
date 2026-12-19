"""Shared loader: run backend/sql/*.sql in order, then TRUNCATE + COPY every backend/out/<table>.csv
into brevane.<table>.

    set DATABASE_URL=postgresql://...      (Supabase: Project Settings > Database > connection string)
    python -I backend/etl/load.py                     # all SQL + all CSVs
    python -I backend/etl/load.py --only clients,invoices
    python -I backend/etl/load.py --skip-sql          # data only
    python -I backend/etl/load.py --sql-only          # DDL/views only

CSV contract (written by clean_*.py): UTF-8 without BOM, comma-separated, header row = target column names
(identity / generated columns omitted), empty field = NULL, timestamps naive Europe/Paris.
DATABASE_URL is read from the environment and never printed.
"""
from __future__ import annotations

import argparse
import os
import sys
import time
from pathlib import Path

import psycopg
from psycopg import sql

BACKEND = Path(__file__).resolve().parent.parent
SQL_DIR = BACKEND / "sql"
OUT_DIR = BACKEND / "out"
SCHEMA = "brevane"
CHUNK = 1 << 20


def run_sql_files(conn: psycopg.Connection) -> None:
    for f in sorted(SQL_DIR.glob("*.sql")):
        t = time.time()
        with conn.transaction():
            conn.execute(f.read_text(encoding="utf-8"))
        print(f"  sql  {f.name:32s} ok ({time.time() - t:.1f}s)")


def table_columns(conn: psycopg.Connection, table: str) -> list[str]:
    rows = conn.execute(
        "select column_name from information_schema.columns where table_schema = %s and table_name = %s",
        (SCHEMA, table),
    ).fetchall()
    return [r[0] for r in rows]


def load_csv(conn: psycopg.Connection, path: Path) -> int:
    table = path.stem
    with path.open("r", encoding="utf-8", newline="") as fh:
        header = fh.readline().lstrip("\ufeff").rstrip("\r\n").split(",")
    cols = table_columns(conn, table)
    if not cols:
        raise SystemExit(f"table {SCHEMA}.{table} does not exist (CSV {path.name}); add it to a backend/sql/*.sql file")
    missing = [c for c in header if c not in cols]
    if missing:
        raise SystemExit(f"{path.name}: columns not in {SCHEMA}.{table}: {missing}")

    target = sql.Identifier(SCHEMA, table)
    copy_stmt = sql.SQL("copy {} ({}) from stdin with (format csv, header true, null '', encoding 'UTF8')").format(
        target, sql.SQL(", ").join(sql.Identifier(c) for c in header))
    with conn.transaction():
        conn.execute("set local timezone = 'Europe/Paris'")
        conn.execute(sql.SQL("truncate table {} restart identity").format(target))
        with conn.cursor() as cur:
            with cur.copy(copy_stmt) as copy, path.open("rb") as fh:
                while chunk := fh.read(CHUNK):
                    copy.write(chunk)
        n = conn.execute(sql.SQL("select count(*) from {}").format(target)).fetchone()[0]
    return n


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated table names to load (default: every CSV in backend/out)")
    ap.add_argument("--skip-sql", action="store_true", help="do not run backend/sql/*.sql")
    ap.add_argument("--sql-only", action="store_true", help="run SQL files only, load no data")
    a = ap.parse_args()

    dsn = os.environ.get("DATABASE_URL")
    env_file = Path(__file__).resolve().parent.parent / ".env"
    if not dsn and env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("DATABASE_URL=") and "[" not in line:
                dsn = line.split("=", 1)[1].strip().strip('"').strip("'")
    if not dsn:
        sys.exit("DATABASE_URL is not set (export it in your shell or load it from backend/.env yourself)")

    csvs = sorted(OUT_DIR.glob("*.csv"))
    if a.only:
        wanted = {t.strip() for t in a.only.split(",") if t.strip()}
        csvs = [p for p in csvs if p.stem in wanted]
        unknown = wanted - {p.stem for p in csvs}
        if unknown:
            sys.exit(f"no CSV in {OUT_DIR} for: {sorted(unknown)}")

    # prepare_threshold=None: safe behind the Supabase pooler (pgbouncer transaction mode)
    with psycopg.connect(dsn, autocommit=True, prepare_threshold=None, application_name="brevane-loader") as conn:
        if not a.skip_sql:
            print("Running SQL files:")
            run_sql_files(conn)
        if a.sql_only:
            return
        print("Loading CSVs:")
        for p in csvs:
            t = time.time()
            n = load_csv(conn, p)
            print(f"  copy {SCHEMA}.{p.stem:28s} {n:>8,d} rows ({time.time() - t:.1f}s)")
    print("Done.")


if __name__ == "__main__":
    main()
