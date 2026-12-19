import 'server-only'
import {sql} from '@/lib/db'

// Obligation F-gas regroupée par client (règle et tarifs de fgasPotential, lib/queries/machines.ts, spec 02 § 8.1).
// Machines ≥ 5 t CO2eq hors contrat ; $2 = true : seulement celles en retard de contrôle (≥ 50 t → 6 mois, sinon 12 mois).
export const BY_CLIENT_SQL=`with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
m as (
  select e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t,
         (e.last_leak_check_on is null or e.last_leak_check_on <
          date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end) as overdue
  from brevane.equipment e join gwp g using (refrigerant)
  left join brevane.contracts k on k.contract_id = e.contract_id
  where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
    and ($1::text is null or e.site = $1::text)
)
select m.client_id, c.name as client_name, c.city, min(m.site) as site,
       count(*)::int as machines, count(*) filter (where overdue)::int as overdue,
       round(max(m.t), 1) as max_t,
       sum(case when m.site = 'idf' then 145 else 135 end * case when m.t >= 50 then 2 else 1 end)::numeric as annual_eur,
       count(*) over ()::int as total_count
from m left join brevane.clients c on c.client_id = m.client_id
where not $2::boolean or overdue
group by m.client_id, c.name, c.city
order by annual_eur desc, max_t desc, m.client_id
limit $3::int`
export const PENDING_SQL=`select a.*, c.name as client_name from brevane.agent_actions a left join brevane.clients c on c.client_id = a.client_id
where a.agent = 'fgas' and a.status = 'en_attente' and ($1::text is null or a.site = $1::text)
order by a.amount_eur desc nulls last, a.id desc limit 4`
export const byClient=(site:string|null,late:boolean,limit:number)=>sql.unsafe(BY_CLIENT_SQL,[site,late,limit])
export const pending=(site:string|null)=>sql.unsafe(PENDING_SQL,[site]).then(r=>Array.from(r,x=>({...x,id:String(x.id)}) as Record<string,any>))
