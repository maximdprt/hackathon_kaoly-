import 'server-only'
import {sql} from '../db'
import {business} from '../config/business'
// Requêtes propres à l'app technicien (/m/tech/[id]) : panne répétée, pièces (camion, magasin, collègues), « Moi ».
// Date de référence des données : 2026-12-01 (docs/spec/08-team-brief.md).
type Row=Record<string,any>
const plain=<T,>(rows:Iterable<T>)=>Array.from(rows,r=>({...r}) as Row)

// Dépannages des 6 derniers mois par machine (alerte « panne répétée » si ≥ 3, même règle que /atelier)
export async function repeats(equipment:string[]){
const ids=equipment.filter(Boolean)
if(!ids.length)return {} as Record<string,number>
const rows=await sql`select equipment_id,count(*)::int n from brevane.interventions
where visit_type='depannage' and equipment_id = any(${ids}) and visit_date>date '2026-12-01'-182 and visit_date<=date '2026-12-01'
group by 1`
return Object.fromEntries(Array.from(rows,r=>[r.equipment_id as string,Number(r.n)]))}

// Stock de mon camion, trié par famille puis libellé
export async function vanStock(id:string){
const rows=await sql`select v.part_ref,v.quantity::int qte,v.kit_target_quantity::int cible,c.label,c.family
from brevane.van_stock v left join brevane.parts_catalog c using(part_ref)
where v.technician_id=${id} order by (v.quantity<coalesce(v.kit_target_quantity,0)) desc,c.family,c.label`
return plain(rows)}

// Pièces attendues sur mes interventions planifiées et où les trouver le jour même
// (mon camion → magasin de l'agence → camion d'un collègue du même site au travail ce jour-là), cf. atelier.blocked
export async function partsNeeded(id:string){
const rows=await sql`select s.planned_id,s.scheduled_date::text as day,s.slot_start,s.status,coalesce(cl.name,s.client_name) client_name,s.expected_part_ref part_ref,c.label,
 coalesce((select sum(quantity) from brevane.van_stock v where v.technician_id=s.technician_id and v.part_ref=s.expected_part_ref),0)::int mine,
 coalesce((select sum(quantity) from brevane.warehouse_stock w where w.site=s.site and w.part_ref=s.expected_part_ref and w.quantity>0),0)::int magasin,
 (select min(warehouse) from brevane.warehouse_stock w where w.site=s.site) depot,
 (select jsonb_agg(jsonb_build_object('tech',t.full_name,'qte',v.quantity) order by v.quantity desc) from brevane.van_stock v
   join brevane.technician_roster r on r.technician_id=v.technician_id and r.roster_date=s.scheduled_date and r.status='travail'
   join brevane.technicians t on t.technician_id=v.technician_id
  where v.site=s.site and v.part_ref=s.expected_part_ref and v.quantity>0 and v.technician_id<>s.technician_id) camions
from brevane.scheduled_interventions s left join brevane.parts_catalog c on c.part_ref=s.expected_part_ref left join brevane.clients cl on cl.client_id=s.client_id
where s.technician_id=${id} and s.expected_part_ref is not null order by s.scheduled_date,s.slot_start`
return Array.from(rows,r=>({...r,camions:(r.camions??[]) as {tech:string,qte:number}[]}) as Row&{camions:{tech:string,qte:number}[]})}

// « Moi » : bons envoyés (actions créées à partir de mes bons), interventions des 30 derniers jours, heures rendues
export async function me(id:string){
const [bons,[month],recent]=await Promise.all([
sql`select a.id::text id,a.agent,a.kind,a.status,a.created_at,a.title,coalesce(cl.name,s.client_name) client_name,s.planned_id,
 (a.draft->'score'->>'total')::numeric score,a.due_on::text due_on,a.amount_eur,a.draft->>'to' dest,a.draft->>'objet' objet,
 (a.draft->'estimation'->>'comparables')::int comparables
from brevane.agent_actions a join brevane.scheduled_interventions s on s.planned_id=a.source_id
left join brevane.clients cl on cl.client_id=s.client_id
where a.source_table='bon_vocal' and s.technician_id=${id} order by a.created_at desc`,
sql`select count(*)::int n,count(*) filter(where outcome='resolu')::int resolu,count(*) filter(where visit_type='depannage')::int depannages,
 count(*) filter(where outcome='piece_a_commander')::int a_commander
from brevane.interventions where technician_id=${id} and visit_date>date '2026-12-01'-30 and visit_date<=date '2026-12-01'`,
sql`select intervention_id,visit_date,visit_type,outcome,coalesce(c.name,'Customer') client_name from brevane.interventions i left join brevane.clients c using(client_id)
where i.technician_id=${id} and visit_date>date '2026-12-01'-30 and visit_date<=date '2026-12-01' order by visit_date desc limit 5`])
const list=plain(bons)
const reports=list.filter(b=>b.kind==='bon_intervention')
const scores=reports.map(b=>b.score==null?null:Number(b.score)).filter((v):v is number=>v!=null)
const minutes=list.reduce((a,b)=>a+(business.minutes[b.agent]??0),0)
// Messages préparés pour mes clients (compte rendu, relance de devis) et devis chiffrés automatiquement
const messages=list.filter(b=>b.kind==='compte_rendu_client'||b.kind==='relance_devis'),quotes=list.filter(b=>b.kind==='devis_remplacement')
return {bons:reports,messages,quotes,actions:list.length,score:scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null,hours:minutes/60,
month:{n:Number(month?.n??0),resolu:Number(month?.resolu??0),depannages:Number(month?.depannages??0),aCommander:Number(month?.a_commander??0)},recent:plain(recent)}}

// Carte « Contact » du rendez-vous : interlocuteur, téléphone, e-mail et dernier échange (dernier e-mail ou appel relié au client)
export async function contact(clientId?:string|null){
if(!clientId)return null
const [c]=await sql`select c.contact_name,c.phone,c.email,
 (select jsonb_build_object('at',m.sent_at,'direction',m.direction,'subject',m.subject,'id',m.email_id) from brevane.emails m
   where m.client_ids @> array[c.client_id] and m.sent_at<date '2026-12-01'+1 order by m.sent_at desc limit 1) mail,
 (select jsonb_build_object('at',k.started_at,'answered',k.answered,'reason',k.reason,'note',k.note,'id',k.call_id) from brevane.calls k
   where k.client_id_inferred=c.client_id and k.started_at<date '2026-12-01'+1 order by k.started_at desc limit 1) call
from brevane.clients c where c.client_id=${clientId}`
if(!c)return null
const mail=c.mail as Row|null,call=c.call as Row|null
const last=!mail&&!call?null:!call||(mail&&new Date(mail.at)>new Date(call.at))?{kind:'email' as const,...mail!}:{kind:'call' as const,...call!}
return {name:c.contact_name as string|null,phone:c.phone as string|null,email:c.email as string|null,last}}
