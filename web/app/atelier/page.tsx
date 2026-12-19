import {Props,scope,n,euro,siteName} from '@/lib/format'
import {blocked,returns,kitPlan,firstPass,repeated,agentQueue,atelierQueries as Q,family,SEUIL_EUR} from '@/lib/queries/atelier'
import PageHero,{Empty} from '@/components/PageHero'
import Decision from '@/components/Decision'
import Evidence from '@/components/Evidence'
import {Src,pct,day} from './ui'
import {PackageX,PackageCheck,Truck,Warehouse,Repeat,Wrench,Boxes,ArrowUpRight,Target} from 'lucide-react'

export const metadata={title:'Pièces et retours · Sentinel'}

export default async function Atelier({searchParams}:Props){
const s=scope(await searchParams)
const [jobs,ret,kit,fp,machines,queue]=await Promise.all([blocked(s),returns(s),kitPlan(s),firstPass(s),repeated(s),agentQueue(s)])
const ready=jobs.filter(j=>j.magasin>0||j.camions.length>0)
const rest=jobs.filter(j=>!(j.magasin>0||j.camions.length>0))
const max=Math.max(1,...ret.list.map(r=>r.retours)),top=ret.list.slice(0,8)
const outShare=ret.total?ret.outside/ret.total:null
return <>
<PageHero art="atelier" eyebrow="Opérations" title="Pièces et retours" sub={<>Interventions bloquées, pièces qui font revenir les techniciens, pannes répétées · {siteName(s??'')} · données au 1er décembre 2026</>}/>

<section className="four" aria-label="Indicateurs pièces">
<div className="card metric"><span className="label"><PackageX/>En attente de pièce <Evidence kind="prouve"/></span><span className="kpi">{n(jobs.length)}</span><span className="sub">interventions planifiées bloquées</span></div>
<div className="card metric"><span className="label"><PackageCheck/>Débloquables tout de suite <Evidence kind="mesure" note="Pièce présente au magasin du site ou dans le camion d’un collègue au travail le jour prévu."/></span><span className="kpi">{n(ready.length)}<small> / {n(jobs.length)}</small></span><span className="sub">avec le magasin ou un camion du même site</span></div>
<div className="card metric"><span className="label"><Boxes/>Retours hors kit 2019 <Evidence kind="mesure" note="Pièces citées dans les visites « pièce à commander » des 12 derniers mois, comparées au kit cible des camions."/></span><span className="kpi">{pct(outShare)}</span><span className="sub">{n(ret.outside)} pièces manquantes sur {n(ret.total)}</span></div>
<div className="card metric"><span className="label"><Target/>Bonne pièce au 1er passage <Evidence kind="mesure" note="Dépannages des 12 derniers mois qui demandaient une pièce : part de ceux où elle a été posée dès la première visite."/></span><span className="kpi">{pct(fp.rate)}</span><span className="sub">{n(fp.posees)} posées sur {n(fp.base)} dépannages avec pièce</span></div>
</section>

<section className="card grid gap-4" aria-labelledby="h-bloques">
<div className="section-head"><h2 id="h-bloques" className="flex items-center gap-2"><PackageCheck size={20}/>À débloquer aujourd’hui</h2><Src sql={Q.blocked}/></div>
{!jobs.length?<Empty art="atelier" title="Aucune intervention en attente de pièce."/>:
<><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
<thead><tr className="border-b border-line text-left text-[13px] text-muted"><th className="py-2 pr-3 font-medium">Prévue le</th><th className="py-2 pr-3 font-medium">Client</th><th className="py-2 pr-3 font-medium">Pièce attendue</th><th className="py-2 pr-3 font-medium">Technicien</th><th className="py-2 font-medium">Où la trouver</th></tr></thead>
<tbody>{ready.map(j=><tr key={j.planned_id} className="border-b border-line last:border-0 align-top">
<td className="py-2.5 pr-3 whitespace-nowrap tabular-nums">{day(j.sched_day)}<div className="text-xs text-muted"><a href={'/source/scheduled_interventions/'+j.planned_id}>{j.planned_id}</a></div></td>
<td className="py-2.5 pr-3">{j.client_id?<a href={'/clients/'+j.client_id} className="font-medium">{j.client_name}</a>:j.client_name}<div className="text-xs text-muted">{siteName(j.site)}</div></td>
<td className="py-2.5 pr-3">{j.part_label||j.expected_part_ref}<div className="text-xs text-muted">{j.expected_part_ref}</div></td>
<td className="py-2.5 pr-3">{j.tech_name||'Non affecté'}</td>
<td className="py-2.5">{j.magasin>0||j.camions.length?<div className="flex flex-wrap gap-1.5">
{j.magasin>0&&<span className="badge gain"><Warehouse size={13}/>Magasin · {n(j.magasin)} en stock</span>}
{j.camions.slice(0,2).map(c=><span key={c.tech} className="badge"><Truck size={13}/>Camion de {c.tech} · {n(c.qte)}</span>)}
{j.camions.length>2&&<span className="badge">+{n(j.camions.length-2)} camions</span>}
</div>:<span className="text-muted">Commande fournisseur</span>}</td>
</tr>)}</tbody></table></div>
{rest.length>0&&<details className="text-sm"><summary className="cursor-pointer font-medium text-[var(--slate)]">{n(rest.length)} autres attendent la commande fournisseur</summary><div className="mt-3"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
<thead><tr className="border-b border-line text-left text-[13px] text-muted"><th className="py-2 pr-3 font-medium">Prévue le</th><th className="py-2 pr-3 font-medium">Client</th><th className="py-2 pr-3 font-medium">Pièce attendue</th><th className="py-2 pr-3 font-medium">Technicien</th><th className="py-2 font-medium">Où la trouver</th></tr></thead>
<tbody>{rest.map(j=><tr key={j.planned_id} className="border-b border-line last:border-0 align-top">
<td className="py-2.5 pr-3 whitespace-nowrap tabular-nums">{day(j.sched_day)}<div className="text-xs text-muted"><a href={'/source/scheduled_interventions/'+j.planned_id}>{j.planned_id}</a></div></td>
<td className="py-2.5 pr-3">{j.client_id?<a href={'/clients/'+j.client_id} className="font-medium">{j.client_name}</a>:j.client_name}<div className="text-xs text-muted">{siteName(j.site)}</div></td>
<td className="py-2.5 pr-3">{j.part_label||j.expected_part_ref}<div className="text-xs text-muted">{j.expected_part_ref}</div></td>
<td className="py-2.5 pr-3">{j.tech_name||'Non affecté'}</td>
<td className="py-2.5">{j.magasin>0||j.camions.length?<div className="flex flex-wrap gap-1.5">
{j.magasin>0&&<span className="badge gain"><Warehouse size={13}/>Magasin · {n(j.magasin)} en stock</span>}
{j.camions.slice(0,2).map(c=><span key={c.tech} className="badge"><Truck size={13}/>Camion de {c.tech} · {n(c.qte)}</span>)}
{j.camions.length>2&&<span className="badge">+{n(j.camions.length-2)} camions</span>}
</div>:<span className="text-muted">Commande fournisseur</span>}</td>
</tr>)}</tbody></table></div></div></details>}</>}
</section>

<div className="two">
<section className="card grid content-start gap-4" aria-labelledby="h-familles">
<div className="section-head"><h2 id="h-familles" className="flex items-center gap-2"><Boxes size={20}/>Pièces qui font revenir</h2><Src sql={Q.returns}/></div>
<p className="text-sm text-muted">Familles de pièces manquantes lors des visites « pièce à commander » sur 12 mois. En foncé : absentes du kit camion 2019.</p>
<ul className="grid gap-3">{top.map(r=><li key={r.family} className="grid gap-1">
<div className="flex justify-between gap-3 text-sm"><span className="font-medium">{family(r.family)}</span><span className="tabular-nums text-muted">{n(r.retours)} · {pct(r.retours?r.hors_kit/r.retours:null)} hors kit</span></div>
<div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--sunken)]" aria-hidden style={{width:(r.retours/max*100)+'%'}}>
<span className="h-full bg-[var(--ink)]" style={{width:(r.hors_kit/r.retours*100)+'%'}}/><span className="h-full bg-[var(--faint)]" style={{width:((r.retours-r.hors_kit)/r.retours*100)+'%'}}/></div>
</li>)}</ul>
</section>

<section className="card grid content-start gap-4" aria-labelledby="h-kit">
<div className="section-head"><h2 id="h-kit" className="flex items-center gap-2"><Truck size={20}/>Compléter les camions</h2><Src sql={Q.kit}/></div>
<div className="metric"><span className="label">Coût d’achat pour équiper {n(kit.vans)} camions <Evidence kind="simule" note="Une pièce par camion, références choisies pour éviter le plus de retours par euro, sur les retours des 12 derniers mois."/></span>
<span className="kpi">{euro(Math.round(kit.cost))}</span>
{kit.under&&<span className="badge gain w-fit">Sous le seuil de {n(SEUIL_EUR/1000)} k€ : décision de la direction seule</span>}
<span className="sub">{n(kit.picked.length)} références · {n(kit.avoided)} retours de l’année passée auraient pu être évités</span></div>
<ul className="grid gap-1.5 text-sm">{kit.picked.slice(0,8).map(p=><li key={p.site+p.part_ref} className="flex justify-between gap-3 border-b border-line pb-1.5 last:border-0">
<span className="min-w-0"><span className="block truncate">{p.label}</span><span className="text-xs text-muted">{p.part_ref} · {siteName(p.site)} · {n(p.retours)} retours</span></span>
<span className="shrink-0 tabular-nums">{euro(Math.round(p.cout))}</span></li>)}</ul>
{kit.picked.length>8&&<p className="text-xs text-muted">et {n(kit.picked.length-8)} autres références.</p>}
</section>
</div>

<section className="card grid gap-4" aria-labelledby="h-pannes">
<div className="section-head"><h2 id="h-pannes" className="flex items-center gap-2"><Repeat size={20}/>Pannes répétées <span className="count">{n(machines[0]?.total??0)}</span></h2><Src sql={Q.repeat}/></div>
<p className="text-sm text-muted">Machines dépannées au moins 3 fois en 6 mois. À traiter avant la prochaine visite : diagnostic de fond, remplacement ou contrat.</p>
{!machines.length?<p className="text-sm text-muted">Aucune machine en panne répétée.</p>:
<ul className="three">{machines.map(m=><li key={m.equipment_id}><a href={'/machines/'+m.equipment_id} className="card tile h-full">
<span className="top"><span className="flex items-center gap-1.5"><Wrench/>{m.equipment_type||'Machine'}</span><ArrowUpRight className="go"/></span>
<strong className="tabular-nums">{n(m.depannages)} dépannages</strong>
<small className="text-ink">{m.client_name||m.client_id}</small>
<small className="text-muted">{[m.brand,m.model].filter(Boolean).join(' ')} · {n(m.techniciens)} techniciens · {m.tier?'Contrat '+m.tier:'Hors contrat'}</small>
</a></li>)}</ul>}
</section>

<section className="grid gap-3" aria-labelledby="h-agents">
<div className="section-head"><h2 id="h-agents">Propositions des agents <span className="count">{n(queue.length)}</span></h2><a href={'/agents'+(s?'?site='+s:'')} className="text-sm">Tout le journal des agents</a></div>
{queue.length?queue.map(a=><Decision key={a.id} a={a} compact/>):<p className="card text-sm text-muted">Aucune proposition en attente des agents Pièces, Kit camion et Pannes répétées. Lancez une analyse depuis la page Agents IA.</p>}
</section>
</>}
