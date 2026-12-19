import 'server-only'
import {sql} from '../db'
import {read} from './index'
import {toNameKey} from './customers'
// Requêtes de l'application mobile Sentinel (/m). Mêmes tables que le CRM : rien à synchroniser.
const plain=<T,>(rows:Iterable<T>)=>Array.from(rows,r=>({...r}) as Record<string,any>)
export const DAYS=['2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05']
export const validDay=(d?:string)=>d&&DAYS.includes(d)?d:DAYS[0]
export async function team(){return plain(await read('team',null))}
export async function technician(id:string){
const [t]=await sql`select technician_id,full_name,initials,site,job_title,tech_level from brevane.technicians where technician_id=${id}`
return t?{...t} as Record<string,any>:undefined}
// Nombre d'interventions par jour de la semaine (sélecteur de jour)
export async function week(id:string){
const rows=await sql`select scheduled_date::text as day,count(*)::int as n from brevane.scheduled_interventions where technician_id=${id} group by 1`
return Object.fromEntries(Array.from(rows,r=>[r.day as string,r.n as number]))}
export async function dayJobs(id:string,day:string){return plain(await read('jobs',id,validDay(day)))}
export async function job(id:string,planned:string){
const [d]=await sql`select technician_id,scheduled_date::text as day from brevane.scheduled_interventions where planned_id=${planned} and technician_id=${id}`
if(!d)return undefined
return (await dayJobs(id,d.day)).find(j=>j.planned_id===planned)}
export async function machineHistory(equipment:string){return plain(await read('history',equipment)).slice(0,6)}
export async function findClients(q:string,site:string|null){
if(!q.trim())return []
return plain(await read('clients',toNameKey(q),site,20,0))}
export async function clientCard(id:string){
const [c,machines,contracts,visits]=await Promise.all([read('client',id),read('machines',id),read('contracts',id),read('visits',id)])
if(!c[0])return undefined
return {client:{...c[0]} as Record<string,any>,machines:plain(machines),contracts:plain(contracts),visits:plain(visits).slice(0,5)}}
export async function lateInvoices(site:string|null,limit=5){return plain(await read('late',site,limit,0))}
