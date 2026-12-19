import 'server-only'
import {sql} from '../db'

// Requêtes de l'écran Parc machines et F-gas (docs/spec/02-data-contract.md § 7, § 8.1, § 4.3).
// PRG (§ 0.6) : t CO2eq = charge_kg × PRG / 1000 ; ≥ 5 t → contrôle tous les 12 mois, ≥ 50 t → tous les 6 mois.
const GWP = `gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1))`

export const machineQueries = {
// § 7.2 tel quel : machines soumises, hors contrat, en retard (colonne a_rule_6_12_parc_only = chiffre retenu)
fgasSummary: `with ${GWP},
m as (
  select e.*, e.charge_kg * g.gwp / 1000 as t, (k.status is not distinct from 'actif') as under_contract,
         exists (select 1 from brevane.interventions i where i.equipment_id = e.equipment_id
                   and i.visit_type = 'controle_etancheite' and i.status = 'terminee'
                   and i.visit_date > date '2026-12-01' - 366 and i.visit_date <= date '2026-12-01') as visit_check_12m
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5
)
select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*)::int as subject_ge5t,
       count(*) filter (where not under_contract)::int as out_of_contract,
       count(*) filter (where not under_contract and (last_leak_check_on is null or last_leak_check_on <
              date '2026-12-01' - case when t >= 50 then interval '6 months' else interval '12 months' end))::int as a_rule_6_12_parc_only,
       count(*) filter (where not under_contract and not visit_check_12m and (last_leak_check_on is null or last_leak_check_on < date '2026-12-01' - interval '12 months'))::int as c_prior_rule_12_parc_and_visits,
       count(*) filter (where under_contract and (last_leak_check_on is null or last_leak_check_on <
              date '2026-12-01' - case when t >= 50 then interval '6 months' else interval '12 months' end))::int as in_contract_overdue,
       count(*) filter (where not under_contract and last_leak_check_on is null)::int as out_of_contract_never_checked
from m group by grouping sets ((site), ()) order by scope`,

// § 8.1 tel quel : potentiel annuel HT des contrôles en retard hors contrat (145 € Paris, 135 € Lyon, × 2 si ≥ 50 t)
fgasPotential: `with ${GWP},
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

// § 7.1 + filtres gaz ($5) et contrat ($6), âge (mise en service), tri inchangé.
// $1 site, $2 en retard, $3 limit, $4 offset, $5 fluide, $6 sous contrat
fleet: `with ${GWP},
m as (
  select e.equipment_id, e.site, e.client_id, c.name as client_name, e.equipment_type, e.brand, e.model,
         e.refrigerant, e.charge_kg, round(e.charge_kg * g.gwp / 1000, 2) as t_co2eq,
         case when e.charge_kg * g.gwp / 1000 >= 50 then 6 else 12 end as check_period_months,
         e.last_leak_check_on, (k.status is not distinct from 'actif') as under_contract, k.tier as contract_tier,
         e.commissioned_on, extract(year from age(date '2026-12-01', e.commissioned_on))::int as age_years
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
  and ($5::text is null or refrigerant = $5::text)
  and ($6::boolean is null or under_contract = $6::boolean)
order by t_co2eq desc, equipment_id
limit $3::int offset $4::int`,

// Fluides présents parmi les machines soumises (options du filtre « Gaz »)
gases: `with ${GWP}
select e.refrigerant, count(*)::int as machines
from brevane.equipment e join gwp g using (refrigerant)
where e.charge_kg * g.gwp / 1000 >= 5 and ($1::text is null or e.site = $1::text)
group by e.refrigerant order by machines desc`,

// § 4.3 + calcul F-gas (§ 0.6), contrat détaillé, âge et pannes sur 12 mois (risque)
machine: `with ${GWP}
select e.equipment_id, e.client_id, e.site, e.equipment_type, e.brand, e.model, e.serial_number, e.commissioned_on,
       e.sold_by_brevane, e.refrigerant, e.charge_kg, e.contract_id, e.last_leak_check_on, e.location,
       c.name as client_name, c.address, c.postal_code, c.city, c.phone,
       k.tier as contract_tier, k.status as contract_status, k.renewal_type, k.start_date, k.end_date, k.annual_price_ht,
       (k.status is not distinct from 'actif') as under_contract,
       extract(year from age(date '2026-12-01', e.commissioned_on))::int as age_years,
       round(e.charge_kg * g.gwp / 1000, 2) as t_co2eq,
       case when e.charge_kg * g.gwp / 1000 >= 50 then 6 when e.charge_kg * g.gwp / 1000 >= 5 then 12 end as check_period_months,
       case when e.charge_kg * g.gwp / 1000 >= 5 then
         (e.last_leak_check_on + make_interval(months => case when e.charge_kg * g.gwp / 1000 >= 50 then 6 else 12 end))::date end as next_check_due,
       (e.charge_kg * g.gwp / 1000 >= 5 and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - make_interval(months => case when e.charge_kg * g.gwp / 1000 >= 50 then 6 else 12 end))) as overdue,
       (select count(*) from brevane.interventions i where i.equipment_id = e.equipment_id
          and i.visit_type = 'depannage' and i.status <> 'annulee'
          and i.visit_date > date '2026-12-01' - 366 and i.visit_date <= date '2026-12-01')::int as breakdowns_12m
from brevane.equipment e
left join gwp g on g.refrigerant = e.refrigerant
left join brevane.clients c on c.client_id = e.client_id
left join brevane.contracts k on k.contract_id = e.contract_id
where e.equipment_id = $1::text`,

// § 7.3 tel quel
history: `select i.intervention_id, i.visit_date, i.visit_type, i.priority, i.status, i.outcome, i.fault_code,
       i.reported_symptom, i.technician_id, i.technician_raw, i.on_site_min, i.notes,
       (select array_agg(pu.part_ref) from brevane.parts_used pu where pu.intervention_id = i.intervention_id) as parts_used,
       i.part_refs_in_notes,
       (select f.invoice_id from brevane.invoices f where f.matched_intervention_id = i.intervention_id limit 1) as invoice_id
from brevane.interventions i
where i.equipment_id = $1::text
order by i.visit_date desc`,

// Pièces posées sur la machine (parts_used + libellé catalogue)
parts: `select pu.part_ref, pc.label, pc.family, sum(pu.quantity) as quantity, max(i.visit_date) as last_fitted, count(*)::int as times
from brevane.parts_used pu
join brevane.interventions i on i.intervention_id = pu.intervention_id
left join brevane.parts_catalog pc on pc.part_ref = pu.part_ref
where i.equipment_id = $1::text
group by pu.part_ref, pc.label, pc.family
order by last_fitted desc`,
} as const

export type MachineQuery = keyof typeof machineQueries
type P = string|number|boolean|null
export function readMachines(key:MachineQuery,...params:P[]){return sql.unsafe(machineQueries[key],params)}
