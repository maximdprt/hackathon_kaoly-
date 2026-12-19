import 'server-only'
import {sql} from '../db'
import {queries} from './index'
export type Row=Record<string,any>
// Les paramètres sont liés par le pilote. Seules les requêtes fixes du contrat (02-data-contract § 5) sont composées.
// Dossiers détectés par les vues : facturation (v_unbilled_priced), relances (v_receivables), garanties (§ 5.4 candidats).
const detected=`with candidates as (
select 'facturation' agent,intervention_id ref,client_id,site,estimated_amount_ht amount,visit_date as day,days_since_visit days,visit_type category,outcome,coalesce(t.full_name,u.technician_raw) tech from brevane.v_unbilled_priced u left join brevane.technicians t using(technician_id,site)
where ($1::text is null or site=$1)
union all select 'relances',invoice_id,client_id,site,amount_ttc,due_date,days_overdue,category,null,null from brevane.v_receivables where days_overdue>0 and ($1::text is null or site=$1)
union all select 'garanties',intervention_id||':'||part_ref,client_id,site,claim_value_eur,claim_deadline,days_left,part_label,null,null from (${queries.eligible}) g)
select x.*,c.name,a.id action_id,a.status from candidates x left join brevane.clients c using(client_id)
left join brevane.agent_actions a on a.agent=x.agent and a.source_id=x.ref
where ($2::text is null and a.id is null or x.agent=$2::text)`
const urgency=`case when agent='relances' then days*amount when agent='garanties' then -days else amount end desc,ref`
const queue=(site:string|null)=>sql`select a.*,c.name client_name from brevane.agent_actions a left join brevane.clients c using(client_id)
where a.status in ('en_attente','validee') and a.agent in ('relances','garanties','facturation') and (${site}::text is null or a.site=${site}) order by priority desc,created_at desc`
const plain=(rows:Iterable<Row>)=>Array.from(rows,r=>({...r}) as Row)

/** Kanban : dossiers sans action (3 plus urgents par agent + totaux par agent), puis actions préparées et validées. */
export async function pipeline(site:string|null){
const [lines,actions]=await Promise.all([
sql.unsafe(`select * from (select z.*,row_number() over(partition by agent order by ${urgency}) rank,count(*) over(partition by agent)::int count,sum(amount) over(partition by agent) total
from (${detected}) z) y where rank<=3 order by agent,rank`,[site,null]),queue(site)])
return {lines:plain(lines),queue:Array.from(actions,r=>({...r,id:String(r.id)}) as Row)}}

/** Onglet Non facturé : interventions de v_unbilled_priced, avec l'état de l'action éventuelle. */
export async function unbilled(site:string|null,offset:number){
return plain(await sql.unsafe(`select z.*,count(*) over()::int total,sum(amount) over() sum from (${detected}) z order by amount desc,ref limit 50 offset $3::int`,[site,'facturation',offset]))}

/** Onglet Impayés : § 5.2 (retard × montant) + état de la relance, et § 5.3 balance âgée. */
export async function overdue(site:string|null,offset:number){
const [rows,aging]=await Promise.all([sql.unsafe(`select l.*,a.status from (${queries.late}) l left join brevane.agent_actions a on a.agent='relances' and a.source_id=l.invoice_id
order by l.days_overdue*l.amount_ttc desc,l.invoice_id`,[site,50,offset]),sql.unsafe(queries.aging,[site])])
return {rows:plain(rows),aging:plain(aging)}}

/** Onglet Garanties : § 5.4 candidats encore dans les 60 jours (+ client, état) et réclamations déposées. */
export async function warranties(site:string|null){
const [open,claims]=await Promise.all([sql.unsafe(`select g.*,c.name client_name,a.status from (${queries.eligible}) g left join brevane.clients c on c.client_id=g.client_id
left join brevane.agent_actions a on a.agent='garanties' and a.source_id=g.intervention_id||':'||g.part_ref order by g.days_left,g.claim_value_eur desc`,[site]),sql.unsafe(queries.claims,[site])])
return {open:plain(open),claims:plain(claims)}}
