import type {ReactNode} from 'react'
import {Props,scope,n,euro,siteName} from '@/lib/format'
import {blocked,returns,kitPlan,firstPass,repeated,agentQueue,atelierQueries as Q,family,SEUIL_EUR,REF} from '@/lib/queries/atelier'
import PageHero,{Empty} from '@/components/PageHero'
import Decision from '@/components/Decision'
import Evidence from '@/components/Evidence'
import {Filters,More,Detail,pick,shown,matches,link,type Group} from '@/components/cash/Filters'
import {Src,pct,day} from './ui'
import {PackageX,PackageCheck,Truck,Warehouse,Repeat,Wrench,Boxes,Target,ArrowUpRight} from 'lucide-react'

export const metadata={title:'Pièces et retours · Brévane Sentinel'}
const VUES={debloquer:{label:'À débloquer',icon:PackageCheck},kit:{label:'Kit camion',icon:Truck},pannes:{label:'Pannes répétées',icon:Repeat}}
type Vue=keyof typeof VUES
const GJ:Group[]=[
{key:'source',label:'Pièce',options:[[null,'Toutes'],['magasin','Au magasin'],['camion','Dans un camion'],['commande','À commander']]},
{key:'periode',label:'Prévue',options:[[null,'Toutes'],['7','≤ 7 j'],['30','8–30 j'],['plus','> 30 j']]},
{key:'tri',label:'Tri',options:[[null,'Débloquables'],['date','Date']]},
]
const GK:Group[]=[{key:'tri',label:'Tri',options:[[null,'Retours évités / €'],['retours','Retours'],['cout','Coût']]}]
const GP:Group[]=[
{key:'contrat',label:'Contrat',options:[[null,'Tous'],['oui','Sous contrat'],['non','Hors contrat']]},
{key:'tri',label:'Tri',options:[[null,'Dépannages'],['recent','Plus récent']]},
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
<Filters base={base} p={p} groups={GJ} search="Client, pièce, technicien"/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted"><b className="text-[var(--ink)] tabular-nums">{n(rows.length)}</b> interventions bloquées · <b className="text-[var(--ink)] tabular-nums">{n(rows.filter(isReady).length)}</b> débloquables tout de suite</p><Src sql={Q.blocked}/></div>
{!page.length?<Empty art="atelier" title="Aucune intervention en attente de pièce pour ces filtres."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className={th+' pl-4'}>Prévue le</th><th className={th}>Client</th><th className={th}>Pièce attendue</th><th className={th}>Technicien</th><th className={th}>Où la trouver</th></tr></thead>
<tbody>{page.map(j=><tr key={j.planned_id} className="border-b border-line last:border-0 align-top hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4 whitespace-nowrap tabular-nums">{day(j.sched_day)}<div className="text-xs text-muted"><a href={'/source/scheduled_interventions/'+j.planned_id}>{j.planned_id}</a></div></td>
<td className="py-2.5 pr-3">{j.client_id?<a href={'/clients/'+j.client_id} className="font-medium">{j.client_name}</a>:j.client_name}<div className="text-xs text-muted">{siteName(j.site)}</div></td>
<td className="py-2.5 pr-3">{j.part_label||j.expected_part_ref}<div className="text-xs text-muted">{j.expected_part_ref}</div></td>
<td className="py-2.5 pr-3">{j.tech_name||'Non affecté'}</td>
<td className="py-2.5 pr-3">{isReady(j)?<div className="flex flex-wrap gap-1.5">
{j.magasin>0&&<span className="badge gain"><Warehouse size={13}/>Magasin · {n(j.magasin)} en stock</span>}
{j.camions.slice(0,2).map(c=><span key={c.tech} className="badge"><Truck size={13}/>Camion de {c.tech} · {n(c.qte)}</span>)}
{j.camions.length>2&&<span className="badge">+{n(j.camions.length-2)} camions</span>}
</div>:<span className="text-muted">Commande fournisseur</span>}</td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/></>
}else if(vue==='kit'){
const [tri]=GK.map(g=>pick(p,g))
let rows=kit.picked.filter(r=>matches(p.q,r.label,r.part_ref,family(r.family)))
if(tri)rows=[...rows].sort((x,y)=>tri==='retours'?y.retours-x.retours:y.cout-x.cout)
const page=rows.slice(0,limit)
list=<>
<div className="card flex flex-wrap items-center justify-between gap-4 !py-4">
<div className="metric"><span className="label">Équiper {n(kit.vans)} camions <Evidence kind="simule" note="Une pièce par camion, références choisies pour éviter le plus de retours par euro, sur les retours des 12 derniers mois."/></span>
<span className="kpi">{euro(Math.round(kit.cost))}</span><span className="sub">{n(kit.picked.length)} références · {n(kit.avoided)} retours évités sur un an</span></div>
{kit.under&&<span className="badge gain">Sous le seuil de {n(SEUIL_EUR/1000)} k€ : décision de la direction seule</span>}
</div>
<Filters base={base} p={p} groups={GK} search="Pièce, référence, famille"/>
<div className="flex justify-end px-1"><Src sql={Q.kit}/></div>
{!page.length?<Empty art="atelier" title="Aucune référence pour ces filtres."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[600px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className={th+' pl-4'}>Pièce</th><th className={th}>Famille</th><th className={th}>Site</th><th className={th+' text-right'}>Retours</th><th className="py-2.5 pr-4 text-right font-medium">Coût</th></tr></thead>
<tbody>{page.map(r=><tr key={r.site+r.part_ref} className="border-b border-line last:border-0 hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4">{r.label}<div className="text-xs text-muted">{r.part_ref} · {n(r.camions)} camions</div></td>
<td className="py-2.5 pr-3">{family(r.family)}</td><td className="py-2.5 pr-3">{siteName(r.site)}</td>
<td className="py-2.5 pr-3 text-right tabular-nums">{n(r.retours)}</td><td className="py-2.5 pr-4 text-right font-medium tabular-nums">{euro(Math.round(r.cout))}</td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/>
<Detail summary="Voir les pièces qui font revenir">
<div className="flex flex-wrap items-start justify-between gap-3"><p className="text-sm text-muted">Familles manquantes lors des visites « pièce à commander » sur 12 mois. En foncé : hors kit camion 2019.</p><Src sql={Q.returns}/></div>
<ul className="grid gap-3">{ret.list.map(r=><li key={r.family} className="grid gap-1">
<div className="flex justify-between gap-3 text-sm"><span className="font-medium">{family(r.family)}</span><span className="tabular-nums text-muted">{n(r.retours)} · {pct(r.retours?r.hors_kit/r.retours:null)} hors kit</span></div>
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
<Filters base={base} p={p} groups={GP} search="Client, marque, machine"/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted" title="Machines dépannées au moins 3 fois en 6 mois : diagnostic de fond, remplacement ou contrat."><b className="text-[var(--ink)] tabular-nums">{n(machines[0]?.total??0)}</b> machines dépannées 3 fois ou plus en 6 mois · les {n(machines.length)} plus touchées ici</p><Src sql={Q.repeat}/></div>
{!page.length?<Empty art="atelier" title="Aucune machine en panne répétée pour ces filtres."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className={th+' pl-4'}>Machine</th><th className={th}>Client</th><th className={th+' text-right'}>Dépannages</th><th className={th}>Contrat</th><th className="py-2.5 pr-4"/></tr></thead>
<tbody>{page.map(m=><tr key={m.equipment_id} className="border-b border-line last:border-0 hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4"><span className="flex items-center gap-1.5 font-medium"><Wrench size={14} aria-hidden className="text-muted"/>{m.equipment_type||'Machine'}</span><div className="text-xs text-muted">{[m.brand,m.model].filter(Boolean).join(' ')}</div></td>
<td className="py-2.5 pr-3">{m.client_name||m.client_id}<div className="text-xs text-muted">{siteName(m.site)} · {n(m.techniciens)} techniciens</div></td>
<td className="py-2.5 pr-3 text-right font-semibold tabular-nums">{n(m.depannages)}</td>
<td className="py-2.5 pr-3">{m.tier?<span className="badge">Contrat {m.tier}</span>:<span className="badge pending">Hors contrat</span>}</td>
<td className="py-2.5 pr-4 text-right"><a href={'/machines/'+m.equipment_id} className="inline-flex items-center gap-1 text-[13px] font-medium">Fiche<ArrowUpRight size={14} aria-hidden/></a></td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/></>
}

return <>
<PageHero art="atelier" eyebrow="Opérations" title="Pièces et retours" sub={<>Interventions bloquées, kit camion et pannes répétées · {siteName(s??'')} · au 1er décembre 2026</>}/>

<section className="four" aria-label="Indicateurs pièces">
<div className="card metric"><span className="label"><PackageX/>En attente de pièce <Evidence kind="prouve"/></span><span className="kpi">{n(jobs.length)}</span><span className="sub">interventions planifiées bloquées</span></div>
<div className="card metric"><span className="label"><PackageCheck/>Débloquables <Evidence kind="mesure" note="Pièce présente au magasin du site ou dans le camion d’un collègue au travail le jour prévu."/></span><span className="kpi">{n(ready.length)}<small> / {n(jobs.length)}</small></span><span className="sub">magasin ou camion du même site</span></div>
<div className="card metric"><span className="label"><Boxes/>Retours hors kit <Evidence kind="mesure" note="Pièces citées dans les visites « pièce à commander » des 12 derniers mois, comparées au kit cible des camions 2019."/></span><span className="kpi">{pct(outShare)}</span><span className="sub">{n(ret.outside)} pièces manquantes sur {n(ret.total)}</span></div>
<div className="card metric"><span className="label"><Target/>Bonne pièce 1er passage <Evidence kind="mesure" note="Dépannages des 12 derniers mois qui demandaient une pièce : part de ceux où elle a été posée dès la première visite."/></span><span className="kpi">{pct(fp.rate)}</span><span className="sub">{n(fp.posees)} sur {n(fp.base)} dépannages avec pièce</span></div>
</section>

<section id="liste" className="grid gap-3" aria-label={VUES[vue].label}>
<div role="navigation" aria-label="Vues de l’écran Pièces" className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]">
{(Object.keys(VUES) as Vue[]).map(k=>{const t=VUES[k],on=k===vue,c=k==='debloquer'?jobs.length:k==='kit'?kit.picked.length:Number(machines[0]?.total??0)
return <a key={k} href={tab(k)} aria-current={on?'page':undefined}
className={'-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap hover:no-underline! '+(on?'border-accent text-accent':'border-transparent text-[var(--muted)]! hover:text-[var(--ink)]!')}>
<t.icon size={16} aria-hidden/>{t.label}<span className="rounded-full bg-[var(--sunken)] px-1.5 text-xs tabular-nums">{n(c)}</span></a>})}
</div>
{list}
<Detail summary={<>Voir les propositions des agents <span className="rounded-full bg-[var(--pending-soft)] px-2 text-[13px] text-[var(--pending)] tabular-nums">{n(queue.length)}</span></>}>
{queue.length?queue.map(a=><Decision key={a.id} a={a} compact/>):<p className="text-sm text-muted">Aucune proposition en attente des agents Pièces, Kit camion et Pannes répétées. Lancez une analyse depuis la page Agents IA.</p>}
<a href={'/agents'+(s?'?site='+s:'')} className="text-sm">Tout le journal des agents</a>
</Detail>
</section>
</>}
