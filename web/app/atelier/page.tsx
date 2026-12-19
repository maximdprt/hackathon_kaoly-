import type {ReactNode} from 'react'
import {Props,scope,n,euro,siteName} from '@/lib/format'
import {blocked,returns,kitPlan,firstPass,repeated,agentQueue,atelierQueries as Q,family,SEUIL_EUR,REF} from '@/lib/queries/atelier'
import PageHero,{Empty} from '@/components/PageHero'
import Decision from '@/components/Decision'
import Evidence from '@/components/Evidence'
import {Filters,More,Detail,pick,shown,matches,link,type Group} from '@/components/cash/Filters'
import {Src,pct,day} from './ui'
import {PackageX,PackageCheck,Truck,Warehouse,Repeat,Wrench,Boxes,Target,ArrowUpRight} from 'lucide-react'

export const metadata={title:'Parts and return visits · Brévane Sentinel'}
const VUES={debloquer:{label:'To unblock',icon:PackageCheck},kit:{label:'Van kit',icon:Truck},pannes:{label:'Repeat breakdowns',icon:Repeat}}
type Vue=keyof typeof VUES
const GJ:Group[]=[
{key:'source',label:'Part',options:[[null,'All'],['magasin','In the store'],['camion','In a van'],['commande','To order']]},
{key:'periode',label:'Scheduled',options:[[null,'All'],['7','≤ 7 d'],['30','8–30 d'],['plus','> 30 d']]},
{key:'tri',label:'Sort',options:[[null,'Unblockable'],['date','Date']]},
]
const GK:Group[]=[{key:'tri',label:'Sort',options:[[null,'Returns avoided / €'],['retours','Returns'],['cout','Cost']]}]
const GP:Group[]=[
{key:'contrat',label:'Contract',options:[[null,'All'],['oui','Under contract'],['non','No contract']]},
{key:'tri',label:'Sort',options:[[null,'Repairs'],['recent','Most recent']]},
]
const th='py-2.5 pr-3 font-medium'

export default async function Atelier({searchParams}:Props){
const p=await searchParams,s=scope(p),vue:Vue=Object.hasOwn(VUES,p.vue)?p.vue as Vue:'debloquer',base='/atelier',limit=shown(p)
const [jobs,ret,kit,fp,machines,queue]=await Promise.all([blocked(s),returns(s),kitPlan(s),firstPass(s),repeated(s),agentQueue(s)])
const isReady=(j:typeof jobs[number])=>j.magasin>0||j.camions.length>0
const ready=jobs.filter(isReady)
const outShare=ret.total?ret.outside/ret.total:null,max=Math.max(1,...ret.list.map(r=>r.retours))
const tab=(k:Vue)=>link(base,Object.fromEntries(Object.entries(p).filter(([x])=>x==='site')),{vue:k==='debloquer'?null:k})

let list:ReactNode=null
if(vue==='debloquer'){
const [src,per,tri]=GJ.map(g=>pick(p,g))
const off=(d:string)=>Math.round((Date.parse(d)-Date.parse(REF))/864e5)
let rows=jobs.filter(j=>{const o=off(j.sched_day)
return (!src||(src==='magasin'?j.magasin>0:src==='camion'?j.camions.length>0:!isReady(j)))&&(!per||(per==='7'?o<=7:per==='30'?o>7&&o<=30:o>30))&&matches(p.q,j.client_name,j.part_label,j.expected_part_ref,j.tech_name)})
if(!tri)rows=[...rows.filter(isReady),...rows.filter(j=>!isReady(j))]
const page=rows.slice(0,limit)
list=<>
<Filters base={base} p={p} groups={GJ} search="Client, part, technician"/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted"><b className="text-[var(--ink)] tabular-nums">{n(rows.length)}</b> blocked jobs · <b className="text-[var(--ink)] tabular-nums">{n(rows.filter(isReady).length)}</b> unblockable right now</p><Src sql={Q.blocked}/></div>
{!page.length?<Empty art="atelier" title="No jobs waiting for a part with these filters."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className={th+' pl-4'}>Scheduled</th><th className={th}>Client</th><th className={th}>Expected part</th><th className={th}>Technician</th><th className={th}>Where to find it</th></tr></thead>
<tbody>{page.map(j=><tr key={j.planned_id} className="border-b border-line last:border-0 align-top hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4 whitespace-nowrap tabular-nums">{day(j.sched_day)}<div className="text-xs text-muted"><a href={'/source/scheduled_interventions/'+j.planned_id}>{j.planned_id}</a></div></td>
<td className="py-2.5 pr-3">{j.client_id?<a href={'/clients/'+j.client_id} className="font-medium">{j.client_name}</a>:j.client_name}<div className="text-xs text-muted">{siteName(j.site)}</div></td>
<td className="py-2.5 pr-3">{j.part_label||j.expected_part_ref}<div className="text-xs text-muted">{j.expected_part_ref}</div></td>
<td className="py-2.5 pr-3">{j.tech_name||'Unassigned'}</td>
<td className="py-2.5 pr-3">{isReady(j)?<div className="flex flex-wrap gap-1.5">
{j.magasin>0&&<span className="badge gain"><Warehouse size={13}/>Store · {n(j.magasin)} in stock</span>}
{j.camions.slice(0,2).map(c=><span key={c.tech} className="badge"><Truck size={13}/>{c.tech}’s van · {n(c.qte)}</span>)}
{j.camions.length>2&&<span className="badge">+{n(j.camions.length-2)} vans</span>}
</div>:<span className="text-muted">Supplier order</span>}</td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/></>
}else if(vue==='kit'){
const [tri]=GK.map(g=>pick(p,g))
let rows=kit.picked.filter(r=>matches(p.q,r.label,r.part_ref,family(r.family)))
if(tri)rows=[...rows].sort((x,y)=>tri==='retours'?y.retours-x.retours:y.cout-x.cout)
const page=rows.slice(0,limit)
list=<>
<div className="card flex flex-wrap items-center justify-between gap-4 !py-4">
<div className="metric"><span className="label">Equip {n(kit.vans)} vans <Evidence kind="simule" note="One part per van, references chosen to avoid the most return visits per euro, based on the last 12 months of return visits."/></span>
<span className="kpi">{euro(Math.round(kit.cost))}</span><span className="sub">{n(kit.picked.length)} references · {n(kit.avoided)} return visits avoided per year</span></div>
{kit.under&&<span className="badge gain">Under the {n(SEUIL_EUR/1000)} k€ threshold: management decision only</span>}
</div>
<Filters base={base} p={p} groups={GK} search="Part, reference, family"/>
<div className="flex justify-end px-1"><Src sql={Q.kit}/></div>
{!page.length?<Empty art="atelier" title="No references for these filters."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[600px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className={th+' pl-4'}>Part</th><th className={th}>Family</th><th className={th}>Site</th><th className={th+' text-right'}>Returns</th><th className="py-2.5 pr-4 text-right font-medium">Cost</th></tr></thead>
<tbody>{page.map(r=><tr key={r.site+r.part_ref} className="border-b border-line last:border-0 hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4">{r.label}<div className="text-xs text-muted">{r.part_ref} · {n(r.camions)} vans</div></td>
<td className="py-2.5 pr-3">{family(r.family)}</td><td className="py-2.5 pr-3">{siteName(r.site)}</td>
<td className="py-2.5 pr-3 text-right tabular-nums">{n(r.retours)}</td><td className="py-2.5 pr-4 text-right font-medium tabular-nums">{euro(Math.round(r.cout))}</td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/>
<Detail summary="See the parts that cause return visits">
<div className="flex flex-wrap items-start justify-between gap-3"><p className="text-sm text-muted">Families missing on “part to order” visits over 12 months. Dark: not in the 2019 van kit.</p><Src sql={Q.returns}/></div>
<ul className="grid gap-3">{ret.list.map(r=><li key={r.family} className="grid gap-1">
<div className="flex justify-between gap-3 text-sm"><span className="font-medium">{family(r.family)}</span><span className="tabular-nums text-muted">{n(r.retours)} · {pct(r.retours?r.hors_kit/r.retours:null)} outside kit</span></div>
<div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--sunken)]" aria-hidden style={{width:(r.retours/max*100)+'%'}}>
<span className="h-full bg-[var(--ink)]" style={{width:(r.hors_kit/r.retours*100)+'%'}}/><span className="h-full bg-[var(--faint)]" style={{width:((r.retours-r.hors_kit)/r.retours*100)+'%'}}/></div>
</li>)}</ul>
</Detail></>
}else{
const [ct,tri]=GP.map(g=>pick(p,g))
let rows=machines.filter(m=>(!ct||(ct==='oui'?!!m.tier:!m.tier))&&matches(p.q,m.client_name,m.brand,m.model,m.equipment_type))
if(tri)rows=[...rows].sort((x,y)=>String(y.derniere).localeCompare(String(x.derniere)))
const page=rows.slice(0,limit)
list=<>
<Filters base={base} p={p} groups={GP} search="Client, brand, machine"/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted" title="Machines repaired at least 3 times in 6 months: root-cause diagnosis, replacement or contract."><b className="text-[var(--ink)] tabular-nums">{n(machines[0]?.total??0)}</b> machines repaired 3 or more times in 6 months · the {n(machines.length)} most affected here</p><Src sql={Q.repeat}/></div>
{!page.length?<Empty art="atelier" title="No repeat-breakdown machines for these filters."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className={th+' pl-4'}>Machine</th><th className={th}>Client</th><th className={th+' text-right'}>Repairs</th><th className={th}>Contract</th><th className="py-2.5 pr-4"/></tr></thead>
<tbody>{page.map(m=><tr key={m.equipment_id} className="border-b border-line last:border-0 hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4"><span className="flex items-center gap-1.5 font-medium"><Wrench size={14} aria-hidden className="text-muted"/>{m.equipment_type||'Machine'}</span><div className="text-xs text-muted">{[m.brand,m.model].filter(Boolean).join(' ')}</div></td>
<td className="py-2.5 pr-3">{m.client_name||m.client_id}<div className="text-xs text-muted">{siteName(m.site)} · {n(m.techniciens)} technicians</div></td>
<td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{n(m.depannages)}</td>
<td className="py-2.5 pr-3">{m.tier?<span className="badge">{m.tier} contract</span>:<span className="badge pending">No contract</span>}</td>
<td className="py-2.5 pr-4 text-right"><a href={'/machines/'+m.equipment_id} className="inline-flex items-center gap-1 text-[13px] font-medium">Details<ArrowUpRight size={14} aria-hidden/></a></td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/></>
}

return <>
<PageHero art="atelier" eyebrow="Operations" title="Parts and return visits" sub={<>Blocked jobs, van kit and repeat breakdowns · {siteName(s??'')} · as of 1 December 2026</>}/>

<section className="four" aria-label="Parts indicators">
<div className="card metric"><span className="label"><PackageX/>Waiting for a part <Evidence kind="prouve"/></span><span className="kpi">{n(jobs.length)}</span><span className="sub">scheduled jobs blocked</span></div>
<div className="card metric"><span className="label"><PackageCheck/>Unblockable <Evidence kind="mesure" note="Part available in the site store or in the van of a colleague working on the scheduled day."/></span><span className="kpi">{n(ready.length)}<small> / {n(jobs.length)}</small></span><span className="sub">store or van at the same site</span></div>
<div className="card metric"><span className="label"><Boxes/>Returns outside kit <Evidence kind="mesure" note="Parts mentioned in “part to order” visits over the last 12 months, compared with the 2019 target van kit."/></span><span className="kpi">{pct(outShare)}</span><span className="sub">{n(ret.outside)} missing parts out of {n(ret.total)}</span></div>
<div className="card metric"><span className="label"><Target/>Right part, first visit <Evidence kind="mesure" note="Repairs over the last 12 months that needed a part: share where it was fitted on the first visit."/></span><span className="kpi">{pct(fp.rate)}</span><span className="sub">{n(fp.posees)} of {n(fp.base)} repairs needing a part</span></div>
</section>

<section id="liste" className="grid gap-3" aria-label={VUES[vue].label}>
<div role="navigation" aria-label="Parts screen views" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]">
{(Object.keys(VUES) as Vue[]).map(k=>{const t=VUES[k],on=k===vue,c=k==='debloquer'?jobs.length:k==='kit'?kit.picked.length:Number(machines[0]?.total??0)
return <a key={k} href={tab(k)} aria-current={on?'page':undefined}
className={'-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap hover:no-underline! '+(on?'border-accent text-accent':'border-transparent text-[var(--muted)]! hover:text-[var(--ink)]!')}>
<t.icon size={16} aria-hidden/>{t.label}<span className="rounded-full bg-[var(--sunken)] px-1.5 text-xs tabular-nums">{n(c)}</span></a>})}
</div>
{list}
<Detail summary={<>See the agents’ proposals <span className="rounded-full bg-[var(--pending-soft)] px-2 text-[13px] text-[var(--pending)] tabular-nums">{n(queue.length)}</span></>}>
{queue.length?queue.map(a=><Decision key={a.id} a={a} compact/>):<p className="text-sm text-muted">No pending proposals from the Parts, Van kit and Repeat breakdowns agents. Run an analysis from the AI Agents page.</p>}
<a href={'/agents'+(s?'?site='+s:'')} className="text-sm">Full agent log</a>
</Detail>
</section>
</>}
