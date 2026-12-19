import {sql} from '../db'
import {queries} from './index'
export const toNameKey = (q: string) =>
  q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// "Pausa Café" -> "pausa cafe" ; "Tartines & Cie" -> "tartines cie" ; "Saint-Ouen" -> "saint ouen"

// Critères du score client (docs/spec/02-data-contract.md § 3.10, requête batch vérifiée)
const SCORE_CTE=`gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
c1 as (select client_id, count(*) n from brevane.v_interventions_enriched
       where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
         and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01' group by 1),
c2 as (select e.client_id, count(*) n from brevane.equipment e join gwp g using (refrigerant)
       where e.charge_kg * g.gwp / 1000 >= 5 and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end) group by 1),
c3 as (select client_id, (bool_or(status = 'échu non renouvelé') and not bool_or(status = 'actif'))
            or bool_or(status = 'actif' and renewal_type = 'expresse' and
               (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date < date '2026-12-01' + 60) r
       from brevane.contracts group by 1),
c4 as (select client_id, count(*) n from brevane.v_receivables where days_overdue > 0 group by 1),
c5 as (select client_id, sum(amount_ht) s from brevane.invoices where invoice_date > date '2026-12-01' - 366 and invoice_date <= date '2026-12-01' group by 1)`
const SCORE_EXPR=`least(coalesce(c1.n,0),5)*5 + least(coalesce(c2.n,0),4)*5 + case when coalesce(c3.r,false) then 20 else 0 end
       + case when coalesce(c4.n,0) > 0 then 15 else 0 end
       + case when coalesce(c5.s,0) >= 5000 then 20 when coalesce(c5.s,0) >= 1000 then 10 else 0 end`

export function customers(q:string,site:string|null,tag:string,order:string,offset:number){
const filter=tag==='gaz'?queries.checks:tag==='convertir'?queries.conversion:tag==='renouveler'?queries.renewals:null
const extra=filter?'and c.client_id in (select client_id from ('+filter+') as targets)':tag==='relancer'?'and f.late>0':''
const sort=order==='retard'?'f.late desc nulls last,':order==='score'?'score desc,':''
return sql.unsafe(`with ${SCORE_CTE}
select c.client_id,c.name,c.site,c.city,c.segment,k.tier,f.late,count(*) over()::int total,
(select count(*) from brevane.equipment e where e.client_id=c.client_id)::int machines,
coalesce(c1.n,0)::int breakdowns,coalesce(c2.n,0)::int fgas_due,coalesce(c3.r,false) contract_at_risk,coalesce(c4.n,0)::int overdue_invoices,
(${SCORE_EXPR})::int score
from brevane.clients c left join (select client_id,max(tier) tier from brevane.contracts where status='actif' group by client_id) k using(client_id)
left join (select client_id,sum(amount_ttc) late from brevane.v_receivables where days_overdue>0 group by client_id) f using(client_id)
left join c1 using(client_id) left join c2 using(client_id) left join c3 using(client_id) left join c4 using(client_id) left join c5 using(client_id)
where ($1::text is null or c.site=$1) and c.name_key ilike '%'||$2::text||'%' ${extra}
order by ${sort} c.name_key,c.client_id limit 50 offset $3::int`,[site,toNameKey(q),offset])
}

// Score d'un client, requête § 3.10 telle quelle
export const SCORE_SQL=`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
c1 as (
  select count(*)::int as breakdowns_no_contract_12m
  from brevane.v_interventions_enriched
  where client_id = $1::text and visit_type = 'depannage' and status <> 'annulee'
    and coverage_tier is null and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'
),
c2 as (
  select count(*)::int as fgas_due_machines
  from brevane.equipment e join gwp g using (refrigerant)
  where e.client_id = $1::text and e.charge_kg * g.gwp / 1000 >= 5
    and (e.last_leak_check_on is null or e.last_leak_check_on <
         date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
),
c3 as (
  select coalesce(
           (bool_or(status = 'échu non renouvelé') and not bool_or(status = 'actif'))
           or bool_or(status = 'actif' and renewal_type = 'expresse' and
                (start_date + make_interval(years => extract(year from age(date '2026-11-30', start_date))::int + 1))::date
                  < date '2026-12-01' + 60), false) as contract_at_risk
  from brevane.contracts where client_id = $1::text
),
c4 as (
  select count(*)::int as overdue_invoices, coalesce(sum(amount_ttc), 0) as overdue_ttc
  from brevane.v_receivables where client_id = $1::text and days_overdue > 0
),
c5 as (
  select coalesce(sum(amount_ht), 0) as revenue_12m_ht from brevane.invoices
  where client_id = $1::text and invoice_date > date '2026-12-01' - 366 and invoice_date <= date '2026-12-01'
)
select c1.breakdowns_no_contract_12m, c2.fgas_due_machines, c3.contract_at_risk,
       c4.overdue_invoices, c4.overdue_ttc, c5.revenue_12m_ht,
       least(c1.breakdowns_no_contract_12m, 5) * 5
     + least(c2.fgas_due_machines, 4) * 5
     + case when c3.contract_at_risk then 20 else 0 end
     + case when c4.overdue_invoices > 0 then 15 else 0 end
     + case when c5.revenue_12m_ht >= 5000 then 20 when c5.revenue_12m_ht >= 1000 then 10 else 0 end as score
from c1, c2, c3, c4, c5`
export async function clientScore(id:string):Promise<Record<string,any>|undefined>{const [r]=await sql.unsafe(SCORE_SQL,[id]);return r}
