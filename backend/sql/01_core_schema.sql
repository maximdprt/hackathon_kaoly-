-- 01_core_schema.sql — Brévane core tables (CRM, installed base, contracts, visits, invoices, quotes, stock, HR).
-- Idempotent. Loaded by backend/etl/load.py; data comes from backend/etl/clean_core.py (CSV header = columns
-- below, minus identity columns). No foreign keys on purpose: the source data has orphans (e.g. visits on
-- unknown machines) and we load everything; join keys are indexed instead.
-- Timestamps in the CSVs are naive Europe/Paris local time; load.py sets `timezone = 'Europe/Paris'` before COPY.

create schema if not exists brevane;

-- ============================================================ HR
create table if not exists brevane.employees (
  employee_id          text primary key,             -- matricule E001
  first_name           text,
  last_name            text,
  initials             text,                         -- 3 letters, NOT unique
  job_title            text,
  department           text,
  site                 text check (site in ('idf','lyon')),
  manager_id           text,
  hired_on             date,
  left_on              date,                         -- null = still employed
  contract_type        text,                         -- CDI / Intérim / Alternance
  fte_pct              integer,
  tech_level           text,                         -- junior / confirmé / senior
  annual_cost_band     text,                         -- raw band, e.g. '50-55 k€'
  annual_cost_min_eur  integer,
  annual_cost_max_eur  integer,
  email                text
);
create index if not exists employees_initials_idx on brevane.employees (initials);

create table if not exists brevane.technicians (     -- dimension: field staff (Technique + Installation + anyone on roster/van)
  technician_id        text primary key,             -- = employees.employee_id
  initials             text,
  full_name            text,
  site                 text check (site in ('idf','lyon')),
  job_title            text,
  department           text,
  tech_level           text,
  hired_on             date,
  left_on              date,
  on_roster            boolean,
  initials_shared_with text[] not null default '{}', -- other employees (any role) with the same initials
  initials_ambiguous   boolean                       -- another technician on the same site has the same initials
);
create index if not exists technicians_initials_idx on brevane.technicians (site, initials);

create table if not exists brevane.technician_roster (
  roster_date          date not null,
  technician_id        text not null,
  status               text,                         -- travail / conge / maladie / formation
  on_call              boolean not null default false,
  primary key (roster_date, technician_id)
);
create index if not exists technician_roster_tech_idx on brevane.technician_roster (technician_id, roster_date);

-- ============================================================ CRM
create table if not exists brevane.clients (
  client_id            text primary key,             -- CLI-xxxxx (IDF Sellsy) / 411LYxxxx (Lyon EBP)
  site                 text not null check (site in ('idf','lyon')),
  source_system        text,                         -- sellsy / ebp
  name                 text,
  chain                text,                         -- enseigne_groupe (IDF only)
  segment              text,                         -- raw: IDF 'Café-bar-brasserie', Lyon 'CAFÉ-BAR-BRASSERIE'
  address              text,
  postal_code          text,
  city                 text,
  siret                text,                         -- digits only
  contact_name         text,
  phone                text,
  email                text,
  sales_rep_id         text,                         -- employee_id (Lyon initials resolved within Commerce)
  sales_rep_raw        text,
  created_on           date,
  credit_limit_eur     numeric(12,2),                -- Lyon 'Encours autorisé'
  is_active            boolean,
  name_key             text,                         -- lower, unaccented, for fuzzy joins
  siret_shared_cross_site boolean                    -- same SIRET exists in the other branch CRM
);
create index if not exists clients_siret_idx    on brevane.clients (siret);
create index if not exists clients_name_key_idx on brevane.clients (name_key);
create index if not exists clients_site_idx     on brevane.clients (site);

-- ============================================================ Installed base + contracts
create table if not exists brevane.contracts (
  contract_id          text primary key,             -- CT-IDF-nnnn / CT-LY-nnnn
  site                 text check (site in ('idf','lyon')),
  client_id            text,
  tier                 text,                         -- Essentiel / Confort / Premium
  start_date           date,
  renewal_type         text,                         -- expresse / tacite
  annual_price_ht      numeric(12,2),
  covered_equipment_count integer,
  end_date             date,                         -- null for active contracts (anniversary-based)
  status               text,                         -- actif / échu non renouvelé / résilié
  last_renewal_date    date
);
create index if not exists contracts_client_idx on brevane.contracts (client_id);
create index if not exists contracts_dates_idx  on brevane.contracts (start_date, end_date);

create table if not exists brevane.equipment (
  equipment_id         text primary key,             -- EQ-nnnnnn
  client_id            text,
  site                 text check (site in ('idf','lyon')),
  equipment_type       text,
  brand                text,
  model                text,
  serial_number        text,
  commissioned_on      date,
  sold_by_brevane      boolean,
  refrigerant          text,
  charge_kg            numeric,
  contract_id          text,                         -- authoritative contract coverage
  last_leak_check_on   date,
  location             text
);
create index if not exists equipment_client_idx   on brevane.equipment (client_id);
create index if not exists equipment_contract_idx on brevane.equipment (contract_id);

-- ============================================================ Field visits
create table if not exists brevane.interventions (
  intervention_id      text primary key,             -- INT-IDF-yyyy-nnnnn / LYyy-nnnn
  site                 text not null check (site in ('idf','lyon')),
  requested_at         timestamptz,
  visit_date           date,
  started_at           timestamptz,                  -- IDF only (Lyon slips have a date only)
  channel              text,                         -- telephone / email / whatsapp / portail / commercial / interne
  client_id            text,
  client_name_raw      text,                         -- Lyon 'Client' as typed
  equipment_id         text,                         -- EQ-… only (null when Lyon free text)
  equipment_raw        text,                         -- Lyon 'Matériel' as typed
  visit_type           text,                         -- depannage / revisite / preventive / controle_etancheite / installation / visite_devis
  visit_type_raw       text,
  priority             text,                         -- P1 / P2 / P3
  reported_symptom     text,
  technician_id        text,                         -- resolved employee_id (null if ambiguous)
  technician_raw       text,                         -- Exxx (IDF) or initials (Lyon)
  technician_match     text,                         -- matricule / initials_unique / initials_roster / initials_ambiguous / initials_unknown / missing
  travel_min           integer,
  on_site_min          integer,
  status               text,                         -- terminee / client_absent / annulee
  outcome              text,                         -- resolu / piece_a_commander / non_resolu / devis_a_faire
  fault_code           text,
  notes                text,                         -- compte_rendu / Observations (raw)
  part_refs_in_notes   text[] not null default '{}', -- catalogue part refs found in notes
  report_medium        text,                         -- app / papier
  recorded_contract_id text,                         -- IDF contrat_id as recorded on the visit
  origin_intervention_id text,                       -- parent visit for return visits (IDF only)
  equipment_count      integer,
  typed_on             date                          -- Lyon 'Saisi le' (paper slip re-typed)
);
create index if not exists interventions_client_idx    on brevane.interventions (client_id, visit_date);
create index if not exists interventions_equipment_idx on brevane.interventions (equipment_id);
create index if not exists interventions_tech_idx      on brevane.interventions (technician_id, visit_date);
create index if not exists interventions_date_idx      on brevane.interventions (visit_date);
create index if not exists interventions_origin_idx    on brevane.interventions (origin_intervention_id);
create index if not exists interventions_contract_idx  on brevane.interventions (recorded_contract_id);

create table if not exists brevane.scheduled_interventions (  -- live schedule 2026-12-01..05
  planned_id           text primary key,             -- PLAN-2026-nnnn
  site                 text check (site in ('idf','lyon')),
  scheduled_date       date,
  slot_start           time,
  slot_end             time,
  client_id            text,
  client_name          text,
  equipment_id         text,
  visit_type           text,
  priority             text,
  technician_id        text,
  status               text,                         -- en_cours / planifiee / en_attente_piece
  expected_part_ref    text,
  origin_intervention_id text,
  dispatch_notes       text
);
create index if not exists scheduled_date_idx   on brevane.scheduled_interventions (scheduled_date, technician_id);
create index if not exists scheduled_client_idx on brevane.scheduled_interventions (client_id);

create table if not exists brevane.parts_used (
  id                   bigint generated always as identity primary key,
  intervention_id      text not null,
  site                 text check (site in ('idf','lyon')),
  part_ref             text,
  quantity             numeric,
  source               text                          -- magasin / vehicule / commande_fournisseur
);
create index if not exists parts_used_intervention_idx on brevane.parts_used (intervention_id);
create index if not exists parts_used_part_idx         on brevane.parts_used (part_ref);

-- ============================================================ Finance + sales
create table if not exists brevane.invoices (
  invoice_id           text primary key,             -- FAyyyy-nnnnnn (Sage) / LY-Fyyyy-nnnnn (EBP)
  site                 text not null check (site in ('idf','lyon')),
  source_system        text,                         -- sage / ebp
  invoice_date         date,
  client_id            text,
  client_id_source     text,                         -- recorded / contract / intervention / name
  client_label         text,                         -- IDF name fallback when client_ref was blank
  category             text,                         -- contrat / intervention / acompte / installation / vente_materiel / reparation
  intervention_id      text,                         -- as recorded (Lyon 'Réf. bon')
  matched_intervention_id text,                      -- recorded, or inferred for Lyon blank 'Réf. bon'
  intervention_match   text,                         -- recorded / inferred_client_date
  contract_id          text,
  amount_ht            numeric(12,2),
  vat                  numeric(12,2),
  amount_ttc           numeric(12,2),
  due_date             date,
  paid_date            date,                         -- null = unpaid
  reminder_count       integer,
  after_export_date    boolean                       -- invoice_date > 2026-12-01 (export date)
);
create index if not exists invoices_client_idx       on brevane.invoices (client_id, invoice_date);
create index if not exists invoices_intervention_idx on brevane.invoices (matched_intervention_id);
create index if not exists invoices_contract_idx     on brevane.invoices (contract_id);
create index if not exists invoices_date_idx         on brevane.invoices (invoice_date);
create index if not exists invoices_unpaid_idx       on brevane.invoices (due_date) where paid_date is null;

create table if not exists brevane.quotes (
  quote_id             text primary key,             -- DVyy-nnnnn / DLY-nnnnnn
  site                 text check (site in ('idf','lyon')),
  client_id            text,
  requested_on         date,
  sent_on              date,
  lead_source          text,
  work_type            text,
  amount_ht            numeric(12,2),
  status               text,                         -- accepte / refuse / sans_reponse / en_attente / a_envoyer
  responded_on         date,
  drafted_by           text,
  linked_intervention_id text
);
create index if not exists quotes_client_idx       on brevane.quotes (client_id);
create index if not exists quotes_intervention_idx on brevane.quotes (linked_intervention_id);
create index if not exists quotes_date_idx         on brevane.quotes (requested_on);

-- ============================================================ Stock
create table if not exists brevane.parts_catalog (
  part_ref             text primary key,
  label                text,
  family               text,
  brand                text,
  purchase_price_ht    numeric(12,2),
  sale_price_ht        numeric(12,2)
);

create table if not exists brevane.warranty_claims (
  claim_id             text primary key,             -- GAR-nnnnn
  site                 text check (site in ('idf','lyon')),
  intervention_id      text,
  equipment_id         text,
  manufacturer         text,
  part_ref             text,
  claimed_on           date,
  claimed_amount_ht    numeric(12,2),
  status               text,                         -- acceptée / en attente / refusée / refusée (hors délai)
  credit_note_ht       numeric(12,2),
  filed_by             text
);
create index if not exists warranty_intervention_idx on brevane.warranty_claims (intervention_id);
create index if not exists warranty_equipment_idx    on brevane.warranty_claims (equipment_id);

create table if not exists brevane.warehouse_stock (
  part_ref             text not null,
  site                 text not null check (site in ('idf','lyon')),
  warehouse            text,
  quantity             numeric,
  reorder_threshold    numeric,
  primary key (part_ref, site)
);

create table if not exists brevane.van_stock (       -- Nov 2026 van inventory vs 2019 kit target
  id                   bigint generated always as identity primary key,
  technician_id        text,
  site                 text check (site in ('idf','lyon')),
  part_ref             text,
  quantity             numeric,
  kit_target_quantity  numeric
);
create index if not exists van_stock_tech_idx on brevane.van_stock (technician_id, part_ref);

-- ============================================================ Security
-- RLS on, no policies: only the service role (server side) reads. anon/authenticated get nothing.
do $$
declare t text;
begin
  foreach t in array array['employees','technicians','technician_roster','clients','contracts','equipment',
                           'interventions','scheduled_interventions','parts_used','invoices','quotes',
                           'parts_catalog','warranty_claims','warehouse_stock','van_stock']
  loop
    execute format('alter table brevane.%I enable row level security', t);
  end loop;
end $$;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on schema brevane from anon;
    revoke all on all tables in schema brevane from anon;
    revoke all on all sequences in schema brevane from anon;
    alter default privileges in schema brevane revoke all on tables from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on schema brevane from authenticated;
    revoke all on all tables in schema brevane from authenticated;
    revoke all on all sequences in schema brevane from authenticated;
    alter default privileges in schema brevane revoke all on tables from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema brevane to service_role;
    grant all on all tables in schema brevane to service_role;
    grant all on all sequences in schema brevane to service_role;
    alter default privileges in schema brevane grant all on tables to service_role;
    alter default privileges in schema brevane grant all on sequences to service_role;
  end if;
end $$;
