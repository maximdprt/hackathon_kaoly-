'use server'
import {read} from './index'
import {sql} from '../db'
export async function jobs(id:string,day:string){
if(!/^2026-12-0[1-5]$/.test(day))return []
return Array.from(await read('jobs',id,day),row=>({...row}))
}
export async function scenario(){
const [item]=await sql`select planned_id, technician_id,scheduled_date::text as day,client_id from brevane.scheduled_interventions where planned_id='PLAN-2026-0181'`
return {...item}
}