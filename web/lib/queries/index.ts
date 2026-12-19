import 'server-only'
import {sql} from '../db'
export const queries={
billable:`with v as (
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
select coalesce(site,'groupe') scope,count(*)::int billable from b where billable group by grouping sets((site),())`,
revenue:`select coalesce(site,'groupe') scope,sum(amount_ttc) revenue from brevane.invoices where invoice_date>date '2026-12-01'-365 and invoice_date<=date '2026-12-01' group by grouping sets((site),())`,
unbilled:`select coalesce(site,'groupe') scope,count(*)::int unbilled_count,round(sum(estimated_amount_ht)) unbilled_estimated_eur,sum(estimated_amount_ht) filter(where visit_date>date '2026-12-01'-366) annual_unbilled from brevane.v_unbilled_priced group by grouping sets ((site),())`,
overdue:`select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where days_overdue > 0)::int as overdue_count,
       round(sum(amount_ttc) filter (where days_overdue > 0), 0) as overdue_ttc,
       round(sum(amount_ht) filter (where days_overdue > 0), 0) as overdue_ht,
       round(sum(amount_ttc), 0) as open_ttc,
       round(sum(amount_ttc) filter (where days_overdue > 365), 0) as over_1y_ttc
from brevane.v_receivables
group by grouping sets ((site), ()) order by scope`,
renewal:`select case when grouping(site) = 1 then 'groupe' else site end as scope,
       count(*) filter (where status = 'actif' and last_renewal_date > date '2026-12-01' - 366)::int as renewed_12m,
       count(*) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)::int as expired_12m,
       round(100.0 * count(*) filter (where status = 'actif' and last_renewal_date > date '2026-12-01' - 366)
         / nullif(count(*) filter (where (status = 'actif' and last_renewal_date > date '2026-12-01' - 366)
                                    or (status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)), 0), 1) as renewal_rate_12m_pct
from brevane.contracts where renewal_type = 'expresse'
group by grouping sets ((site), ()) order by scope`,
repair:`select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as completed_breakdowns,
       count(*) filter (where outcome = 'resolu')::int as resolved,
       round(100.0 * count(*) filter (where outcome = 'resolu') / nullif(count(*), 0), 1) as ftfr_pct,
       round(100.0 * count(*) filter (where outcome = 'resolu' and visit_date > date '2026-12-01' - 366)
             / nullif(count(*) filter (where visit_date > date '2026-12-01' - 366), 0), 1) as ftfr_12m_pct
from brevane.interventions
where visit_type = 'depannage' and status = 'terminee' and visit_date <= date '2026-12-01'
group by grouping sets ((site), ()) order by scope`,
calls:`with c as (
  select site, answered,
         extract(isodow from started_at at time zone 'Europe/Paris') = 1
         and extract(hour from started_at at time zone 'Europe/Paris') between 8 and 9 as monday_8_10
  from brevane.calls
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as calls,
       round(100.0 * count(*) filter (where not answered) / count(*), 1) as missed_pct,
       round(100.0 * count(*) filter (where not answered and monday_8_10) / nullif(count(*) filter (where monday_8_10), 0), 1) as missed_monday_8_10_pct,
       round(100.0 * count(*) filter (where not answered and not monday_8_10) / nullif(count(*) filter (where not monday_8_10), 0), 1) as missed_other_pct
from c group by grouping sets ((site), ()) order by scope`,
clients:`select c.client_id, c.site, c.name, c.city, c.segment, c.is_active,
       (select count(*) from brevane.equipment e where e.client_id = c.client_id)::int as machines,
       exists (select 1 from brevane.contracts k where k.client_id = c.client_id and k.status = 'actif') as has_active_contract,
       count(*) over ()::int as total_count
from brevane.clients c
where ($1::text is null or c.name_key ilike '%' || $1::text || '%')
  and ($2::text is null or c.site = $2::text)
order by c.name_key
limit $3::int offset $4::int`,
client:`select c.client_id, c.site, c.source_system, c.name, c.chain, c.segment, c.address, c.postal_code, c.city,
       c.siret, c.contact_name, c.phone, c.email, c.sales_rep_id, c.created_on, c.credit_limit_eur, c.is_active,
       c.siret_shared_cross_site,
       (select count(*) from brevane.equipment e where e.client_id = c.client_id)::int as machines,
       (select coalesce(sum(f.amount_ht), 0) from brevane.invoices f
         where f.client_id = c.client_id and f.invoice_date > date '2026-12-01' - 366 and f.invoice_date <= date '2026-12-01') as revenue_12m_ht
from brevane.clients c where c.client_id = $1::text`,
machines:`select e.equipment_id, e.equipment_type, e.brand, e.model, e.serial_number, e.commissioned_on,
       e.refrigerant, e.charge_kg, e.last_leak_check_on, e.location, e.contract_id,
       (k.status is not distinct from 'actif') as under_contract, k.tier as contract_tier
from brevane.equipment e left join brevane.contracts k on k.contract_id = e.contract_id
where e.client_id = $1::text
order by e.equipment_type, e.equipment_id`,
contracts:`select contract_id, site, tier, renewal_type, status, start_date, end_date, last_renewal_date,
       annual_price_ht, covered_equipment_count,
       case when status = 'actif' then
         (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date
       end as next_anniversary
from brevane.contracts where client_id = $1::text order by start_date desc`,
visits:`select intervention_id, site, visit_date, visit_type, priority, status, outcome, equipment_id, equipment_raw,
       technician_id, technician_name, technician_raw, technician_match, coverage_tier, reported_symptom, notes
from brevane.v_interventions_enriched
where client_id = $1::text
order by visit_date desc, intervention_id desc
limit 20`,
invoices:`select f.invoice_id, f.site, f.invoice_date, f.category, f.amount_ht, f.amount_ttc, f.due_date, f.paid_date,
       f.reminder_count, f.matched_intervention_id, f.contract_id,
       (f.paid_date is null or f.paid_date > date '2026-12-01') as is_open,
       case when f.paid_date is null or f.paid_date > date '2026-12-01'
            then greatest(date '2026-12-01' - f.due_date, 0) else 0 end as days_overdue
from brevane.invoices f
where f.client_id = $1::text and f.invoice_date <= date '2026-12-01'
order by f.invoice_date desc`,
emails:`select email_id, thread_id, sent_at, mailbox, direction, counterparty_address, subject,
       left(body, 280) as body_preview, cardinality(client_ids) > 1 as ambiguous_client
from brevane.emails
where client_ids @> array[$1::text]
order by sent_at desc limit 10`,
phone:`select call_id, started_at, queue, answered, wait_s, duration_s, agent_id, reason, note,
       (client_id is null) as client_inferred
from brevane.calls
where client_id_inferred = $1::text
order by started_at desc limit 10`,
team:`select t.technician_id, t.full_name, t.initials, t.site, t.job_title, t.tech_level, t.initials_ambiguous,
       r.status as roster_status_today, r.on_call,
       (select count(*) from brevane.scheduled_interventions s where s.technician_id = t.technician_id)::int as planned_week
from brevane.technicians t
left join brevane.technician_roster r on r.technician_id = t.technician_id and r.roster_date = date '2026-12-01'
where (t.left_on is null or t.left_on > date '2026-12-01')
  and ($1::text is null or t.site = $1::text)
  and exists (select 1 from brevane.scheduled_interventions s where s.technician_id = t.technician_id)
order by t.site, t.full_name`,
jobs:`select s.planned_id, s.scheduled_date, s.slot_start, s.slot_end, s.status, s.visit_type, s.priority,
       s.client_id, coalesce(c.name, s.client_name) as client_name, c.address, c.postal_code, c.city, c.phone, c.contact_name,
       s.equipment_id, e.equipment_type, e.brand, e.model, e.serial_number, e.refrigerant, e.charge_kg, e.location,
       e.commissioned_on, k.contract_id, k.tier as contract_tier, (k.status is not distinct from 'actif') as under_contract,
       s.expected_part_ref, pc.label as expected_part_label, s.origin_intervention_id, s.dispatch_notes,
       h.last_visits
from brevane.scheduled_interventions s
left join brevane.clients c on c.client_id = s.client_id
left join brevane.equipment e on e.equipment_id = s.equipment_id
left join brevane.contracts k on k.contract_id = e.contract_id
left join brevane.parts_catalog pc on pc.part_ref = s.expected_part_ref
left join lateral (
  select jsonb_agg(jsonb_build_object('intervention_id', i.intervention_id, 'visit_date', i.visit_date,
           'visit_type', i.visit_type, 'outcome', i.outcome, 'fault_code', i.fault_code,
           'technician_raw', i.technician_raw, 'notes', left(i.notes, 200)) order by i.visit_date desc) as last_visits
  from (select * from brevane.interventions i0 where i0.equipment_id = s.equipment_id
        order by i0.visit_date desc limit 3) i
) h on true
where s.technician_id = $1::text and s.scheduled_date = $2::date
order by s.slot_start`,
late:`select invoice_id, site, client_id, client_name, category, invoice_date, due_date, amount_ht, amount_ttc,
       reminder_count, days_overdue, aging_bucket, round(days_overdue * amount_ttc) as priority_score,
       count(*) over ()::int as total_count
from brevane.v_receivables
where days_overdue > 0 and ($1::text is null or site = $1::text)
order by days_overdue * amount_ttc desc
limit $2::int offset $3::int`,
aging:`select aging_bucket, count(*)::int as invoices, round(sum(amount_ttc), 0) as amount_ttc
from brevane.v_receivables
where ($1::text is null or site = $1::text)
group by aging_bucket
order by array_position(array['not_due','1-30','31-60','61-90','91-365','>365'], aging_bucket)`,
claims:`select w.claim_id, w.site, w.intervention_id, w.equipment_id, w.manufacturer, w.part_ref, pc.label as part_label,
       w.claimed_on, w.claimed_amount_ht, w.status, w.credit_note_ht, w.filed_by,
       i.visit_date, w.claimed_on - i.visit_date as days_to_claim
from brevane.warranty_claims w
left join brevane.interventions i on i.intervention_id = w.intervention_id
left join brevane.parts_catalog pc on pc.part_ref = w.part_ref
where ($1::text is null or w.site = $1::text)
order by w.claimed_on desc`,
eligible:`with wm(brand, months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
pr as (
  select pu.intervention_id, pu.part_ref, pu.quantity from brevane.parts_used pu
  union
  select i.intervention_id, x.ref, 1 from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
  where i.outcome = 'resolu' and not exists (select 1 from brevane.parts_used p where p.intervention_id = i.intervention_id)
)
select i.intervention_id, i.site, i.visit_date, i.client_id, e.equipment_id, e.brand, e.commissioned_on,
       pr.part_ref, pc.label as part_label, pc.family, pc.purchase_price_ht,
       pc.purchase_price_ht * pr.quantity + 65 as claim_value_eur,
       i.visit_date + 60 as claim_deadline, (i.visit_date + 60) - date '2026-12-01' as days_left
from pr
join brevane.interventions i on i.intervention_id = pr.intervention_id
join brevane.equipment e on e.equipment_id = i.equipment_id
join wm on wm.brand = e.brand
join brevane.parts_catalog pc on pc.part_ref = pr.part_ref
where i.status = 'terminee'
  and pc.brand = e.brand
  and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
  and i.visit_date >= e.commissioned_on
  and i.visit_date <= e.commissioned_on + make_interval(months => wm.months)
  and i.visit_date <= date '2026-12-01' and i.visit_date > date '2026-12-01' - 60
  and not exists (select 1 from brevane.warranty_claims w where w.intervention_id = i.intervention_id and w.part_ref = pr.part_ref)
  and ($1::text is null or i.site = $1::text)
order by days_left, claim_value_eur desc`,
warranty:`with wm(brand, months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
pr as (
  select pu.intervention_id, pu.part_ref, pu.quantity from brevane.parts_used pu
  union
  select i.intervention_id, x.ref, 1 from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
  where i.outcome = 'resolu' and not exists (select 1 from brevane.parts_used p where p.intervention_id = i.intervention_id)
),
el as (
  select i.site, i.visit_date, pc.purchase_price_ht * pr.quantity + 65 as v,
         exists (select 1 from brevane.warranty_claims w where w.intervention_id = i.intervention_id and w.part_ref = pr.part_ref) as claimed
  from pr join brevane.interventions i on i.intervention_id = pr.intervention_id
  join brevane.equipment e on e.equipment_id = i.equipment_id
  join wm on wm.brand = e.brand
  join brevane.parts_catalog pc on pc.part_ref = pr.part_ref
  where i.status = 'terminee' and pc.brand = e.brand
    and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
    and i.visit_date >= e.commissioned_on and i.visit_date <= e.commissioned_on + make_interval(months => wm.months)
    and i.visit_date <= date '2026-12-01'
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope, count(*)::int as eligible, count(*) filter (where claimed)::int as claimed,
       count(*) filter (where not claimed and visit_date <= date '2026-12-01' - 60)::int as missed,
       round(sum(v) filter (where not claimed and visit_date <= date '2026-12-01' - 60), 0) as missed_eur,
       count(*) filter (where not claimed and visit_date > date '2026-12-01' - 60)::int as still_open, sum(v) filter(where not claimed and visit_date>date '2026-12-01'-60) warranty_eur
from el group by grouping sets ((site), ()) order by scope`,
fleet:`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.equipment_id, e.site, e.client_id, c.name as client_name, e.equipment_type, e.brand, e.model,
         e.refrigerant, e.charge_kg, round(e.charge_kg * g.gwp / 1000, 2) as t_co2eq,
         case when e.charge_kg * g.gwp / 1000 >= 50 then 6 else 12 end as check_period_months,
         e.last_leak_check_on, (k.status is not distinct from 'actif') as under_contract
  from brevane.equipment e
  join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  left join brevane.clients c on c.client_id = e.client_id
  where e.charge_kg * g.gwp / 1000 >= 5
),
m2 as (
  select m.*,
         (last_leak_check_on is null or last_leak_check_on < date '2026-12-01' - make_interval(months => check_period_months)) as overdue,
         (last_leak_check_on + make_interval(months => check_period_months))::date as next_check_due
  from m
)
select m2.*, count(*) over ()::int as total_count
from m2
where ($1::text is null or site = $1::text)
  and ($2::boolean is null or overdue = $2::boolean)
order by t_co2eq desc, equipment_id
limit $3::int offset $4::int`,
history:`select i.intervention_id, i.visit_date, i.visit_type, i.priority, i.status, i.outcome, i.fault_code,
       i.reported_symptom, i.technician_id, i.technician_raw, i.on_site_min, i.notes,
       (select array_agg(pu.part_ref) from brevane.parts_used pu where pu.intervention_id = i.intervention_id) as parts_used,
       i.part_refs_in_notes,
       (select f.invoice_id from brevane.invoices f where f.matched_intervention_id = i.intervention_id limit 1) as invoice_id
from brevane.interventions i
where i.equipment_id = $1::text
order by i.visit_date desc`,
gas:`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope, count(distinct client_id)::int as clients, count(*)::int as machines,
       sum(case when site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end)::numeric as annual_eur
from m group by grouping sets ((site), ()) order by scope`,
checks:`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.equipment_id, e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
    and ($1::text is null or e.site = $1::text)
)
select m.client_id, c.name as client_name, m.site, count(*)::int as machines_due,
       count(*) filter (where t >= 50)::int as machines_ge50t,
       round(max(t), 1) as max_t_co2eq,
       sum(case when m.site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end)::numeric as annual_eur,
       count(*) over ()::int as total_clients
from m left join brevane.clients c on c.client_id = m.client_id
group by m.client_id, c.name, m.site
order by annual_eur desc, machines_due desc`,
conversion:`with b as (
  select client_id, site, count(*)::int as breakdowns_12m, max(visit_date) as last_breakdown
  from brevane.v_interventions_enriched
  where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
    and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'
    and client_id is not null and ($1::text is null or site = $1::text)
  group by client_id, site having count(*) >= 3
)
select b.client_id, c.name as client_name, b.site, b.breakdowns_12m, b.last_breakdown,
       greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1)::int as machines,
       480 + 60 * greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1) as potential_eur,
       exists (select 1 from brevane.contracts k where k.client_id = b.client_id and k.status = 'actif') as has_active_contract,
       count(*) over ()::int as total_clients
from b left join brevane.clients c on c.client_id = b.client_id
order by b.breakdowns_12m desc, potential_eur desc`,
due:`select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)::int as expired_12m,
       sum(annual_price_ht) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366) as expired_12m_eur,
       count(*) filter (where status = 'actif' and (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60)::int as due_60d,
       sum(annual_price_ht) filter (where status = 'actif' and (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60) as due_60d_eur
from brevane.contracts where renewal_type = 'expresse'
group by grouping sets ((site), ()) order by scope`,
renewals:`select k.contract_id, k.site, k.client_id, c.name as client_name, k.tier, k.annual_price_ht, k.status,
       k.start_date, k.end_date, k.last_renewal_date,
       case when k.status = 'actif' then
         (k.start_date + make_interval(years => extract(year from age(date '2026-11-30', k.start_date))::int + 1))::date
       end as next_anniversary,
       case when k.status = 'échu non renouvelé' then 'echu' else 'a_echeance' end as bucket,
       exists (select 1 from brevane.contracts k2 where k2.client_id = k.client_id and k2.status = 'actif' and k2.contract_id <> k.contract_id) as client_has_other_active
from brevane.contracts k left join brevane.clients c on c.client_id = k.client_id
where k.renewal_type = 'expresse'
  and ($1::text is null or k.site = $1::text)
  and ( (k.status = 'échu non renouvelé' and k.end_date > date '2026-12-01' - 366)
     or (k.status = 'actif' and (k.start_date + make_interval(years => extract(year from age(date '2026-11-30', k.start_date))::int + 1))::date
           < date '2026-12-01' + 60) )
order by bucket, k.annual_price_ht desc`}
export type Query=keyof typeof queries
export function read(key:Query,...params:(string|number|boolean|null)[]){return sql.unsafe(queries[key],params)}
