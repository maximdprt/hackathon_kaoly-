-- 04_agent_actions.sql — actions préparées par les agents IA, validées par un humain de Brévane.
-- Idempotent. Owned by Claude (agents). The web app reads it and only updates status/decided_*.

create table if not exists brevane.agent_actions (
  id            bigint generated always as identity primary key,
  created_at    timestamptz not null default now(),
  agent         text not null check (agent in ('facturation','garanties','relances','renouvellements','radar','fgas','bon_vocal')),
  kind          text not null,            -- facture_oubliee / reclamation_garantie / relance_impaye / renouvellement / offre_contrat / controle_fgas / bon_intervention
  site          text check (site in ('idf','lyon')),
  client_id     text,
  title         text not null,            -- phrase française affichée sur la carte
  detail        text,                     -- explication courte (pourquoi, d'où vient le chiffre)
  draft         jsonb,                    -- contenu préparé : lignes de facture, texte de relance, champs du bon…
  amount_eur    numeric(12,2),            -- euros en jeu (HT)
  recurring     boolean not null default false, -- true = montant annuel récurrent (contrat, F-gas)
  source_table  text,                     -- table ou vue d'origine (preuve)
  source_id     text,                     -- id de la ligne d'origine
  priority      integer not null default 50, -- 0-100, plus haut = plus urgent
  due_on        date,                     -- échéance (ex. fin du délai de 60 jours de garantie)
  status        text not null default 'en_attente' check (status in ('en_attente','validee','ignoree')),
  decided_by    text,
  decided_at    timestamptz,
  unique (agent, kind, source_table, source_id)
);
create index if not exists agent_actions_status_idx on brevane.agent_actions (status, priority desc);
create index if not exists agent_actions_client_idx on brevane.agent_actions (client_id);
create index if not exists agent_actions_created_idx on brevane.agent_actions (created_at desc);

alter table brevane.agent_actions enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on brevane.agent_actions from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on brevane.agent_actions from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant all on brevane.agent_actions to service_role;
  end if;
end $$;

-- Agent « service client » : SMS d'heure d'arrivée (ajouté le 19/12).
alter table brevane.agent_actions drop constraint if exists agent_actions_agent_check;
alter table brevane.agent_actions add constraint agent_actions_agent_check
  check (agent in ('facturation','garanties','relances','renouvellements','radar','fgas','bon_vocal','service_client'));

-- Agents avoirs, pièces, devis, kit camion, pannes répétées (ajoutés le 19/12).
alter table brevane.agent_actions drop constraint if exists agent_actions_agent_check;
alter table brevane.agent_actions add constraint agent_actions_agent_check
  check (agent in ('facturation','garanties','relances','renouvellements','radar','fgas','bon_vocal','service_client',
                   'avoirs','pieces','devis','kit_camion','pannes_repetees'));
