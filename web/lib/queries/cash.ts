import {sql} from '../db'
import {queries} from './index'
// Les paramètres sont liés par le pilote. Seule la requête fixe du contrat est composée.
const detected=`with candidates as (
select 'facturation' agent,intervention_id ref,client_id,site,estimated_amount_ht amount,visit_date as day,days_since_visit days,visit_type category,outcome,coalesce(t.full_name,u.technician_raw) tech from brevane.v_unbilled_priced u left join brevane.technicians t using(technician_id,site)
where ($1::text is null or site=$1)
union all select 'relances',invoice_id,client_id,site,amount_ttc,due_date,days_overdue,category,null,null from brevane.v_receivables where days_overdue>0 and ($1::text is null or site=$1)
union all select 'garanties',intervention_id||':'||part_ref,client_id,site,claim_value_eur,claim_deadline,days_left,part_label,null,null from (${queries.eligible}) g)
select x.*,c.name,a.id action_id,a.status from candidates x left join brevane.clients c using(client_id)
left join brevane.agent_actions a on a.agent=x.agent and a.source_id=x.ref
where ($2::text is null and a.id is null or x.agent=$2::text)`
export async function cash(site:string|null,agent:string|null,offset:number){
const [lines,queue]=await Promise.all([sql.unsafe(`select *,count(*) over()::int total,sum(amount) filter(where agent='relances') over() ttc,sum(amount) filter(where agent<>'relances') over() ht from (${detected}) z order by case when agent='relances' then days*amount when agent='garanties' then -days else amount end desc,ref limit 50 offset $3::int`,[site,agent,offset]),
sql`select a.*,c.name client_name from brevane.agent_actions a left join brevane.clients c using(client_id)
where a.status in ('en_attente','validee') and a.agent in ('relances','garanties','facturation') and (${site}::text is null or a.site=${site}) order by priority desc,created_at desc`])
return {lines,queue:Array.from(queue,r=>({...r,id:String(r.id)} as Record<string,any>))}}