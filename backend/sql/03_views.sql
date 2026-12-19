-- 03_views.sql — analysis views over the core tables. Idempotent (create or replace).
-- "As of" date = 2026-12-01, the data-room export date (invoices dated later exist and are excluded where relevant).
-- security_invoker: views run with the caller's rights, so RLS on the base tables still applies.

-- Visit + client + machine + contract tier active on the visit date + technician.
-- One contract per client in the source, so the contract is looked up by client and visit date;
-- coverage_tier is the tier only when the machine is unknown or linked to that contract (contract scope = parc.contrat_id).
create or replace view brevane.v_interventions_enriched with (security_invoker = true) as
select
  i.*,
  c.name                 as client_name,
  c.segment              as client_segment,
  c.is_active            as client_is_active,
  e.equipment_type,
  e.brand                as equipment_brand,
  e.model                as equipment_model,
  e.refrigerant,
  e.charge_kg,
  e.contract_id          as equipment_contract_id,
  k.contract_id          as active_contract_id,
  k.tier                 as contract_tier_at_visit,
  k.renewal_type         as contract_renewal_type,
  case when k.contract_id is not null
        and (i.equipment_id is null or e.contract_id = k.contract_id)
       then k.tier end   as coverage_tier,
  t.full_name            as technician_name,
  t.tech_level           as technician_level,
  t.initials_ambiguous   as technician_initials_ambiguous
from brevane.interventions i
left join brevane.clients c   on c.client_id = i.client_id
left join brevane.equipment e on e.equipment_id = i.equipment_id
left join lateral (
  select k.*
  from brevane.contracts k
  where k.client_id = i.client_id
    and k.start_date <= i.visit_date
    and (k.end_date is null or k.end_date >= i.visit_date)
  order by k.start_date desc
  limit 1
) k on true
left join brevane.technicians t on t.technician_id = i.technician_id;

-- Completed (or client-absent) billable visits with no invoice 6 weeks after the visit
-- (accounting cut-off rule: never invoiced after 6 weeks). Billing rules from conditions_contrats_2026:
--   out of contract  -> billable (labour/parts; travel fee when client absent)
--   contract + client absent, leak check, Premium -> not billable
--   Essentiel breakdown -> labour billable; otherwise billable only if parts were used (Confort, return visits).
-- Lyon invoices with a blank 'Réf. bon' are matched to visits in the ETL (invoices.matched_intervention_id).
create or replace view brevane.v_unbilled_interventions with (security_invoker = true) as
with v as (
  select
    ie.*,
    (exists (select 1 from brevane.parts_used p where p.intervention_id = ie.intervention_id)
       or (cardinality(ie.part_refs_in_notes) > 0 and ie.outcome = 'resolu')) as has_parts  -- refs in notes of an
                                                       -- unresolved visit are parts to order, not parts fitted
  from brevane.v_interventions_enriched ie
  where ie.status in ('terminee', 'client_absent')
    and ie.visit_type in ('depannage', 'revisite', 'controle_etancheite')
    and ie.visit_date <= date '2026-12-01' - 42
),
b as (
  select v.*,
    case
      when v.coverage_tier is null                       then true
      when v.status = 'client_absent'                    then false
      when v.visit_type = 'controle_etancheite'          then false
      when v.coverage_tier = 'Premium'                   then false
      when v.coverage_tier = 'Essentiel' and v.visit_type = 'depannage' then true
      else v.has_parts
    end as billable
  from v
)
select
  b.intervention_id, b.site, b.visit_date, b.client_id, b.client_name, b.equipment_id, b.visit_type, b.status,
  b.outcome, b.coverage_tier, b.has_parts, b.technician_id, b.technician_raw, b.on_site_min, b.notes,
  date '2026-12-01' - b.visit_date as days_since_visit
from b
where b.billable
  and not exists (select 1 from brevane.invoices f where f.matched_intervention_id = b.intervention_id);

-- Invoices open on 2026-12-01 (unpaid, or paid after the export date), with days overdue and aging bucket.
create or replace view brevane.v_receivables with (security_invoker = true) as
select
  f.invoice_id, f.site, f.client_id, c.name as client_name, f.category, f.invoice_date, f.due_date,
  f.amount_ht, f.amount_ttc, f.reminder_count, f.paid_date,
  greatest(date '2026-12-01' - f.due_date, 0) as days_overdue,
  case
    when f.due_date >= date '2026-12-01'            then 'not_due'
    when date '2026-12-01' - f.due_date <= 30       then '1-30'
    when date '2026-12-01' - f.due_date <= 60       then '31-60'
    when date '2026-12-01' - f.due_date <= 90       then '61-90'
    when date '2026-12-01' - f.due_date <= 365      then '91-365'
    else '>365'
  end as aging_bucket
from brevane.invoices f
left join brevane.clients c on c.client_id = f.client_id
where f.invoice_date <= date '2026-12-01'
  and (f.paid_date is null or f.paid_date > date '2026-12-01');

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on brevane.v_interventions_enriched, brevane.v_unbilled_interventions, brevane.v_receivables from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on brevane.v_interventions_enriched, brevane.v_unbilled_interventions, brevane.v_receivables from authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select on brevane.v_interventions_enriched, brevane.v_unbilled_interventions, brevane.v_receivables to service_role;
  end if;
end $$;
