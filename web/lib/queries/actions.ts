import {sql} from '../db'
export async function actions({site=null,agent=null,status=null,client=null,priority=false,limit=50,offset=0}:{site?:string|null,agent?:string|null,status?:string|null,client?:string|null,priority?:boolean,limit?:number,offset?:number}={}){
const rows=await sql`select a.*,c.name as client_name,count(*) over()::int total from brevane.agent_actions a left join brevane.clients c on c.client_id=a.client_id
where (${site}::text is null or a.site=${site}) and (${agent}::text is null or a.agent=${agent}) and (${status}::text is null or a.status=${status}) and (${client}::text is null or a.client_id=${client})
order by ${priority?sql`priority desc, amount_eur desc nulls last,`:sql``} a.created_at desc,a.id desc limit ${limit} offset ${offset}`
return Array.from(rows,r=>({...r,id:String(r.id)}))
}