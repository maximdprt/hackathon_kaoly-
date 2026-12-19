import {sql} from '../db'
export async function actions({site=null,agent=null,status=null,client=null,priority=false,limit=50,offset=0}:{site?:string|null,agent?:string|null,status?:string|null,client?:string|null,priority?:boolean,limit?:number,offset?:number}={}){
const rows=await sql`select a.*,c.name as client_name,count(*) over()::int total from brevane.agent_actions a left join brevane.clients c on c.client_id=a.client_id
where (${site}::text is null or a.site=${site}) and (${agent}::text is null or a.agent=${agent}) and (${status}::text is null or a.status=${status}) and (${client}::text is null or a.client_id=${client})
order by ${priority?sql`priority desc, amount_eur desc nulls last,`:sql``} a.created_at::date desc, row_number() over (partition by a.agent order by a.priority desc, a.id) , a.priority desc, a.id desc limit ${limit} offset ${offset}`
return Array.from(rows,r=>({...r,id:String(r.id)}) as Record<string,any>)
}
// Nombre d'actions par agent (schéma « Sources et agents » du journal)
export async function agentCounts(site:string|null){
const rows=await sql`select agent,count(*)::int total,count(*) filter(where status='en_attente')::int pending
from brevane.agent_actions where (${site}::text is null or site=${site}) group by agent`
return Object.fromEntries(Array.from(rows,r=>[r.agent as string,{total:r.total as number,pending:r.pending as number}]))
}
