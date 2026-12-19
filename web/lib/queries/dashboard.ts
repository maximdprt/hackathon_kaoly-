import {unstable_cache} from 'next/cache'
import {read} from './index'
import {sql} from '../db'
// Date de référence des données (jeu de données arrêté au 1er décembre 2026)
export const REFERENCE_DATE='2026-12-01'
export const indicators=unstable_cache(async()=>{
const results=await Promise.all((['unbilled','overdue','warranty','due','gas','repair','calls','renewal','billable','revenue'] as const).map(async key=>Array.from(await read(key))))
return Object.fromEntries(['idf','lyon','groupe'].map(s=>[s,Object.assign({},...results.map(rows=>rows.find(r=>r.scope===s)))]))
},['indicators'],{revalidate:3600})
export function potential(d:Record<string,string>){return +d.annual_unbilled + +d.expired_12m_eur + +d.annual_eur}
export async function plan(site:string|null){
const [r]=await sql`select count(*) filter(where status='en_attente')::int pending,
coalesce(sum(amount_eur) filter(where status='validee' and (recurring or agent='facturation')),0) annual,
coalesce(sum(amount_eur) filter(where status='validee' and agent in ('relances','facturation')),0) cash
from brevane.agent_actions where (${site}::text is null or site=${site})`
return r}