import 'server-only'
import {sql} from '../db'
import {actions} from './actions'

export const devisQueries={
summary:`-- Devis en jeu au 1er décembre 2026
select status,count(*),sum(amount_ht) montant_ht,
  avg(date '2026-12-01'-coalesce(sent_on,requested_on)) attente_j
from brevane.quotes
where status in ('a_envoyer','en_attente')
   or (status='sans_reponse' and sent_on>date '2026-12-01'-182)   -- sans réponse depuis moins de 6 mois
group by status`,
delay:`-- Délai de traitement (demande → envoi), devis envoyés sur 12 mois
select avg(sent_on-requested_on) delai_j,
  avg((status='accepte')::int) filter(where sent_on-requested_on<=2) accept_rapide,
  avg((status='accepte')::int) filter(where sent_on-requested_on>7)  accept_lent
from brevane.quotes where sent_on>date '2026-12-01'-365 and sent_on<=date '2026-12-01' and status in ('accepte','refuse','sans_reponse')`,
list:`-- Liste triée : à envoyer d'abord, puis par montant
select q.*,c.name from brevane.quotes q left join brevane.clients c using(client_id) where ... order by statut, amount_ht desc`,
}

const open=(site:string|null)=>sql`(q.status in ('a_envoyer','en_attente') or (q.status='sans_reponse' and q.sent_on>date '2026-12-01'-182)) and (${site}::text is null or q.site=${site})`

export async function summary(site:string|null){
const rows=await sql`select q.status,count(*)::int n,coalesce(sum(q.amount_ht),0) montant,avg(date '2026-12-01'-coalesce(q.sent_on,q.requested_on))::float attente
from brevane.quotes q where ${open(site)} group by q.status`
const by=Object.fromEntries(Array.from(rows,r=>[String(r.status),{n:Number(r.n),montant:Number(r.montant),attente:Number(r.attente)}]))
const zero={n:0,montant:0,attente:0}
const total=Array.from(rows).reduce((a,r)=>a+Number(r.montant),0),count=Array.from(rows).reduce((a,r)=>a+Number(r.n),0)
return {a_envoyer:by.a_envoyer??zero,en_attente:by.en_attente??zero,sans_reponse:by.sans_reponse??zero,total,count}
}

export async function delay(site:string|null){
const [r]=await sql`select avg(sent_on-requested_on)::float delai,count(*)::int n,
 avg((status='accepte')::int) filter(where sent_on-requested_on<=2)::float rapide,count(*) filter(where sent_on-requested_on<=2)::int n_rapide,
 avg((status='accepte')::int) filter(where sent_on-requested_on>7)::float lent,count(*) filter(where sent_on-requested_on>7)::int n_lent
from brevane.quotes where sent_on>date '2026-12-01'-365 and sent_on<=date '2026-12-01' and status in ('accepte','refuse','sans_reponse') and (${site}::text is null or site=${site})`
return {delai:r.delai==null?null:Number(r.delai),n:Number(r.n),rapide:r.rapide==null?null:Number(r.rapide),n_rapide:Number(r.n_rapide),lent:r.lent==null?null:Number(r.lent),n_lent:Number(r.n_lent)}
}

export async function quoteList(site:string|null,status:string|null,offset=0){
const rows=await sql`select q.quote_id,q.site,q.client_id,c.name client_name,q.requested_on::text requested_on,q.sent_on::text sent_on,q.lead_source,q.work_type,q.amount_ht,q.status,q.linked_intervention_id,
 (date '2026-12-01'-coalesce(q.sent_on,q.requested_on))::int age,count(*) over()::int total
from brevane.quotes q left join brevane.clients c on c.client_id=q.client_id
where ${open(site)} and (${status}::text is null or q.status=${status})
order by case q.status when 'a_envoyer' then 0 when 'en_attente' then 1 else 2 end,q.amount_ht desc,q.quote_id limit 50 offset ${offset}`
return Array.from(rows,r=>({...r}) as Record<string,any>)
}

export const devisActions=(site:string|null)=>actions({site,agent:'devis',status:'en_attente',limit:8})
