import {Clock,ShieldCheck,ReceiptText,UserCheck,ChevronRight,type LucideIcon} from 'lucide-react'
import Evidence,{type Kind} from './Evidence'
import {business} from '@/lib/config/business'
import {AGENT} from '@/lib/labels'
import {IMPACT_SQL,type Impact} from '@/lib/queries/impact'
import {n,large} from '@/lib/format'

// Bloc « Impact » de l'espace Admin, partagé par le CRM (/impact) et l'app mobile (/m/admin).
// 4 KPI : temps rendu, argent sécurisé, délai bon → facture, décisions humaines. Aucun chiffre en dur hors business.ts.
export type Cell={Icon:LucideIcon,label:string,value:string,unit?:string,kind:Kind,note:string,sub:React.ReactNode,tone?:string}
const money=(v:number)=>v>=1e6?large(v):'€'+n(Math.round(v))
const h=(v:number)=>n(v,v<10?1:0)
const label=(a:string)=>(AGENT as Record<string,string>)[a]?.replace(/^Agent /,'')??a

export function cellsOf(d:Impact):Cell[]{return [
{Icon:Clock,label:'Hours given back to teams',value:h(d.hours),unit:'h',kind:'simule',note:'Minutes per action type: assumption from business.ts, detailed below.',
 sub:<>≈ {n(d.days,1)} working days ({n(business.hoursPerDay)} h) · {n(d.prepared)} actions prepared</>},
{Icon:ShieldCheck,label:'Revenue secured',value:money(d.secured),kind:'prouve',note:'Sum of actions approved by an employee.',tone:d.secured?'text-[var(--gain)]':'',
 sub:<>{money(d.identified)} identified · {n(d.pending)} pending</>},
{Icon:ReceiptText,label:'Report to invoice',value:n(Math.min(d.lyon.days,d.paris.days),0)+" to "+n(Math.max(d.lyon.days,d.paris.days),0),unit:'days',kind:'mesure',note:'Lyon: paper report typed in (typed_on − visit). Paris: visit → linked invoice.',
 sub:<>Lyon {n(d.lyon.days,1)} d to type in · Paris {n(d.paris.days,1)} d → invoice · <b className="font-medium text-[var(--ink)]">same day</b> with Sentinel</>},
{Icon:UserCheck,label:'Human decisions',value:n(d.humanPct,0),unit:'%',kind:'prouve',note:'Only an employee can approve, edit or dismiss an action (decided_by field).',
 sub:<>Nothing sent without approval · {n(d.decided)} decided · {n(d.pending)} pending</>},
]}

// Les 4 KPI. hero = accueil Admin web (chiffres en très grand), compact = app mobile.
export function ImpactKpis({d,compact=false,hero=false}:{d:Impact,compact?:boolean,hero?:boolean}){
const cells=cellsOf(d)
return <section aria-label="Sentinel impact" className={'grid overflow-hidden rounded-[10px] border border-line bg-white '+(compact?'grid-cols-2':'md:grid-cols-2 xl:grid-cols-4')}>
{cells.map((c,i)=><div key={c.label} className={'flex min-w-0 flex-col gap-2 border-line '+(compact?'px-3 py-3 ':hero?'gap-3! px-6 py-6 ':'px-5 py-4 ')+(compact?(i%2?'border-l ':'')+(i>1?'border-t':''):(i?'border-t md:border-t-0 ':'')+(i%2?'md:border-l ':'')+(i>1?'md:border-t xl:border-t-0 ':'')+(i?'xl:border-l':''))}>
<div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-muted">{!compact&&<span className="grid size-7 shrink-0 place-items-center rounded-md bg-[var(--sunken)]"><c.Icon size={15} aria-hidden/></span>}{c.label}</span>{!compact&&<Evidence kind={c.kind} note={c.note}/>}</div>
<div className="flex items-baseline gap-1.5"><span className={(compact?'text-[22px] ':hero?'text-[44px] ':'text-[28px] ')+'leading-none font-semibold tracking-[-0.03em] tabular-nums '+(c.tone??'')}>{c.value}</span>{c.unit&&<span className="text-sm font-medium text-muted">{c.unit}</span>}</div>
<p className="text-[12.5px] leading-snug text-muted">{c.sub}</p>
{compact&&<Evidence kind={c.kind} note={c.note} className="self-start"/>}
</div>)}
</section>}

export function NoJobLost({compact=false}:{compact?:boolean}){return <p className={'flex items-center gap-2 rounded-[10px] border border-line bg-[var(--subtle)] font-medium '+(compact?'px-3 py-2.5 text-sm':'px-5 py-3 text-[15px]')}><UserCheck size={18} aria-hidden className="shrink-0 text-[var(--slate)]"/>No jobs cut: Sentinel prepares, your teams decide.</p>}

export function ImpactTeams({d,compact=false}:{d:Impact,compact?:boolean}){return <section aria-label="By team" className="overflow-hidden rounded-[10px] border border-line bg-white">
<table className="w-full text-sm">
<thead><tr className="border-b border-line text-left text-xs text-muted"><th className={(compact?'px-3':'px-5')+' py-2 font-medium'}>Team</th><th className="px-3 py-2 text-right font-medium">Actions prepared</th><th className={(compact?'px-3':'px-5')+' py-2 text-right font-medium'}>Hours given back</th></tr></thead>
<tbody>{d.teams.map(t=><tr key={t.team} className="border-b border-[var(--line-soft)] last:border-0">
<td className={(compact?'px-3':'px-5')+' py-2.5'}><b className="font-medium">{t.team}</b>{!compact&&<small className="ml-2 text-xs text-muted">{t.agents.map(label).join(', ')}</small>}</td>
<td className="px-3 py-2.5 text-right tabular-nums">{n(t.prepared)}{t.pending&&!compact?<small className="ml-1 text-xs text-muted">({n(t.pending)} to review)</small>:null}</td>
<td className={(compact?'px-3':'px-5')+' py-2.5 text-right font-medium tabular-nums'}>{h(t.hours)} h</td></tr>)}</tbody>
</table>
</section>}

export function ImpactSources({d,compact=false}:{d:Impact,compact?:boolean}){return <details className="group rounded-[10px] border border-line bg-white">
<summary className={'flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium '+(compact?'px-3 py-2.5':'px-5 py-3')}><span>See assumptions and sources<small className="ml-2 font-normal text-muted">minutes per action · queries</small></span><ChevronRight size={16} className="transition-transform group-open:rotate-90" aria-hidden/></summary>
<div className={'grid gap-3 border-t border-line text-sm '+(compact?'px-3 py-3':'px-5 py-4')}>
<p className="text-muted">Human time saved per prepared action (assumption, to be measured in a pilot):</p>
<ul className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">{Object.entries(business.minutes).map(([a,m])=><li key={a} className="flex justify-between gap-2"><span className="truncate text-muted">{label(a)}</span><b className="font-medium tabular-nums">{n(m)} min</b></li>)}</ul>
<p className="text-muted">Lead time measured on {n(d.lyon.n)} paper reports in Lyon and {n(d.paris.n)} linked invoices in Paris.</p>
{Object.entries(IMPACT_SQL).map(([k,q])=><pre key={k} className="soft overflow-x-auto p-3 text-xs whitespace-pre-wrap break-all">{q}</pre>)}
</div></details>}

export default function ImpactView({d,compact=false}:{d:Impact,compact?:boolean}){
return <div className={'grid '+(compact?'gap-3':'gap-5')}><ImpactKpis d={d} compact={compact}/><NoJobLost compact={compact}/><ImpactTeams d={d} compact={compact}/><ImpactSources d={d} compact={compact}/></div>}
