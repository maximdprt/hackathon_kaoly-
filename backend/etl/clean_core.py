"""Clean the Brévane core tables (everything except communications) into COPY-ready CSVs.

Run from the repo root:
    python -I backend/etl/clean_core.py
    python -I backend/etl/clean_core.py --data C:/path/to/kaoly-hackathon-2026/data

Writes one CSV per table into backend/out/, header = table columns (see backend/sql/01_core_schema.sql).
Conventions: empty string = NULL, dates ISO yyyy-mm-dd, timestamps 'yyyy-mm-dd HH:MM:SS' in Europe/Paris
local time (load.py sets the session time zone before COPY), booleans true/false, arrays {A,B}.
"""
from __future__ import annotations

import argparse
import re
import sys
import unicodedata
from pathlib import Path

import warnings

import pandas as pd

warnings.filterwarnings("ignore", category=FutureWarning)

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # pragma: no cover
    pass

BACKEND = Path(__file__).resolve().parent.parent
REPO = BACKEND.parent
DEFAULT_DATA = REPO.parent / "kaoly-hackathon-2026" / "data"
OUT = BACKEND / "out"

EXPORT_DATE = pd.Timestamp("2026-12-01")
SITE_BY_AGENCE = {"Gennevilliers": "idf", "Vénissieux": "lyon"}
PART_REF_RE = re.compile(r"\b[A-Z]{3,6}-[A-Z]{3}-\d{3}\b")

STATS: list[tuple[str, int, int, str]] = []  # table, rows_in, rows_out, drop notes
NOTES: list[str] = []


# ----------------------------------------------------------------------------- helpers
def read(data: Path, rel: str, sep: str = ",") -> pd.DataFrame:
    df = pd.read_csv(data / rel, sep=sep, dtype=str, encoding="utf-8-sig", keep_default_na=False)
    df.columns = [c.strip() for c in df.columns]
    for c in df.columns:
        df[c] = df[c].str.strip()
    return df


def nul(s: pd.Series) -> pd.Series:
    """Trim; empty -> NA."""
    s = s.astype("string").str.strip()
    return s.mask(s == "", pd.NA)


_DATE_FORMATS = [
    (r"^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}$", "%Y-%m-%d %H:%M:%S"),
    (r"^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}$", "%Y-%m-%d %H:%M"),
    (r"^\d{4}-\d{2}-\d{2}$", "%Y-%m-%d"),
    (r"^\d{2}/\d{2}/\d{4} \d{2}:\d{2}$", "%d/%m/%Y %H:%M"),
    (r"^\d{2}/\d{2}/\d{2} \d{2}:\d{2}$", "%d/%m/%y %H:%M"),
    (r"^\d{2}/\d{2}/\d{4}$", "%d/%m/%Y"),
    (r"^\d{2}/\d{2}/\d{2}$", "%d/%m/%y"),
]


def parse_dt(s: pd.Series, label: str) -> pd.Series:
    """Parse mixed ISO / French dd/mm/yy(yy) [HH:MM] strings. Reports unparseable values."""
    s = s.fillna("").astype(str).str.strip().str.replace("T", " ", regex=False)
    out = pd.Series(pd.NaT, index=s.index, dtype="datetime64[ns]")
    for rx, fmt in _DATE_FORMATS:
        m = s.str.match(rx)
        if m.any():
            out[m] = pd.to_datetime(s[m], format=fmt, errors="coerce")
    bad = (s != "") & out.isna()
    if bad.any():
        NOTES.append(f"{label}: {int(bad.sum())} unparseable date value(s) set to NULL, e.g. {s[bad].head(3).tolist()}")
    return out


def fmt_date(s: pd.Series) -> pd.Series:
    return s.dt.strftime("%Y-%m-%d").astype("string").mask(s.isna(), pd.NA)


def fmt_ts(s: pd.Series) -> pd.Series:
    return s.dt.strftime("%Y-%m-%d %H:%M:%S").astype("string").mask(s.isna(), pd.NA)


def fr_num(s: pd.Series, label: str) -> pd.Series:
    """'1 140,00' / '11,15' / '15.81' -> float."""
    raw = s.fillna("").astype(str).str.strip()
    cleaned = raw.str.replace("\u00a0", "", regex=False).str.replace("\u202f", "", regex=False)
    cleaned = cleaned.str.replace(" ", "", regex=False).str.replace(",", ".", regex=False)
    out = pd.to_numeric(cleaned.mask(cleaned == ""), errors="coerce")
    bad = (raw != "") & out.isna()
    if bad.any():
        NOTES.append(f"{label}: {int(bad.sum())} unparseable number(s) set to NULL, e.g. {raw[bad].head(3).tolist()}")
    return out


def to_int(s: pd.Series, label: str) -> pd.Series:
    return fr_num(s, label).round().astype("Int64")


def money(s: pd.Series, label: str) -> pd.Series:
    return fr_num(s, label).round(2)


def to_bool(s: pd.Series, true_vals=("oui", "true", "1", "yes"), false_vals=("non", "false", "0", "no")) -> pd.Series:
    low = s.fillna("").astype(str).str.strip().str.lower()
    out = pd.Series(pd.NA, index=s.index, dtype="boolean")
    out[low.isin(true_vals)] = True
    out[low.isin(false_vals)] = False
    return out


def site_from_id(s: pd.Series) -> pd.Series:
    s = s.fillna("").astype(str)
    out = pd.Series(pd.NA, index=s.index, dtype="string")
    out[s.str.startswith(("CLI-", "INT-IDF", "CT-IDF", "FA", "DV"))] = "idf"
    out[s.str.startswith(("411LY", "LY", "CT-LY", "DLY"))] = "lyon"
    return out


def name_key(s: pd.Series) -> pd.Series:
    def k(x):
        if not isinstance(x, str) or not x:
            return pd.NA
        x = unicodedata.normalize("NFKD", x).encode("ascii", "ignore").decode().lower()
        return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", x)).strip()
    return s.map(k).astype("string")


def part_refs(text: pd.Series, catalog: set[str]) -> pd.Series:
    def f(t):
        if not isinstance(t, str):
            return "{}"
        refs = [r for r in dict.fromkeys(PART_REF_RE.findall(t.upper())) if r in catalog]
        return "{" + ",".join(refs) + "}"
    return text.map(f).astype("string")


def lyon_duration(s: pd.Series) -> pd.Series:
    def f(x):
        x = (x or "").strip().lower()
        m = re.match(r"^(\d+)\s*h\s*(\d{0,2})$", x)
        if m:
            return int(m.group(1)) * 60 + (int(m.group(2)) if m.group(2) else 0)
        try:
            return int(round(float(x.replace(",", "."))))
        except ValueError:
            return None
    return s.map(f).astype("Int64")


def write(df: pd.DataFrame, table: str, rows_in: int, drops: str = "") -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    out = df.copy()
    for c in out.columns:
        if str(out[c].dtype) == "boolean":
            out[c] = out[c].map({True: "true", False: "false"}).astype("string")
    out.to_csv(OUT / f"{table}.csv", index=False, encoding="utf-8", na_rep="", lineterminator="\n")
    STATS.append((table, rows_in, len(df), drops))


# ----------------------------------------------------------------------------- tables
def build(data: Path) -> None:
    # ---------- employees + technicians
    sal = read(data, "rh/salaries.csv")
    band = sal["cout_annuel_charge_tranche"].str.replace("\u202f", " ")
    nums = band.str.findall(r"\d+")
    bmin = nums.map(lambda n: int(n[0]) * 1000 if n else None)
    bmax = nums.map(lambda n: int(n[1]) * 1000 if len(n) > 1 else None)
    bmin = bmin.where(~band.str.startswith("<"), None)
    bmax = bmax.where(~band.str.startswith("<"), nums.map(lambda n: int(n[0]) * 1000 if n else None))
    emp = pd.DataFrame({
        "employee_id": sal["matricule"],
        "first_name": nul(sal["prenom"]),
        "last_name": nul(sal["nom"]),
        "initials": nul(sal["initiales"]),
        "job_title": nul(sal["poste"]),
        "department": nul(sal["service"]),
        "site": sal["site"].map(SITE_BY_AGENCE),
        "manager_id": nul(sal["manager"]),
        "hired_on": fmt_date(parse_dt(sal["date_entree"], "employees.hired_on")),
        "left_on": fmt_date(parse_dt(sal["date_sortie"], "employees.left_on")),
        "contract_type": nul(sal["contrat"]),
        "fte_pct": to_int(sal["temps_travail_pct"], "employees.fte_pct"),
        "tech_level": nul(sal["niveau_technique"]),
        "annual_cost_band": nul(sal["cout_annuel_charge_tranche"]),
        "annual_cost_min_eur": pd.Series(bmin, dtype="Int64"),
        "annual_cost_max_eur": pd.Series(bmax, dtype="Int64"),
        "email": nul(sal["email"]).str.lower(),
    })
    write(emp, "employees", len(sal))

    roster = read(data, "rh/planning_techniciens.csv")
    tech_ids = set(roster["matricule"]) | set(read(data, "stock/stock_vehicules.csv")["technicien"])
    is_tech = sal["service"].isin(["Technique", "Installation"]) | sal["matricule"].isin(tech_ids)
    techs = sal[is_tech].copy()
    shared = sal.groupby("initiales")["matricule"].apply(list)
    tech = pd.DataFrame({
        "technician_id": techs["matricule"],
        "initials": techs["initiales"],
        "full_name": techs["prenom"] + " " + techs["nom"],
        "site": techs["site"].map(SITE_BY_AGENCE),
        "job_title": techs["poste"],
        "department": techs["service"],
        "tech_level": nul(techs["niveau_technique"]),
        "hired_on": fmt_date(parse_dt(techs["date_entree"], "technicians.hired_on")),
        "left_on": fmt_date(parse_dt(techs["date_sortie"], "technicians.left_on")),
        "on_roster": techs["matricule"].isin(set(roster["matricule"])).astype("boolean"),
        "initials_shared_with": techs.apply(
            lambda r: "{" + ",".join(m for m in shared[r["initiales"]] if m != r["matricule"]) + "}"
            , axis=1).astype("string"),
    })
    # ambiguous = another *technical* employee on the same site carries the same initials
    tsite = techs.groupby(["site", "initiales"])["matricule"].transform("count")
    tech["initials_ambiguous"] = (tsite > 1).astype("boolean").values
    write(tech, "technicians", len(sal), "non-technical employees not included (dimension only)")

    rost = pd.DataFrame({
        "roster_date": fmt_date(parse_dt(roster["date"], "technician_roster.date")),
        "technician_id": roster["matricule"],
        "status": nul(roster["statut"]),
        "on_call": to_bool(roster["astreinte"]).fillna(False),
    })
    write(rost, "technician_roster", len(roster))

    # ---------- clients
    ci = read(data, "crm/clients_idf_sellsy.csv")
    cl = read(data, "crm/clients_lyon_ebp.csv", ";")
    reps = sal[sal["service"] == "Commerce"].groupby("initiales")["matricule"].agg(
        lambda m: m.iloc[0] if len(m) == 1 else pd.NA)
    clients_idf = pd.DataFrame({
        "client_id": ci["id_client"], "site": "idf", "source_system": "sellsy",
        "name": nul(ci["raison_sociale"]), "chain": nul(ci["enseigne_groupe"]), "segment": nul(ci["segment"]),
        "address": nul(ci["adresse"]), "postal_code": nul(ci["code_postal"]), "city": nul(ci["ville"]),
        "siret": nul(ci["siret"].str.replace(r"\D", "", regex=True)),
        "contact_name": nul(ci["contact_principal"]), "phone": nul(ci["telephone"]),
        "email": nul(ci["email"]).str.lower(),
        "sales_rep_id": nul(ci["commercial_id"]), "sales_rep_raw": nul(ci["commercial_id"]),
        "created_on": fmt_date(parse_dt(ci["date_creation"], "clients_idf.created_on")),
        "credit_limit_eur": pd.Series(pd.NA, index=ci.index, dtype="Float64"),
        "is_active": ci["statut"].str.lower().map({"actif": True, "inactif": False}).astype("boolean"),
    })
    clients_lyon = pd.DataFrame({
        "client_id": cl["Code"], "site": "lyon", "source_system": "ebp",
        "name": nul(cl["Nom"]), "chain": pd.NA, "segment": nul(cl["Catégorie"]),
        "address": nul(cl["Adresse 1"]), "postal_code": nul(cl["CP"]), "city": nul(cl["Ville"]),
        "siret": nul(cl["Siret"].str.replace(r"\D", "", regex=True)),
        "contact_name": pd.NA, "phone": nul(cl["Tél"].str.replace(".", " ", regex=False)), "email": pd.NA,
        "sales_rep_id": cl["Représentant"].map(reps).astype("string"), "sales_rep_raw": nul(cl["Représentant"]),
        "created_on": fmt_date(parse_dt(cl["Date création"], "clients_lyon.created_on")),
        "credit_limit_eur": money(cl["Encours autorisé"], "clients_lyon.credit_limit"),
        "is_active": to_bool(cl["Actif"]),
    })
    clients = pd.concat([clients_idf, clients_lyon], ignore_index=True)
    clients["name_key"] = name_key(clients["name"])
    sir = clients["siret"]
    bad_siret = sir.notna() & (sir.str.len() != 14)
    if bad_siret.any():
        NOTES.append(f"clients: {int(bad_siret.sum())} SIRET not 14 digits (kept as is)")
    clients["siret_shared_cross_site"] = (
        sir.notna() & sir.map(clients.groupby("siret")["site"].nunique()).gt(1)).astype("boolean")
    write(clients, "clients", len(ci) + len(cl))

    # ---------- contracts
    ct = read(data, "contrats/contrats_maintenance.csv")
    contracts = pd.DataFrame({
        "contract_id": ct["contrat_id"], "site": site_from_id(ct["contrat_id"]), "client_id": nul(ct["client_ref"]),
        "tier": nul(ct["formule"]),
        "start_date": fmt_date(parse_dt(ct["date_debut"], "contracts.start_date")),
        "renewal_type": nul(ct["reconduction"]),
        "annual_price_ht": money(ct["prix_annuel_ht"], "contracts.annual_price_ht"),
        "covered_equipment_count": to_int(ct["nb_equipements"], "contracts.nb_equipements"),
        "end_date": fmt_date(parse_dt(ct["date_fin"], "contracts.end_date")),
        "status": nul(ct["statut"]),
        "last_renewal_date": fmt_date(parse_dt(ct["dernier_renouvellement"], "contracts.last_renewal")),
    })
    write(contracts, "contracts", len(ct))
    NOTES.append("contracts: active express contracts have NULL end_date (anniversary = start_date + n years)")

    # ---------- equipment
    eq = read(data, "parc/parc_equipements.csv")
    equipment = pd.DataFrame({
        "equipment_id": eq["equipement_id"], "client_id": nul(eq["client_ref"]),
        "site": eq["agence"].map(SITE_BY_AGENCE),
        "equipment_type": nul(eq["type"]), "brand": nul(eq["marque"]), "model": nul(eq["modele"]),
        "serial_number": nul(eq["numero_serie"]),
        "commissioned_on": fmt_date(parse_dt(eq["date_mise_en_service"], "equipment.commissioned_on")),
        "sold_by_brevane": to_bool(eq["vendu_par_brevane"]),
        "refrigerant": nul(eq["fluide"]),
        "charge_kg": fr_num(eq["charge_kg"], "equipment.charge_kg"),
        "contract_id": nul(eq["contrat_id"]),
        "last_leak_check_on": fmt_date(parse_dt(eq["dernier_controle_etancheite"], "equipment.last_leak_check")),
        "location": nul(eq["localisation"]),
    })
    write(equipment, "equipment", len(eq))

    # ---------- parts catalog (needed for part ref extraction)
    cat = read(data, "stock/catalogue_pieces.csv")
    catalog = set(cat["ref"])
    parts_catalog = pd.DataFrame({
        "part_ref": cat["ref"], "label": nul(cat["libelle"]), "family": nul(cat["famille"]), "brand": nul(cat["marque"]),
        "purchase_price_ht": money(cat["prix_achat_ht"], "parts_catalog.buy"),
        "sale_price_ht": money(cat["prix_vente_ht"], "parts_catalog.sell"),
    })
    write(parts_catalog, "parts_catalog", len(cat))

    # ---------- interventions (IDF + Lyon)
    ii = read(data, "interventions/interventions_idf.csv")
    n_idf = len(ii)
    exact = ii.duplicated()
    ii = ii[~exact]
    iddup = ii["intervention_id"].duplicated()
    ii = ii[~iddup]
    drops_int = f"idf: {int(exact.sum())} exact duplicate rows dropped"
    if iddup.any():
        drops_int += f"; {int(iddup.sum())} rows with duplicate id (non-identical) dropped, first kept"
    started = parse_dt(ii["debut_intervention"], "interventions_idf.started_at")
    int_idf = pd.DataFrame({
        "intervention_id": ii["intervention_id"], "site": "idf",
        "requested_at": fmt_ts(parse_dt(ii["date_demande"], "interventions_idf.requested_at")),
        "channel": nul(ii["canal"]), "client_id": nul(ii["client_ref"]), "client_name_raw": pd.NA,
        "equipment_id": nul(ii["equipement_id"]), "equipment_raw": nul(ii["equipement_id"]),
        "visit_type": nul(ii["type"]), "visit_type_raw": nul(ii["type"]),
        "priority": nul(ii["priorite"]), "reported_symptom": nul(ii["symptome_client"]),
        "technician_raw": nul(ii["technicien"]),
        "visit_date": fmt_date(started.dt.normalize()), "started_at": fmt_ts(started),
        "travel_min": to_int(ii["trajet_min"], "interventions_idf.trajet"),
        "on_site_min": to_int(ii["duree_sur_site_min"], "interventions_idf.duree"),
        "status": nul(ii["statut"]), "outcome": nul(ii["resultat"]), "fault_code": nul(ii["code_panne"]),
        "notes": nul(ii["compte_rendu"]), "report_medium": nul(ii["rapport"]),
        "recorded_contract_id": nul(ii["contrat_id"]),
        "origin_intervention_id": nul(ii["intervention_origine"]),
        "equipment_count": to_int(ii["nb_equipements"], "interventions_idf.nb_eq"),
        "typed_on": pd.NA,
    })
    li = read(data, "interventions/interventions_lyon.csv", ";")
    mat = li["Matériel"]
    is_eq = mat.str.match(r"^EQ-\d+$")
    int_lyon = pd.DataFrame({
        "intervention_id": li["N° bon"], "site": "lyon",
        "requested_at": fmt_ts(parse_dt(li["Date demande"], "interventions_lyon.requested_at")),
        "channel": li["Canal"].map({"TEL": "telephone", "MAIL": "email", "WhatsApp": "whatsapp",
                                    "WEB": "portail", "COMM": "commercial"}).astype("string"),
        "client_id": nul(li["Code client"]), "client_name_raw": nul(li["Client"]),
        "equipment_id": nul(mat.where(is_eq, "")), "equipment_raw": nul(mat),
        "visit_type": li["Type"].map({"DEP": "depannage", "RETOUR": "revisite", "PREV": "preventive",
                                      "CTRL FLUIDE": "controle_etancheite", "INSTAL": "installation",
                                      "VISITE": "visite_devis"}).astype("string"),
        "visit_type_raw": nul(li["Type"]),
        "priority": nul(li["Prio"]), "reported_symptom": nul(li["Panne signalée"]),
        "technician_raw": nul(li["Tech"]),
        "visit_date": fmt_date(parse_dt(li["Date interv"], "interventions_lyon.visit_date")),
        "started_at": pd.NA, "travel_min": pd.Series(pd.NA, index=li.index, dtype="Int64"),
        "on_site_min": lyon_duration(li["Durée"]),
        "status": li["Etat"].map({"TERMINEE": "terminee", "CLIENT ABSENT": "client_absent",
                                  "ANNULEE": "annulee"}).astype("string"),
        "outcome": nul(li["Résultat"].str.lower().str.replace(" ", "_", regex=False)),
        "fault_code": pd.NA, "notes": nul(li["Observations"]), "report_medium": "papier",
        "recorded_contract_id": pd.NA, "origin_intervention_id": pd.NA,
        "equipment_count": pd.Series(pd.NA, index=li.index, dtype="Int64"),
        "typed_on": fmt_date(parse_dt(li["Saisi le"], "interventions_lyon.typed_on")),
    })
    for col, raw in [("visit_type", "Type"), ("status", "Etat"), ("channel", "Canal")]:
        miss = int_lyon[col].isna() & (li[raw] != "")
        if miss.any():
            NOTES.append(f"interventions_lyon.{col}: {int(miss.sum())} unmapped values {li[raw][miss].unique()[:5]}")
    inter = pd.concat([int_idf, int_lyon], ignore_index=True)
    inter["part_refs_in_notes"] = part_refs(inter["notes"], catalog)

    # technician resolution
    sal_t = sal[sal["service"].isin(["Technique", "Installation"])].copy()
    sal_t["site_n"] = sal_t["site"].map(SITE_BY_AGENCE)
    sal_t["in_d"] = pd.to_datetime(sal_t["date_entree"], errors="coerce")
    sal_t["out_d"] = pd.to_datetime(sal_t["date_sortie"].replace("", None), errors="coerce")
    working = set(zip(roster.loc[roster["statut"] == "travail", "date"], roster.loc[roster["statut"] == "travail", "matricule"]))
    valid_ids = set(sal["matricule"])

    def resolve(row):
        raw, site, d = row["technician_raw"], row["site"], row["visit_date"]
        if pd.isna(raw):
            return (pd.NA, "missing")
        if re.match(r"^E\d{3}$", raw):
            return (raw, "matricule") if raw in valid_ids else (pd.NA, "unknown_matricule")
        cands = sal_t[(sal_t["initiales"] == raw) & (sal_t["site_n"] == site)]
        if pd.notna(d):
            dd = pd.Timestamp(d)
            cands = cands[(cands["in_d"] <= dd) & (cands["out_d"].isna() | (cands["out_d"] >= dd))]
        if len(cands) == 1:
            return (cands["matricule"].iloc[0], "initials_unique")
        if len(cands) > 1 and pd.notna(d):
            w = [m for m in cands["matricule"] if (d, m) in working]
            if len(w) == 1:
                return (w[0], "initials_roster")
        return (pd.NA, "initials_ambiguous" if len(cands) > 1 else "initials_unknown")

    res = inter.apply(resolve, axis=1, result_type="expand")
    inter["technician_id"] = res[0].astype("string")
    inter["technician_match"] = res[1].astype("string")
    NOTES.append("interventions.technician_match: " + ", ".join(
        f"{k}={v}" for k, v in inter.groupby("site")["technician_match"].value_counts().items()))
    cols_int = ["intervention_id", "site", "requested_at", "visit_date", "started_at", "channel", "client_id",
                "client_name_raw", "equipment_id", "equipment_raw", "visit_type", "visit_type_raw", "priority",
                "reported_symptom", "technician_id", "technician_raw", "technician_match", "travel_min",
                "on_site_min", "status", "outcome", "fault_code", "notes", "part_refs_in_notes", "report_medium",
                "recorded_contract_id", "origin_intervention_id", "equipment_count", "typed_on"]
    inter = inter[cols_int]
    write(inter, "interventions", n_idf + len(li), drops_int)

    # ---------- scheduled interventions
    pl = read(data, "interventions/interventions_planifiees.csv")
    slot = pl["creneau_prevu"].str.extract(r"^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$")
    sched = pd.DataFrame({
        "planned_id": pl["planif_id"], "site": pl["agence"].map(SITE_BY_AGENCE),
        "scheduled_date": fmt_date(parse_dt(pl["date_prevue"], "scheduled.date")),
        "slot_start": nul(slot[0]), "slot_end": nul(slot[1]),
        "client_id": nul(pl["client_ref"]), "client_name": nul(pl["client_nom"]),
        "equipment_id": nul(pl["equipement_id"]), "visit_type": nul(pl["type"]), "priority": nul(pl["priorite"]),
        "technician_id": nul(pl["technicien"]), "status": nul(pl["statut"]),
        "expected_part_ref": nul(pl["piece_attendue"]), "origin_intervention_id": nul(pl["intervention_origine"]),
        "dispatch_notes": nul(pl["notes_dispatch"]),
    })
    write(sched, "scheduled_interventions", len(pl))

    # ---------- parts used
    pu = read(data, "interventions/pieces_utilisees.csv")
    parts_used = pd.DataFrame({
        "intervention_id": pu["intervention_id"], "site": site_from_id(pu["intervention_id"]),
        "part_ref": nul(pu["ref_piece"]), "quantity": fr_num(pu["quantite"], "parts_used.quantity"),
        "source": nul(pu["origine"]),
    })
    write(parts_used, "parts_used", len(pu))

    # ---------- invoices
    fi = read(data, "finance/factures_idf_sage.csv")
    fl = read(data, "finance/factures_lyon_ebp.csv", ";")
    inv_idf = pd.DataFrame({
        "invoice_id": fi["numero"], "site": "idf", "source_system": "sage",
        "invoice_date": parse_dt(fi["date_facture"], "invoices_idf.date"),
        "client_id": nul(fi["client_ref"]), "client_label": nul(fi["client_libelle"]),
        "category": nul(fi["nature"].str.lower()),
        "intervention_id": nul(fi["intervention_id"]), "contract_id": nul(fi["contrat_id"]),
        "amount_ht": money(fi["montant_ht"], "invoices_idf.ht"), "vat": money(fi["tva"], "invoices_idf.tva"),
        "amount_ttc": money(fi["montant_ttc"], "invoices_idf.ttc"),
        "due_date": parse_dt(fi["date_echeance"], "invoices_idf.due"),
        "paid_date": parse_dt(fi["date_reglement"], "invoices_idf.paid"),
        "reminder_count": to_int(fi["nb_relances"], "invoices_idf.relances"),
    })
    ht = money(fl["Total HT"], "invoices_lyon.ht")
    ttc = money(fl["Total TTC"], "invoices_lyon.ttc")
    inv_lyon = pd.DataFrame({
        "invoice_id": fl["N° pièce"], "site": "lyon", "source_system": "ebp",
        "invoice_date": parse_dt(fl["Date"], "invoices_lyon.date"),
        "client_id": nul(fl["Code client"]), "client_label": pd.NA,
        "category": nul(fl["Nature"].str.lower()),
        "intervention_id": nul(fl["Réf. bon"]), "contract_id": pd.NA,
        "amount_ht": ht, "vat": (ttc - ht).round(2), "amount_ttc": ttc,
        "due_date": parse_dt(fl["Echéance"], "invoices_lyon.due"),
        "paid_date": parse_dt(fl["Réglée le"], "invoices_lyon.paid"),
        "reminder_count": to_int(fl["Relances"], "invoices_lyon.relances").fillna(0),
    })
    NOTES.append("invoices_lyon: blank 'Relances' read as 0 reminders; VAT = TTC - HT")
    inv = pd.concat([inv_idf, inv_lyon], ignore_index=True)

    # fill missing IDF client ids: contract -> intervention -> exact normalized name
    inv["client_id_source"] = pd.Series(pd.NA, index=inv.index, dtype="string")
    inv.loc[inv["client_id"].notna(), "client_id_source"] = "recorded"
    ct_client = contracts.set_index("contract_id")["client_id"]
    int_client = inter.set_index("intervention_id")["client_id"]
    nk = clients.dropna(subset=["name_key"]).groupby("name_key")["client_id"].agg(lambda s: s.iloc[0] if len(s) == 1 else pd.NA)
    for src, mapper, key in [("contract", ct_client, "contract_id"), ("intervention", int_client, "intervention_id"),
                             ("name", nk, None)]:
        m = inv["client_id"].isna()
        keys = name_key(inv.loc[m, "client_label"]) if key is None else inv.loc[m, key]
        found = keys.map(mapper)
        ok = found.notna()
        idx = found[ok].index
        inv.loc[idx, "client_id"] = found[ok].astype("string")
        inv.loc[idx, "client_id_source"] = src
    still = inv["client_id"].isna().sum()
    NOTES.append(f"invoices: client_id filled -> {inv['client_id_source'].value_counts().to_dict()}; still NULL: {int(still)}")

    # link Lyon intervention invoices with blank 'Réf. bon' to a visit (same client, visit 0-60 days before invoice)
    inv["matched_intervention_id"] = inv["intervention_id"]
    inv["intervention_match"] = pd.Series(pd.NA, index=inv.index, dtype="string")
    inv.loc[inv["intervention_id"].notna(), "intervention_match"] = "recorded"
    billed = set(inv["intervention_id"].dropna())
    lv = inter[(inter["site"] == "lyon") & inter["status"].isin(["terminee", "client_absent"])
               & inter["visit_type"].isin(["depannage", "revisite", "controle_etancheite"])
               & ~inter["intervention_id"].isin(billed)][["intervention_id", "client_id", "visit_date"]].copy()
    lv["visit_date"] = pd.to_datetime(lv["visit_date"])
    by_client = {k: g.sort_values("visit_date") for k, g in lv.groupby("client_id")}
    used: set[str] = set()
    todo = inv[(inv["site"] == "lyon") & (inv["category"] == "intervention") & inv["intervention_id"].isna()]
    for idx, row in todo.sort_values("invoice_date").iterrows():
        g = by_client.get(row["client_id"])
        if g is None or pd.isna(row["invoice_date"]):
            continue
        win = g[(g["visit_date"] <= row["invoice_date"]) & (g["visit_date"] >= row["invoice_date"] - pd.Timedelta(days=60))
                & ~g["intervention_id"].isin(used)]
        if len(win):
            vid = win["intervention_id"].iloc[-1]  # closest visit before the invoice
            used.add(vid)
            inv.loc[idx, "matched_intervention_id"] = vid
            inv.loc[idx, "intervention_match"] = "inferred_client_date"
    NOTES.append(f"invoices_lyon: {len(todo)} intervention invoices with blank 'Réf. bon'; "
                 f"{len(used)} linked to a visit (same client, visit 0-60 days before invoice, closest first)")
    inv["after_export_date"] = (inv["invoice_date"] > EXPORT_DATE).astype("boolean")
    for c in ["invoice_date", "due_date", "paid_date"]:
        inv[c] = fmt_date(inv[c])
    inv = inv[["invoice_id", "site", "source_system", "invoice_date", "client_id", "client_id_source", "client_label",
               "category", "intervention_id", "matched_intervention_id", "intervention_match", "contract_id",
               "amount_ht", "vat", "amount_ttc", "due_date", "paid_date", "reminder_count", "after_export_date"]]
    write(inv, "invoices", len(fi) + len(fl))

    # ---------- quotes
    dv = read(data, "commerce/devis.csv")
    quotes = pd.DataFrame({
        "quote_id": dv["devis_id"], "site": dv["agence"].map(SITE_BY_AGENCE), "client_id": nul(dv["client_ref"]),
        "requested_on": fmt_date(parse_dt(dv["date_demande"], "quotes.requested")),
        "sent_on": fmt_date(parse_dt(dv["date_envoi"], "quotes.sent")),
        "lead_source": nul(dv["origine"]), "work_type": nul(dv["objet"]),
        "amount_ht": money(dv["montant_ht"], "quotes.amount"), "status": nul(dv["statut"]),
        "responded_on": fmt_date(parse_dt(dv["date_reponse"], "quotes.responded")),
        "drafted_by": nul(dv["redige_par"]), "linked_intervention_id": nul(dv["intervention_liee"]),
    })
    write(quotes, "quotes", len(dv))

    # ---------- warranty claims
    ga = read(data, "stock/garanties_constructeur.csv")
    warranty = pd.DataFrame({
        "claim_id": ga["demande_id"], "site": site_from_id(ga["intervention_id"]),
        "intervention_id": nul(ga["intervention_id"]), "equipment_id": nul(ga["equipement_id"]),
        "manufacturer": nul(ga["fabricant"]), "part_ref": nul(ga["ref_piece"]),
        "claimed_on": fmt_date(parse_dt(ga["date_demande"], "warranty.claimed_on")),
        "claimed_amount_ht": money(ga["montant_reclame_ht"], "warranty.claimed"),
        "status": nul(ga["statut"]), "credit_note_ht": money(ga["avoir_ht"], "warranty.avoir"),
        "filed_by": nul(ga["saisi_par"]),
    })
    write(warranty, "warranty_claims", len(ga))

    # ---------- warehouse stock (long format)
    sm = read(data, "stock/stock_magasins.csv")
    wh = pd.concat([
        pd.DataFrame({"part_ref": sm["ref"], "site": "idf", "warehouse": "Gennevilliers",
                      "quantity": fr_num(sm["stock_gennevilliers"], "stock.genn"),
                      "reorder_threshold": fr_num(sm["seuil_reappro"], "stock.seuil")}),
        pd.DataFrame({"part_ref": sm["ref"], "site": "lyon", "warehouse": "Vénissieux",
                      "quantity": fr_num(sm["stock_venissieux"], "stock.ven"),
                      "reorder_threshold": fr_num(sm["seuil_reappro"], "stock.seuil")}),
    ], ignore_index=True)
    write(wh, "warehouse_stock", len(sm), "unpivoted: 1 source row -> 2 rows (idf, lyon)")

    # ---------- van stock
    sv = read(data, "stock/stock_vehicules.csv")
    site_by_emp = sal.set_index("matricule")["site"].map(SITE_BY_AGENCE)
    van = pd.DataFrame({
        "technician_id": nul(sv["technicien"]), "site": sv["technicien"].map(site_by_emp).astype("string"),
        "part_ref": nul(sv["ref"]), "quantity": fr_num(sv["quantite"], "van.qty"),
        "kit_target_quantity": fr_num(sv["quantite_cible_kit"], "van.target"),
    })
    dk = sv.duplicated(["technicien", "ref"], keep=False).sum()
    NOTES.append(f"van_stock: {int(dk)} rows share (technician, part_ref) with different values; all kept (identity PK)")
    write(van, "van_stock", len(sv))


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", type=Path, default=DEFAULT_DATA)
    a = ap.parse_args()
    if not (a.data / "SCHEMA.json").exists():
        raise SystemExit(f"data dir not found: {a.data} (pass --data)")
    build(a.data)
    print(f"{'table':28s} {'rows_in':>8s} {'rows_out':>9s}  notes")
    for t, i, o, d in STATS:
        print(f"{t:28s} {i:8d} {o:9d}  {d}")
    print("\nCleaning notes:")
    for n in NOTES:
        print(" -", n)
    print(f"\nCSV written to {OUT}")


if __name__ == "__main__":
    main()
