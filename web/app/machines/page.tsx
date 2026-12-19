import type {Metadata} from 'next'
import {Props,scope,n,euro,date,siteName} from '@/lib/format'
import {readMachines} from '@/lib/queries/machines'
import Pager,{pageNumber} from '@/components/Pager'
import Sql from '@/components/machines/Sql'
import Decision from '@/components/Decision'
import {Empty} from '@/components/PageHero'
import {Kpi,More} from '@/components/machines/ui'
import {fleet,FLEET_BRAND_SQL} from '@/components/machines/fleet'
import {byClient,pending,BY_CLIENT_SQL,PENDING_SQL} from '@/components/machines/byClient'
import Prepare from '@/components/machines/Prepare'
import {ArrowUpRight} from 'lucide-react'

export const metadata:Metadata={title:'F-gas · Sentinel'}

export default async function Machines({searchParams}:Props){
const p=await searchParams,s=scope(p),key=s||'groupe'
const all=p.vue==='tous',more=p.plus==='1',limit=more?200:10
const fleetOpen=p.parc==='1'||pageNumber(p)>1,page=fleetOpen?pageNumber(p):1
const [summary,potential,clients,actions,machines]=await Promise.all([
  readMachines('fgasSummary'),readMachines('fgasPotential'),byClient(s,!all,limit),pending(s),
  fleet(s,null,fleetOpen?50:10,(page-1)*50,null,null,null)])
const sum=summary.find(r=>r.scope===key),pot=potential.find(r=>r.scope===key)
const total=clients[0]?.total_count??0,machineTotal=machines[0]?.total_count??0
const link=(over:Record<string,string>)=>{const u=new URLSearchParams({...(s?{site:s}:{}),...(all?{vue:'tous'}:{}),...over});for(const [k,v] of [...u])if(!v)u.delete(k);const q=u.toString();return '/machines'+(q?'?'+q:'')}

return <>
<header className="flex flex-col gap-1">
<h1>F-gas</h1>
<p className="max-w-[72ch] text-[15px] text-muted">Toute machine dont la charge × PRG ÷ 1000 atteint 5 t CO2eq doit passer un contrôle d’étanchéité tous les 12 mois (tous les 6 mois à partir de 50 t). Voici les clients hors contrat en retard : un contrôle à leur proposer. {siteName(key)}.</p>
</header>

<section aria-label="Synthèse F-gas" className="grid gap-3 sm:grid-cols-3">
<Kpi href={link({vue:''})} label="Machines en retard" kind="mesure" tone="loss" value={n(sum?.a_rule_6_12_parc_only)} sub="hors contrat, contrôle dépassé" source={<Sql keys={['fgasSummary']}/>}/>
<Kpi href={link({vue:''})} label="Clients concernés" kind="mesure" value={n(pot?.clients)} sub="à appeler" source={<Sql keys={['fgasPotential']}/>}/>
<Kpi href={link({vue:''})} label="Chiffre d’affaires à proposer" kind="simule" tone="gain" value={<>{euro(pot?.annual_eur)}<small className="ml-1 text-[13px]! font-medium">HT/an</small></>} sub="contrôles annuels" source={<Sql keys={['fgasPotential']}/>}/>
</section>

<section className="card !p-0" aria-label="Clients à contacter">
<div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
<h2 className="text-base! font-semibold">Clients à contacter</h2>
<nav aria-label="Vue" className="ml-auto inline-flex rounded-lg border border-line p-0.5 text-[13px]">
{([['','En retard'],['tous','Tous']] as const).map(([v,l])=>{const on=(v==='tous')===all
return <a key={l} href={link({vue:v,plus:''})} aria-current={on?'true':undefined} className={'rounded-md px-3 py-1 font-medium hover:no-underline! '+(on?'bg-[var(--ink)] text-white!':'text-[var(--muted)]!')}>{l}</a>})}
</nav>
</div>
<div className="overflow-x-auto">
<table className="w-full min-w-[560px] text-sm border-collapse">
<thead className="bg-[var(--subtle)] text-left text-xs text-muted"><tr>
{['Client','Ville',all?'Machines':'En retard','Plus grosse charge','Montant annuel',''].map((h,i)=><th key={i} scope="col" className={'px-4 py-2.5 font-medium whitespace-nowrap '+(i>=2&&i<=4?'text-right':'')}>{h}</th>)}
</tr></thead>
<tbody>{clients.map(r=><tr key={r.client_id} className="border-t border-[var(--line-soft)] hover:bg-[var(--subtle)]">
<td className="px-4 py-2.5 font-medium">{r.client_name||r.client_id}</td>
<td className="px-4 py-2.5 text-muted">{r.city||siteName(r.site)}</td>
<td className="px-4 py-2.5 text-right tabular-nums">{n(all?r.machines:r.overdue)}{all&&r.overdue>0&&<span className="ml-1 text-xs text-[var(--loss)]">· {n(r.overdue)} en retard</span>}</td>
<td className="px-4 py-2.5 text-right tabular-nums whitespace-nowrap">{n(r.max_t,1)} t CO2eq</td>
<td className="px-4 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap">{euro(r.annual_eur)} <span className="text-xs font-normal text-muted">HT</span></td>
<td className="px-4 py-2.5 text-right">{r.client_id&&<a href={'/clients/'+encodeURIComponent(r.client_id)} className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium">Fiche<ArrowUpRight size={14} aria-hidden/></a>}</td>
</tr>)}</tbody>
</table>
</div>
{!clients.length&&<Empty art="machines" title="Aucun client hors contrat en retard de contrôle."/>}
{!more&&<More href={link({plus:'1'})} shown={clients.length} total={total}/>}
<div className="border-t border-line px-4 py-3 text-[13px]"><Sql raw={[BY_CLIENT_SQL]} label="Requête de la liste ↗"/></div>
</section>

<section aria-label="Propositions F-gas" className="flex flex-col gap-3">
<div className="flex flex-wrap items-center justify-between gap-3">
<div><h2 className="text-base! font-semibold">Propositions prêtes à valider</h2><p className="text-[13px] text-muted">Préparées par l’agent F-gas. Rien ne part sans votre validation.</p></div>
<Prepare site={s}/>
</div>
{actions.length?actions.map(a=><Decision key={a.id} a={a} compact/>):<p className="rounded-xl border border-line bg-surface p-4 text-sm text-muted">Aucune proposition en attente. Cliquez sur « Préparer les propositions ».</p>}
{actions.length>=4&&<a href={'/agents?agent=fgas&status=en_attente'+(s?'&site='+s:'')} className="text-sm font-medium">Voir toutes les propositions F-gas</a>}
<div className="text-[13px]"><Sql raw={[PENDING_SQL]}/></div>
</section>

<details className="card !p-0" open={fleetOpen}>
<summary className="cursor-pointer px-4 py-3 text-sm font-medium">Voir toutes les machines soumises <span className="font-normal text-muted">· {n(machineTotal)} · par t CO2eq décroissantes</span></summary>
<div className="overflow-x-auto border-t border-line">
<table className="w-full min-w-[600px] text-sm border-collapse">
<thead className="bg-[var(--subtle)] text-left text-xs text-muted"><tr>{['Machine','Client','t CO2eq','Prochain contrôle','Contrat'].map((h,i)=><th key={h} scope="col" className={'px-4 py-2.5 font-medium whitespace-nowrap '+(i===2?'text-right':'')}>{h}</th>)}</tr></thead>
<tbody>{machines.map(r=><tr key={r.equipment_id} className="border-t border-[var(--line-soft)] hover:bg-[var(--subtle)]">
<td className="px-4 py-2.5"><a href={'/machines/'+encodeURIComponent(r.equipment_id)} className="font-medium">{r.equipment_type||'Machine'}</a><div className="text-xs text-muted">{r.equipment_id} · {r.refrigerant}</div></td>
<td className="px-4 py-2.5 max-w-[220px]">{r.client_name||r.client_id||'Non renseigné'}</td>
<td className="px-4 py-2.5 text-right tabular-nums">{n(r.t_co2eq,1)} t</td>
<td className="px-4 py-2.5 whitespace-nowrap">{r.overdue?<span className="badge loss font-medium">En retard</span>:date(r.next_check_due)}</td>
<td className="px-4 py-2.5 whitespace-nowrap">{r.under_contract?<span className="badge gain">Sous contrat</span>:<span className="text-muted">Hors contrat</span>}</td>
</tr>)}</tbody>
</table>
</div>
{!fleetOpen&&<More href={link({parc:'1'})} shown={machines.length} total={machineTotal}/>}
{fleetOpen&&machineTotal>50&&<div className="border-t border-line p-3"><Pager p={{...(s?{site:s}:{}),...(all?{vue:'tous'}:{}),parc:'1',page:String(page)}} total={machineTotal}/></div>}
<div className="border-t border-line px-4 py-3 text-[13px]"><Sql raw={[FLEET_BRAND_SQL]} label="Requête ↗"/></div>
</details>
</>}
