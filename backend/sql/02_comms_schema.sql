-- 02_comms_schema.sql — communications tables (emails, Teams, Aircall calls)
-- Idempotent. Loaded by backend/etl/load.py after 01_core_schema.sql.
-- CSVs produced by backend/etl/clean_comms.py (header = columns below, minus generated `fts`).

create schema if not exists brevane;

-- ---------------------------------------------------------------- emails
create table if not exists brevane.emails (
  email_id            text primary key,              -- id (M000001)
  thread_id           text,                          -- thread (id of first mail of the thread)
  mailbox             text not null,                 -- boite: sav@, sav-lyon@, devis@, compta@, achats@, contrats@, direction@
  sent_at             timestamptz not null,          -- date (naive Europe/Paris in source)
  from_address        text,                          -- de
  to_address          text,                          -- a (always a single address in source)
  direction           text check (direction in ('inbound','outbound','internal')),
  counterparty_address text,                         -- the non-Brévane side (null when internal)
  subject             text,                          -- objet
  body                text,                          -- corps (multiline)
  attachment_names    text[] not null default '{}',  -- pieces_jointes: filenames only, no binaries exist
  site                text check (site in ('idf','lyon')),
  client_ids          text[] not null default '{}',  -- CLI-xxxxx / 411LYxxxx
  client_match        text,                          -- how client_ids were found: email|name|email+name
  invoice_refs        text[] not null default '{}',  -- FAyyyy-nnnnnn (IDF Sage) / LY-Fyyyy-nnnnn (Lyon EBP)
  quote_refs          text[] not null default '{}',  -- DVyy-nnnnn / DLY-nnnnnn
  contract_refs       text[] not null default '{}',  -- CT-IDF-nnnn / CT-LY-nnnn
  visit_refs          text[] not null default '{}',  -- INT-IDF-yyyy-nnnnn / LYyy-nnnn / PLAN-yyyy-nnnn
  equipment_ids       text[] not null default '{}',  -- EQ-nnnnnn
  part_refs           text[] not null default '{}',  -- COMP-POL-100 style spare-part SKUs
  warranty_refs       text[] not null default '{}',  -- GAR-nnnnn (supplier warranty claims)
  fts                 tsvector generated always as
                        (to_tsvector('french'::regconfig, coalesce(subject,'') || ' ' || coalesce(body,''))) stored
);

create index if not exists emails_sent_at_idx   on brevane.emails (sent_at);
create index if not exists emails_mailbox_idx   on brevane.emails (mailbox, sent_at);
create index if not exists emails_thread_idx    on brevane.emails (thread_id);
create index if not exists emails_counterparty_idx on brevane.emails (counterparty_address);
create index if not exists emails_fts_idx       on brevane.emails using gin (fts);
create index if not exists emails_client_ids_idx   on brevane.emails using gin (client_ids);
create index if not exists emails_invoice_refs_idx on brevane.emails using gin (invoice_refs);
create index if not exists emails_quote_refs_idx   on brevane.emails using gin (quote_refs);
create index if not exists emails_contract_refs_idx on brevane.emails using gin (contract_refs);

-- ---------------------------------------------------------------- teams_messages
create table if not exists brevane.teams_messages (
  message_id          text primary key,              -- id (T000001)
  sent_at             timestamptz not null,          -- date
  channel             text not null,                 -- canal (#dispatch-idf, #dispatch-lyon, #magasin, #commerce, #lyon, #direction, #general)
  author_id           text,                          -- auteur (employee id Exxx)
  reply_to_id         text,                          -- reponse_a (parent message id)
  body                text,                          -- texte
  site                text check (site in ('idf','lyon')),
  client_ids          text[] not null default '{}',  -- matched from client names quoted in the text
  client_match        text,                          -- name|null
  invoice_refs        text[] not null default '{}',
  quote_refs          text[] not null default '{}',
  contract_refs       text[] not null default '{}',
  visit_refs          text[] not null default '{}',
  equipment_ids       text[] not null default '{}',
  part_refs           text[] not null default '{}',
  fts                 tsvector generated always as
                        (to_tsvector('french'::regconfig, coalesce(body,''))) stored
);

create index if not exists teams_sent_at_idx    on brevane.teams_messages (sent_at);
create index if not exists teams_channel_idx    on brevane.teams_messages (channel, sent_at);
create index if not exists teams_reply_to_idx   on brevane.teams_messages (reply_to_id);
create index if not exists teams_author_idx     on brevane.teams_messages (author_id);
create index if not exists teams_fts_idx        on brevane.teams_messages using gin (fts);
create index if not exists teams_client_ids_idx on brevane.teams_messages using gin (client_ids);
create index if not exists teams_part_refs_idx  on brevane.teams_messages using gin (part_refs);

-- ---------------------------------------------------------------- calls
create table if not exists brevane.calls (
  call_id             text primary key,              -- synthetic: CALL-0000001 in source file order (source has no id)
  started_at          timestamptz not null,          -- date_heure
  queue               text not null,                 -- file: SAV IDF, SAV Lyon, Standard, Comptabilité, Commercial
  site                text check (site in ('idf','lyon')), -- from queue, else from client id prefix
  caller_number       text,                          -- numero_appelant as given ("01 99 00 87 48")
  caller_number_norm  text,                          -- digits only, for joins with CRM phones
  client_id           text,                          -- client_ref as given (CLI-xxxxx / 411LYxxxx), null if blank
  client_id_inferred  text,                          -- client_id, or filled from caller number when it maps to exactly one client
  wait_s              integer check (wait_s >= 0),   -- attente_s
  answered            boolean not null,              -- decroche oui/non
  duration_s          integer check (duration_s >= 0), -- duree_s (0 when missed)
  agent_id            text,                          -- agent (employee id), null when missed
  reason              text,                          -- motif: suivi_intervention, nouvelle_panne, question, facture, devis, autre... null when blank (~30%)
  note                text                           -- note: agent free text
);

create index if not exists calls_started_at_idx on brevane.calls (started_at);
create index if not exists calls_queue_idx      on brevane.calls (queue, started_at);
create index if not exists calls_client_idx     on brevane.calls (client_id_inferred);
create index if not exists calls_caller_idx     on brevane.calls (caller_number_norm);
create index if not exists calls_reason_idx     on brevane.calls (reason);
create index if not exists calls_missed_idx     on brevane.calls (started_at) where not answered;

-- ---------------------------------------------------------------- security
-- RLS on, no policies: only service_role / postgres (which bypass RLS) can read.
alter table brevane.emails          enable row level security;
alter table brevane.teams_messages  enable row level security;
alter table brevane.calls           enable row level security;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on brevane.emails, brevane.teams_messages, brevane.calls from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on brevane.emails, brevane.teams_messages, brevane.calls from authenticated;
  end if;
end $$;
