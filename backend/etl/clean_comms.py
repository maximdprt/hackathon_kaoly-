"""Clean Brévane communications data -> backend/out/{emails,teams_messages,calls}.csv

Run from anywhere:  python -I backend/etl/clean_comms.py [--data <path to data room /data>]
Default data path: $BREVANE_DATA, else ../kaoly-hackathon-2026/data next to this repo.
Stdlib only. Output CSV columns == brevane.<table> columns (minus generated `fts`),
text[] written as Postgres array literals, empty -> NULL (unquoted empty field).
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "backend" / "out"
PARIS = ZoneInfo("Europe/Paris")
BREVANE_DOMAIN = "@brevane-fc.fr"

EMAIL_COLS = ["email_id", "thread_id", "mailbox", "sent_at", "from_address", "to_address", "direction",
              "counterparty_address", "subject", "body", "attachment_names", "site", "client_ids",
              "client_match", "invoice_refs", "quote_refs", "contract_refs", "visit_refs",
              "equipment_ids", "part_refs", "warranty_refs"]
TEAMS_COLS = ["message_id", "sent_at", "channel", "author_id", "reply_to_id", "body", "site", "client_ids",
              "client_match", "invoice_refs", "quote_refs", "contract_refs", "visit_refs",
              "equipment_ids", "part_refs"]
CALL_COLS = ["call_id", "started_at", "queue", "site", "caller_number", "caller_number_norm", "client_id",
             "client_id_inferred", "wait_s", "answered", "duration_s", "agent_id", "reason", "note"]

# ---------------------------------------------------------------- reference extraction
REF_PATTERNS = {
    "client_ids": re.compile(r"\b(?:CLI-\d{5}|411LY\d{4})\b"),
    "invoice_refs": re.compile(r"\b(?:FA\d{4}-\d{6}|LY-F\d{4}-\d{5})\b"),
    "quote_refs": re.compile(r"\b(?:DV\d{2}-\d{5}|DLY-\d{6})\b"),
    "contract_refs": re.compile(r"\bCT-(?:IDF|LY)-\d{4}\b"),
    "visit_refs": re.compile(r"\b(?:INT-IDF-\d{4}-\d{5}|LY\d{2}-\d{4}|PLAN-\d{4}-\d{4})\b"),
    "equipment_ids": re.compile(r"\bEQ-\d{6}\b"),
    # spare-part SKUs: FAMILY-BRAND-NNN (COMP-POL-100, INT-UNI-156). 3-5 letter family excludes CT-/LY-.
    "part_refs": re.compile(r"\b[A-Z]{3,5}-[A-Z]{3}-\d{3}\b"),
    "warranty_refs": re.compile(r"\bGAR-\d{5}\b"),
}
LYON_REF = re.compile(r"\b(?:411LY|LY-F|DLY-|CT-LY-|LY\d{2}-\d{4})")
IDF_REF = re.compile(r"\b(?:CLI-|FA\d{4}-|DV\d{2}-|CT-IDF-|INT-IDF-)")


def extract_refs(text: str, keys) -> dict[str, list[str]]:
    out = {}
    for k in keys:
        seen = dict.fromkeys(REF_PATTERNS[k].findall(text))  # ordered unique
        out[k] = list(seen)
    return out


def site_from_refs(text: str):
    ly, idf = bool(LYON_REF.search(text)), bool(IDF_REF.search(text))
    if ly and not idf:
        return "lyon"
    if idf and not ly:
        return "idf"
    return None


# ---------------------------------------------------------------- formatting helpers
def clean_text(v):
    if v is None:
        return None
    s = str(v).replace("\x00", "").replace("\r\n", "\n").replace("\r", "\n").strip()
    return s or None


def ts(v):
    """Naive local timestamp -> ISO with Europe/Paris offset (DST-aware)."""
    v = clean_text(v)
    if not v:
        return None
    dt = datetime.fromisoformat(v.replace(" ", "T"))
    return dt.replace(tzinfo=PARIS).isoformat(sep=" ")


def pg_array(items) -> str:
    if not items:
        return "{}"
    esc = ['"' + str(x).replace("\\", "\\\\").replace('"', '\\"') + '"' for x in items]
    return "{" + ",".join(esc) + "}"


def digits(v):
    d = re.sub(r"\D", "", v or "")
    return d or None


def write_csv(path: Path, cols, rows):
    with path.open("w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
        w.writerow(cols)
        for r in rows:
            out = []
            for c in cols:
                v = r.get(c)
                if isinstance(v, list):
                    v = pg_array(v)
                elif isinstance(v, bool):
                    v = "true" if v else "false"
                out.append("" if v is None else v)
            w.writerow(out)


# ---------------------------------------------------------------- client directory (read-only use of CRM exports)
def load_clients(data: Path):
    """Returns (email -> set(ids), lowercase name -> set(ids), phone digits -> set(ids))."""
    by_email, by_name, by_phone = defaultdict(set), defaultdict(set), defaultdict(set)
    with (data / "crm" / "clients_idf_sellsy.csv").open(encoding="utf-8", newline="") as f:
        for r in csv.DictReader(f):
            cid = clean_text(r.get("id_client"))
            if not cid:
                continue
            if clean_text(r.get("email")):
                by_email[r["email"].strip().lower()].add(cid)
            if clean_text(r.get("raison_sociale")):
                by_name[norm_name(r["raison_sociale"])].add(cid)
            if digits(r.get("telephone")):
                by_phone[digits(r["telephone"])].add(cid)
    with (data / "crm" / "clients_lyon_ebp.csv").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f, delimiter=";"):
            cid = clean_text(r.get("Code"))
            if not cid:
                continue
            if clean_text(r.get("Nom")):
                by_name[norm_name(r["Nom"])].add(cid)
            if digits(r.get("Tél")):
                by_phone[digits(r["Tél"])].add(cid)
    return by_email, by_name, by_phone


def norm_name(s: str) -> str:
    return re.sub(r"\s+", " ", s.strip().lower())


class NameMatcher:
    """Exact, case-insensitive, word-bounded match of CRM client names inside free text."""

    def __init__(self, by_name):
        names = sorted((n for n in by_name if len(n) >= 8), key=len, reverse=True)
        self.by_name = by_name
        self.rx = re.compile(r"(?<!\w)(" + "|".join(map(re.escape, names)) + r")(?!\w)")

    def find(self, text: str) -> list[str]:
        if not text:
            return []
        ids = []
        for m in self.rx.findall(re.sub(r"\s+", " ", text.lower())):
            ids.extend(sorted(self.by_name[m]))
        return list(dict.fromkeys(ids))


# ---------------------------------------------------------------- emails
def clean_emails(data: Path, by_email, matcher, stats):
    rows, seen, dropped = [], set(), Counter()
    path = data / "messagerie" / "courriels.jsonl"
    n_in = 0
    with path.open(encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            n_in += 1
            try:
                e = json.loads(line)
            except json.JSONDecodeError:
                dropped["invalid json"] += 1
                continue
            eid = clean_text(e.get("id"))
            if not eid:
                dropped["missing id"] += 1
                continue
            if eid in seen:
                dropped["duplicate id"] += 1
                continue
            sent = ts(e.get("date"))
            if not sent:
                dropped["missing date"] += 1
                continue
            seen.add(eid)
            frm = (clean_text(e.get("de")) or "").lower() or None
            to = (clean_text(e.get("a")) or "").lower() or None
            mailbox = (clean_text(e.get("boite")) or "").lower()
            from_int = bool(frm and frm.endswith(BREVANE_DOMAIN))
            to_int = bool(to and to.endswith(BREVANE_DOMAIN))
            direction = "internal" if from_int and to_int else "outbound" if from_int else "inbound"
            counterparty = None if direction == "internal" else (to if from_int else frm)
            subject, body = clean_text(e.get("objet")), clean_text(e.get("corps"))
            atts = [a for a in (clean_text(x) for x in (e.get("pieces_jointes") or [])) if a]
            blob = " ".join(x for x in (subject, body, " ".join(atts)) if x)
            refs = extract_refs(blob, [k for k in REF_PATTERNS])

            ids_email = sorted(by_email.get(counterparty, ())) if counterparty else []
            ids_name = matcher.find(" ".join(x for x in (subject, body) if x)) if direction != "internal" else []
            ids_text = refs.pop("client_ids")
            client_ids = list(dict.fromkeys(ids_text + ids_email + ids_name))
            how = "+".join(m for m, v in (("text", ids_text), ("email", ids_email), ("name", ids_name)) if v) or None

            if mailbox.startswith("sav-lyon@"):
                site = "lyon"
            elif mailbox.startswith("sav@"):
                site = "idf"
            else:
                site = site_from_refs(blob + " " + " ".join(client_ids))
            rows.append(dict(email_id=eid, thread_id=clean_text(e.get("thread")), mailbox=mailbox, sent_at=sent,
                             from_address=frm, to_address=to, direction=direction, counterparty_address=counterparty,
                             subject=subject, body=body, attachment_names=atts, site=site,
                             client_ids=client_ids, client_match=how, **refs))
    stats["emails"] = (n_in, len(rows), dropped)
    return rows


# ---------------------------------------------------------------- teams
TEAMS_SITE = {"#dispatch-lyon": "lyon", "#lyon": "lyon", "#dispatch-idf": "idf"}


def clean_teams(data: Path, matcher, stats):
    rows, seen, dropped = [], set(), Counter()
    n_in = 0
    keys = [k for k in REF_PATTERNS if k not in ("client_ids", "warranty_refs")]
    with (data / "messagerie" / "teams.jsonl").open(encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            n_in += 1
            try:
                t = json.loads(line)
            except json.JSONDecodeError:
                dropped["invalid json"] += 1
                continue
            tid = clean_text(t.get("id"))
            if not tid or tid in seen:
                dropped["missing/duplicate id"] += 1
                continue
            sent = ts(t.get("date"))
            if not sent:
                dropped["missing date"] += 1
                continue
            seen.add(tid)
            body = clean_text(t.get("texte"))
            channel = (clean_text(t.get("canal")) or "").lower()
            refs = extract_refs(body or "", keys)
            ids = list(dict.fromkeys(REF_PATTERNS["client_ids"].findall(body or "") + matcher.find(body or "")))
            site = TEAMS_SITE.get(channel) or site_from_refs((body or "") + " " + " ".join(ids))
            rows.append(dict(message_id=tid, sent_at=sent, channel=channel, author_id=clean_text(t.get("auteur")),
                             reply_to_id=clean_text(t.get("reponse_a")), body=body, site=site,
                             client_ids=ids, client_match="name" if ids else None, **refs))
    ids = {r["message_id"] for r in rows}
    orphans = sum(1 for r in rows if r["reply_to_id"] and r["reply_to_id"] not in ids)
    stats["teams_messages"] = (n_in, len(rows), dropped)
    stats["teams_orphan_replies"] = orphans
    return rows


# ---------------------------------------------------------------- calls
QUEUE_SITE = {"SAV IDF": "idf", "SAV Lyon": "lyon"}


def to_int(v):
    v = clean_text(v)
    if v is None:
        return None
    try:
        return int(float(v.replace(",", ".")))
    except ValueError:
        return None


def clean_calls(data: Path, crm_phone, stats):
    dropped = Counter()
    with (data / "telephonie" / "appels_aircall.csv").open(encoding="utf-8", newline="") as f:
        raw = list(csv.DictReader(f))
    # phone -> client ids, from CRM phones and from calls that were already matched by Aircall
    phone_map = defaultdict(set, {k: set(v) for k, v in crm_phone.items()})
    for r in raw:
        p, c = digits(r.get("numero_appelant")), clean_text(r.get("client_ref"))
        if p and c:
            phone_map[p].add(c)
    rows, inferred = [], 0
    for i, r in enumerate(raw, 1):
        started = ts(r.get("date_heure"))
        if not started:
            dropped["missing timestamp"] += 1
            continue
        queue = clean_text(r.get("file"))
        if not queue:
            dropped["missing queue"] += 1
            continue
        ans = (clean_text(r.get("decroche")) or "").lower()
        if ans not in ("oui", "non"):
            dropped["unknown answered flag"] += 1
            continue
        num = clean_text(r.get("numero_appelant"))
        norm = digits(num)
        cid = clean_text(r.get("client_ref"))
        cid_inf = cid
        if not cid and norm and len(phone_map.get(norm, ())) == 1:
            cid_inf = next(iter(phone_map[norm]))
            inferred += 1
        site = QUEUE_SITE.get(queue)
        if site is None and cid_inf:
            site = "lyon" if cid_inf.startswith("411LY") else "idf" if cid_inf.startswith("CLI-") else None
        wait, dur = to_int(r.get("attente_s")), to_int(r.get("duree_s"))
        rows.append(dict(call_id=f"CALL-{i:07d}", started_at=started, queue=queue, site=site,
                         caller_number=num, caller_number_norm=norm, client_id=cid, client_id_inferred=cid_inf,
                         wait_s=wait if wait is None or wait >= 0 else None, answered=(ans == "oui"),
                         duration_s=dur if dur is None or dur >= 0 else None,
                         agent_id=clean_text(r.get("agent")), reason=(clean_text(r.get("motif")) or None),
                         note=clean_text(r.get("note"))))
    stats["calls"] = (len(raw), len(rows), dropped)
    stats["calls_client_inferred_from_phone"] = inferred
    return rows


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    default = os.environ.get("BREVANE_DATA") or str(REPO.parent / "kaoly-hackathon-2026" / "data")
    ap.add_argument("--data", default=default)
    data = Path(ap.parse_args().data)
    if not (data / "messagerie" / "courriels.jsonl").exists():
        sys.exit(f"data room not found at {data} (use --data or BREVANE_DATA)")
    OUT.mkdir(parents=True, exist_ok=True)

    by_email, by_name, by_phone = load_clients(data)
    matcher = NameMatcher(by_name)
    stats = {}

    emails = clean_emails(data, by_email, matcher, stats)
    write_csv(OUT / "emails.csv", EMAIL_COLS, emails)
    teams = clean_teams(data, matcher, stats)
    write_csv(OUT / "teams_messages.csv", TEAMS_COLS, teams)
    calls = clean_calls(data, by_phone, stats)
    write_csv(OUT / "calls.csv", CALL_COLS, calls)

    for t in ("emails", "teams_messages", "calls"):
        n_in, n_out, dropped = stats[t]
        print(f"{t:15s} in={n_in:6d} out={n_out:6d} dropped={sum(dropped.values())} {dict(dropped) or ''}")
    m = Counter(r["client_match"] for r in emails)
    print(f"emails with client_ids: {sum(1 for r in emails if r['client_ids'])}  by method {dict(m)}")
    print(f"emails site: {dict(Counter(r['site'] for r in emails))}")
    print(f"teams with client_ids: {sum(1 for r in teams if r['client_ids'])}; orphan replies: {stats['teams_orphan_replies']}")
    print(f"calls client_id raw: {sum(1 for r in calls if r['client_id'])}, "
          f"after phone inference: {sum(1 for r in calls if r['client_id_inferred'])} "
          f"(+{stats['calls_client_inferred_from_phone']})")
    print(f"written to {OUT}")


if __name__ == "__main__":
    main()
