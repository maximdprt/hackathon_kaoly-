import 'server-only'
import {sql} from '../db'

// Requêtes vérifiées : docs/spec/02-data-contract.md § 8 (reprises telles quelles, « limit 20 » ajouté aux listes).
export const commercialQueries={
fgasTotals:`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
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
fgasClients:`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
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
order by annual_eur desc, machines_due desc
limit 20`,
conversionTotals:`with b as (
  select client_id, site, count(*) n from brevane.v_interventions_enriched
  where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
    and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01' and client_id is not null
  group by 1, 2 having count(*) >= 3
)
select case when grouping(b.site) = 1 then 'groupe' else b.site end as scope, count(*)::int as clients,
       sum(480 + 60 * greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1))::numeric as potential_eur,
       count(*) filter (where exists (select 1 from brevane.contracts k where k.client_id = b.client_id and k.status = 'actif'))::int as with_active_contract
from b group by grouping sets ((b.site), ()) order by scope`,
conversionClients:`with b as (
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
order by b.breakdowns_12m desc, potential_eur desc
limit 20`,
renewalTotals:`select case when grouping(site) = 1 then 'groupe' else coalesce(site, 'sans_site') end as scope,
       count(*) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366)::int as expired_12m,
       sum(annual_price_ht) filter (where status = 'échu non renouvelé' and end_date > date '2026-12-01' - 366) as expired_12m_eur,
       count(*) filter (where status = 'actif' and (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60)::int as due_60d,
       sum(annual_price_ht) filter (where status = 'actif' and (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60) as due_60d_eur
from brevane.contracts where renewal_type = 'expresse'
group by grouping sets ((site), ()) order by scope`,
renewalContracts:`select k.contract_id, k.site, k.client_id, c.name as client_name, k.tier, k.annual_price_ht, k.status,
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
order by bucket, k.annual_price_ht desc`,
}
export type CommercialQuery=keyof typeof commercialQueries

type Row=Record<string,unknown>
export type FgasClient={client_id:string,client_name:string|null,site:string,machines_due:number,machines_ge50t:number,max_t_co2eq:number,annual_eur:number,total_clients:number}
export type ConversionClient={client_id:string,client_name:string|null,site:string,breakdowns_12m:number,last_breakdown:Date|string,machines:number,potential_eur:number,has_active_contract:boolean,total_clients:number}
export type RenewalContract={contract_id:string,site:string,client_id:string|null,client_name:string|null,tier:string,annual_price_ht:number,status:string,end_date:Date|string|null,next_anniversary:Date|string|null,bucket:'echu'|'a_echeance',client_has_other_active:boolean}

const pick=(rows:Row[],site:string|null)=>rows.find(r=>r.scope===(site??'groupe'))??{}
const run=(k:CommercialQuery,params:(string|null)[]=[])=>sql.unsafe(commercialQueries[k],params) as unknown as Promise<Row[]>

export async function campaigns(site:string|null){
const [ft,fc,ct,cc,rt,rc]=await Promise.all([run('fgasTotals'),run('fgasClients',[site]),run('conversionTotals'),run('conversionClients',[site]),run('renewalTotals'),run('renewalContracts',[site])])
const f=pick(ft,site),c=pick(ct,site),r=pick(rt,site)
const contracts=rc.map(x=>({...x,annual_price_ht:Number(x.annual_price_ht)}) as RenewalContract)
return {
fgas:{clients:Number(f.clients??0),machines:Number(f.machines??0),annual:Number(f.annual_eur??0),
  list:fc.map(x=>({...x,max_t_co2eq:Number(x.max_t_co2eq),annual_eur:Number(x.annual_eur)}) as FgasClient)},
conversion:{clients:Number(c.clients??0),annual:Number(c.potential_eur??0),withContract:Number(c.with_active_contract??0),
  list:cc.map(x=>({...x,potential_eur:Number(x.potential_eur)}) as ConversionClient)},
renewal:{expired:Number(r.expired_12m??0),expiredEur:Number(r.expired_12m_eur??0),due:Number(r.due_60d??0),dueEur:Number(r.due_60d_eur??0),
  expiredList:contracts.filter(x=>x.bucket==='echu').slice(0,20),dueList:contracts.filter(x=>x.bucket==='a_echeance').slice(0,20)},
}}
