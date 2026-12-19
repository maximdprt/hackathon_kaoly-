# Brévane backend: Postgres (Supabase) schema `brevane`

Raw data room (`kaoly-hackathon-2026/data`), then `etl/clean_*.py`, then `out/*.csv` (gitignored), then `etl/load.py`, then Supabase.
This file covers the **core** tables. Communications (emails, Teams, Aircall) are in `README_comms.md`.

## Run

```bash
python -I backend/etl/clean_core.py            # raw -> backend/out/*.csv (~25 s); --data <dir> if the data room is elsewhere
python -I backend/etl/check_csv_vs_sql.py      # offline: CSV headers == SQL columns, types parse, PK unique
# DATABASE_URL = Supabase connection string (Project Settings > Database). Never commit it.
python -I backend/etl/load.py                  # runs sql/*.sql in order, then TRUNCATE + COPY each out/<table>.csv
python -I backend/etl/load.py --only clients,invoices   # reload some tables; --skip-sql / --sql-only also exist
```
`load.py` needs `pip install "psycopg[binary]"`. It works through the Supabase pooler too (`prepare_threshold=None`).

## Tables (row counts after cleaning)

| table | rows | source | key |
|---|---:|---|---|
| clients | 5,381 | Sellsy IDF (4,152) + EBP Lyon (1,229) | client_id (CLI-… / 411LY…) |
| contracts | 1,675 | contrats_maintenance | contract_id |
| equipment | 28,580 | parc_equipements | equipment_id |
| interventions | 53,893 | interventions_idf (40,951) + interventions_lyon (12,942) | intervention_id |
| scheduled_interventions | 190 | interventions_planifiees (Dec 1–5 2026) | planned_id |
| parts_used | 9,128 | pieces_utilisees | identity id |
| invoices | 41,324 | Sage IDF (31,663) + EBP Lyon (9,661) | invoice_id |
| quotes | 4,864 | devis | quote_id |
| parts_catalog | 571 | catalogue_pieces | part_ref |
| warranty_claims | 84 | garanties_constructeur | claim_id |
| warehouse_stock | 1,142 | stock_magasins, unpivoted to 1 row per (part, site) | (part_ref, site) |
| van_stock | 2,480 | stock_vehicules | identity id |
| employees | 160 | salaries | employee_id |
| technicians | 92 | dimension: Technique + Installation + anyone on roster/van | technician_id |
| technician_roster | 30,817 | planning_techniciens | (roster_date, technician_id) |

Views (`sql/03_views.sql`, as of the export date 2026-12-01):
- `v_interventions_enriched`: each visit with its client, machine, the contract active on the visit date (`contract_tier_at_visit`, plus `coverage_tier` when the machine is covered) and the technician.
- `v_unbilled_interventions`: billable visits (contract rules from `conditions_contrats_2026`) with no invoice 42+ days after the visit. On IDF the rule matches what was actually billed: 96.6 % of billable visits are invoiced, 0.1 % of non-billable ones are. Expected result: about 950 IDF and 910 Lyon visits up to 2026-10-20 (Lyon is about 10 %, in line with the earlier analysis).
- `v_receivables`: invoices open on 2026-12-01, with `days_overdue` and `aging_bucket`.

## Cleaning rules
- One table per entity with `site in ('idf','lyon')`. Original IDs are kept as text. Raw values are kept beside normalized ones (`*_raw`, `notes`, `equipment_raw`).
- Lyon files: `;` separator, UTF-8 BOM removed, French decimals (`1 140,00` becomes 1140.00), dates in dd/mm/yy or dd/mm/yyyy, durations `1h16` or plain minutes. Lyon codes are mapped to the IDF vocabulary (`DEP` becomes depannage, `RETOUR` becomes revisite, `TERMINEE` becomes terminee, `TEL` becomes telephone…).
- parc: Lyon commissioning dates in dd/mm/yyyy and `charge_kg` with a decimal comma are both parsed.
- Empty strings become NULL. Text is trimmed. SIRET keeps digits only (`siret_shared_cross_site` flags the same company in both CRMs). Emails are lowercased. `name_key` is the name in lowercase with accents removed, for matching.
- Timestamps are written as Paris local time, and the loader sets `timezone = 'Europe/Paris'`. Lyon visits only have a date, so `started_at` is NULL for them.
- **Rows dropped**: only 326 exact duplicate rows in interventions_idf. Nothing else is dropped.
- **Technicians**: IDF already uses matricules. Lyon initials are matched among technical staff of the same site who were employed on the visit date: 10,068 have a single match, and 382 more are settled by the roster (only one of the candidates was working that day). **2,492 stay ambiguous** (DDE = E094/E101, LMA = E092/E097): `technician_id` is NULL and `technician_match = 'initials_ambiguous'`. 615 IDF visits have no technician.
- **Invoices**: 961 IDF invoices had no client_ref. They are filled from the contract (208), the visit (700) or an exact name match (52), and `client_id_source` records which. 1 is still unmatched. 1,721 Lyon intervention invoices with a blank `Réf. bon` are linked to the closest earlier visit of the same client that has no invoice yet (0 to 60 days before): 1,717 are linked, with `intervention_match = 'inferred_client_date'`. `intervention_id` keeps the raw value and `matched_intervention_id` holds the link. A blank Lyon `Relances` is read as 0. Lyon VAT = TTC − HT. `after_export_date` flags invoices dated after 2026-12-01.
- Lyon visits: `equipment_id` is set only for `EQ-…` values (54 %). `part_refs_in_notes` holds the catalogue part references found in the notes (about 35 % of visits on both sites).
- Express contracts that are still active have a NULL `end_date`.
- van_stock: 32 rows repeat (technician, part) with different quantities. All are kept.
- employees: the cost band is parsed into `annual_cost_min_eur` / `annual_cost_max_eur`.

## Security
- RLS is enabled on every table and there are **no policies**. Only the service role (server side) can read.
- `anon` and `authenticated` have every right revoked on schema `brevane`, its tables, sequences and default privileges. `service_role` gets them.
- Views use `security_invoker = true`.
- No foreign keys, on purpose: the source has orphan references, and loading everything matters more. Join keys and dates are indexed.
