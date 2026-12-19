import 'server-only'
import {sql} from '../db'
import {business,teams} from '../config/business'
// Page Impact (espace Admin) : ce que Sentinel rend aux équipes. Chaque requête est affichée telle quelle dans « Source ».
export const IMPACT_SQL={
actions:`select agent,status,(decided_by is not null) as human,count(*)::int n,coalesce(sum(amount_eur),0)::float8 eur
from brevane.agent_actions where ($1::text is null or site=$1) group by 1,2,3`,
lyon:`select count(*)::int n,avg(typed_on-visit_date)::float8 days from brevane.interventions
where site='lyon' and report_medium='papier' and typed_on is not null and typed_on>=visit_date`,
paris:`select count(*)::int n,avg(v.invoice_date-i.visit_date)::float8 days from brevane.invoices v
join brevane.interventions i on i.intervention_id=v.matched_intervention_id
where i.site='idf' and v.invoice_date>=i.visit_date`,
}
export async function impact(site:string|null){
const [rows,[lyon],[paris]]=await Promise.all([sql.unsafe(IMPACT_SQL.actions,[site]),sql.unsafe(IMPACT_SQL.lyon),sql.unsafe(IMPACT_SQL.paris)])
const list=Array.from(rows,r=>({agent:String(r.agent),status:String(r.status),human:Boolean(r.human),n:Number(r.n),eur:Number(r.eur)}))
const min=(a:string)=>business.minutes[a]??0
const sum=(f:(r:typeof list[number])=>boolean,k:'n'|'eur'|'min')=>list.filter(f).reduce((v,r)=>v+(k==='min'?r.n*min(r.agent):r[k]),0)
const prepared=sum(()=>true,'n'),hours=sum(()=>true,'min')/60
const decided=sum(r=>r.status!=='en_attente','n'),byHuman=sum(r=>r.status!=='en_attente'&&r.human,'n')
return {prepared,hours,days:hours/business.hoursPerDay,
secured:sum(r=>r.status==='validee','eur'),validated:sum(r=>r.status==='validee','n'),
identified:sum(r=>r.status==='en_attente','eur'),pending:sum(r=>r.status==='en_attente','n'),
decided,byHuman,ignored:sum(r=>r.status==='ignoree','n'),
// Aucune décision encore prise : par construction, rien n'a été envoyé sans humain (decide.ts est le seul chemin)
humanPct:decided?byHuman/decided*100:100,
lyon:{n:Number(lyon?.n??0),days:Number(lyon?.days??0)},paris:{n:Number(paris?.n??0),days:Number(paris?.days??0)},
teams:teams.map(([team,agents])=>{const f=(r:typeof list[number])=>agents.includes(r.agent);const h=sum(f,'min')/60
return {team,agents,prepared:sum(f,'n'),hours:h,pending:sum(r=>f(r)&&r.status==='en_attente','n')}})}}
export type Impact=Awaited<ReturnType<typeof impact>>
