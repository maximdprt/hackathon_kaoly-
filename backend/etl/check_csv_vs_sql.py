"""Offline check (no DB needed): every backend/out/<table>.csv header matches the columns of
`create table brevane.<table>` in backend/sql/*.sql (identity/generated columns excluded), and values
parse as the declared type. Also checks primary-key uniqueness and NOT NULL.

    python -I backend/etl/check_csv_vs_sql.py [table ...]
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import pandas as pd

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

BACKEND = Path(__file__).resolve().parent.parent
TABLE_RE = re.compile(r"create table if not exists brevane\.(\w+)\s*\((.*?)\n\);", re.S | re.I)
SKIP = ("primary key", "unique", "constraint", "check", "foreign key")


def parse_sql() -> dict:
    tables = {}
    for f in sorted((BACKEND / "sql").glob("*.sql")):
        for name, body in TABLE_RE.findall(f.read_text(encoding="utf-8")):
            cols, pk = [], []
            for line in body.splitlines():
                line = re.sub(r"--.*", "", line).strip().rstrip(",")
                if not line:
                    continue
                low = line.lower()
                m = re.match(r"primary key\s*\(([^)]*)\)", low)
                if m:
                    pk = [c.strip() for c in m.group(1).split(",")]
                    continue
                if low.startswith(SKIP) or low.startswith("("):
                    continue
                parts = line.split()
                if len(parts) < 2:
                    continue  # continuation line (e.g. generated expression)
                col, typ = parts[0], parts[1].lower()
                generated = "generated" in low
                if "primary key" in low:
                    pk = [col]
                cols.append(dict(name=col, type=typ, notnull="not null" in low or "primary key" in low,
                                 skip=generated))
            tables[name] = dict(cols=cols, pk=pk, file=f.name)
    return tables


CHECKS = {
    "date": lambda s: s.str.match(r"^\d{4}-\d{2}-\d{2}$"),
    "timestamptz": lambda s: s.str.match(r"^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?([+-]\d{2}(:\d{2})?|Z)?$"),
    "time": lambda s: s.str.match(r"^\d{1,2}:\d{2}(:\d{2})?$"),
    "integer": lambda s: s.str.match(r"^-?\d+$"),
    "bigint": lambda s: s.str.match(r"^-?\d+$"),
    "boolean": lambda s: s.isin(["true", "false"]),
    "numeric": lambda s: s.str.match(r"^-?\d+(\.\d+)?$"),
    "text[]": lambda s: s.str.match(r"^\{.*\}$"),
}


def main() -> int:
    tables = parse_sql()
    only = set(sys.argv[1:])
    errors = 0
    for csv in sorted((BACKEND / "out").glob("*.csv")):
        t = csv.stem
        if only and t not in only:
            continue
        raw = csv.read_bytes()[:3]
        if raw == b"\xef\xbb\xbf":
            print(f"FAIL {t}: BOM in CSV"); errors += 1
        if t not in tables:
            print(f"FAIL {t}: no create table in backend/sql"); errors += 1; continue
        spec = tables[t]
        expected = [c["name"] for c in spec["cols"] if not c["skip"]]
        # identity / generated columns are flagged skip=True and not expected in the CSV
        df = pd.read_csv(csv, dtype=str, keep_default_na=False)
        header = list(df.columns)
        if header != expected:
            print(f"FAIL {t}: header != SQL columns\n   csv: {header}\n   sql: {expected}"); errors += 1; continue
        bad = []
        for c in spec["cols"]:
            if c["skip"]:
                continue
            s = df[c["name"]]
            filled = s[s != ""]
            if c["notnull"] and (s == "").any():
                bad.append(f"{c['name']}: {(s == '').sum()} empty in NOT NULL")
            typ = c["type"].split("(")[0]
            chk = CHECKS.get(typ)
            if chk is not None and len(filled):
                ko = ~chk(filled)
                if ko.any():
                    bad.append(f"{c['name']} ({typ}): {int(ko.sum())} bad e.g. {filled[ko].head(2).tolist()}")
        if spec["pk"] and all(p in df.columns for p in spec["pk"]):
            d = df.duplicated(spec["pk"]).sum()
            if d:
                bad.append(f"primary key {spec['pk']}: {d} duplicates")
        if bad:
            errors += 1
            print(f"FAIL {t}:"); [print("   ", b) for b in bad]
        else:
            print(f"ok   {t:28s} {len(df):>8,d} rows, {len(header)} cols ({spec['file']})")
    print("ALL OK" if not errors else f"{errors} problem(s)")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
