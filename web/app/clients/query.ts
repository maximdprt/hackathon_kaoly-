import 'server-only'
import {sql} from '@/lib/db'
import {queries} from '@/lib/queries'
import {toNameKey} from '@/lib/queries/customers'

// Liste des clients avec filtres (étiquette, secteur, contrat, score) et KPI de la page.
// Même calcul que customers() de lib/queries/customers.ts (score § 3.10 inchangé), filtres en plus.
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
const BASE=`from brevane.clients c left join (select client_id,max(tier) tier from brevane.contracts where status='actif' group by client_id) k using(client_id)
left join (select client_id,sum(amount_ttc) late from brevane.v_receivables where days_overdue>0 group by client_id) f using(client_id)
left join c1 using(client_id) left join c2 using(client_id) left join c3 using(client_id) left join c4 using(client_id) left join c5 using(client_id)`

export const SCORES={haut:[60,100,'60 et plus'],moyen:[30,59,'30 à 59'],bas:[0,29,'Moins de 30']} as const
export type Filters={q:string,site:string|null,tag:string,tri:string,segment:string|null,contrat:string|null,score:keyof typeof SCORES|null,limit:number,offset:number}

export const LIST_SQL=(tag:string,tri:string)=>{
const filter=tag==='gaz'?queries.checks:tag==='convertir'?queries.conversion:tag==='renouveler'?queries.renewals:null
const extra=filter?'and c.client_id in (select client_id from ('+filter+') as targets)':tag==='relancer'?'and f.late>0':''
const sort=tri==='retard'?'f.late desc nulls last,':tri==='score'?'score desc,':''
return `with ${SCORE_CTE}, l as (
select c.client_id,c.name,c.site,c.city,c.segment,k.tier,f.late,
(select count(*) from brevane.equipment e where e.client_id=c.client_id)::int machines,
coalesce(c1.n,0)::int breakdowns,coalesce(c2.n,0)::int fgas_due,coalesce(c3.r,false) contract_at_risk,coalesce(c4.n,0)::int overdue_invoices,
(${SCORE_EXPR})::int score, c.name_key
${BASE}
where ($1::text is null or c.site=$1) and c.name_key ilike '%'||$2::text||'%' ${extra}
  and ($3::text is null or c.segment=$3::text)
  and ($4::text is null or ($4='sous')=(k.tier is not null)))
select l.*,count(*) over()::int total from l
where ($5::int is null or score between $5::int and $6::int)
order by ${sort.replace('f.late','late')} name_key,client_id limit $7::int offset $8::int`}

export function clientList(f:Filters){
const [lo,hi]=f.score?SCORES[f.score]:[null,null]
return sql.unsafe(LIST_SQL(f.tag,f.tri),[f.site,toNameKey(f.q),f.segment,f.contrat,lo,hi,f.limit,f.offset])}

// KPI de la page (périmètre du site, sans les autres filtres)
export const KPI_SQL=`with ${SCORE_CTE}
select count(*)::int total,
  count(*) filter (where f.late>0)::int to_chase, coalesce(sum(f.late),0) late_ttc,
  count(*) filter (where coalesce(c2.n,0)>0)::int fgas,
  count(*) filter (where k.tier is null)::int no_contract,
  count(*) filter (where (${SCORE_EXPR})>=60)::int priority
${BASE}
where ($1::text is null or c.site=$1)`
export async function clientKpis(site:string|null){const [r]=await sql.unsafe(KPI_SQL,[site]);return r}

export const SEGMENTS_SQL=`select segment,count(*)::int n from brevane.clients where segment is not null and ($1::text is null or site=$1) group by 1 order by n desc`
export const clientSegments=(site:string|null)=>sql.unsafe(SEGMENTS_SQL,[site])

// Carte (?vue=carte) : mêmes filtres que la liste (étiquette, recherche, secteur, contrat, score, site), sans tri ni pagination.
// Position = centre de la commune du code postal (brevane.postal_geo, géocodé via geo.api.gouv.fr), puis un léger
// décalage déterministe en tournesol (rang du client dans son code postal, par identifiant) pour que les points
// d'une même commune ne se superposent pas. Le rang est calculé sur tous les clients : un point ne bouge pas quand on filtre.
export const POINTS_SQL=(tag:string)=>{
const filter=tag==='gaz'?queries.checks:tag==='convertir'?queries.conversion:tag==='renouveler'?queries.renewals:null
const extra=filter?'and c.client_id in (select client_id from ('+filter+') as targets)':tag==='relancer'?'and f.late>0':''
return `with ${SCORE_CTE}, pos as (
select cc.client_id, g.commune, g.lat, g.lon,
  row_number() over (partition by g.postal_code order by cc.client_id) - 1 as rk
from brevane.clients cc join brevane.postal_geo g on g.postal_code = trim(cc.postal_code)),
l as (
select c.client_id,c.name,c.site,c.city,k.tier,coalesce(f.late,0) late,coalesce(c5.s,0) ca12,
coalesce(c1.n,0)::int breakdowns,coalesce(c2.n,0)::int fgas_due,coalesce(c3.r,false) contract_at_risk,
(${SCORE_EXPR})::int score,
case when pos.lat is null then null else pos.lat + 0.0011*sqrt(pos.rk)*cos(pos.rk*2.39996) end lat,
case when pos.lon is null then null else pos.lon + 0.0016*sqrt(pos.rk)*sin(pos.rk*2.39996) end lon
${BASE}
left join pos on pos.client_id = c.client_id
where ($1::text is null or c.site=$1) and c.name_key ilike '%'||$2::text||'%' ${extra}
  and ($3::text is null or c.segment=$3::text)
  and ($4::text is null or ($4='sous')=(k.tier is not null)))
select * from l where ($5::int is null or score between $5::int and $6::int)`}

export type MapPoint={id:string,name:string,city:string,site:string,tier:string|null,late:number,ca12:number,fgas:number,tags:string[],lat:number,lon:number}
export async function clientPoints(f:Omit<Filters,'tri'|'limit'|'offset'>){
const [lo,hi]=f.score?SCORES[f.score]:[null,null]
const rows=await sql.unsafe(POINTS_SQL(f.tag),[f.site,toNameKey(f.q),f.segment,f.contrat,lo,hi])
const points:MapPoint[]=[];let unplaced=0
for(const r of rows){if(r.lat==null){unplaced++;continue}
const tags=[Number(r.late)>0&&'relancer',r.fgas_due>0&&'gaz',r.breakdowns>=3&&!r.tier&&'convertir',r.contract_at_risk&&'renouveler'].filter(Boolean) as string[]
points.push({id:r.client_id,name:r.name,city:r.city,site:r.site,tier:r.tier,late:Number(r.late),ca12:Number(r.ca12),fgas:r.fgas_due,tags,lat:Number(r.lat),lon:Number(r.lon)})}
return {points,unplaced,total:rows.length}}
