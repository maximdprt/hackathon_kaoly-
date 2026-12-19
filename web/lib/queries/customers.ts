import {sql} from '../db'
import {queries} from './index'
export const toNameKey = (q: string) =>
  q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// "Pausa Café" -> "pausa cafe" ; "Tartines & Cie" -> "tartines cie" ; "Saint-Ouen" -> "saint ouen"

export function customers(q:string,site:string|null,tag:string,order:string,offset:number){
const filter=tag==='gaz'?queries.checks:tag==='convertir'?queries.conversion:tag==='renouveler'?queries.renewals:null
const extra=filter?'and c.client_id in (select client_id from ('+filter+') as targets)':tag==='relancer'?'and f.late>0':''
const sort=order==='retard'?'f.late desc nulls last,':''
return sql.unsafe(`select c.client_id,c.name,c.site,c.city,c.segment,k.tier,f.late,count(*) over()::int total,
(select count(*) from brevane.equipment e where e.client_id=c.client_id) machines
from brevane.clients c left join (select client_id,max(tier) tier from brevane.contracts where status='actif' group by client_id) k using(client_id)
left join (select client_id,sum(amount_ttc) late from brevane.v_receivables where days_overdue>0 group by client_id) f using(client_id)
where ($1::text is null or c.site=$1) and c.name_key ilike '%'||$2::text||'%' ${extra}
order by ${sort} c.name_key,c.client_id limit 50 offset $3::int`,[site,toNameKey(q),offset])
}