import Decision from '@/components/Decision'
import {actions} from '@/lib/queries/actions'
import {impact} from '@/lib/queries/impact'
import {ListChecks,ArrowUpRight,CircleCheck} from 'lucide-react'
import {business} from '../lib/config/business'
import {Props,scope,n,large,siteName} from '../lib/format'
import {indicators,plan,REFERENCE_DATE} from '../lib/queries/dashboard'
import PageHero from '../components/PageHero'
import {Kpi,KpiRow} from '../components/machines/ui'
import {Count} from '../components/Flow'
const today=new Date(REFERENCE_DATE+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(/^1 /,'1er ')

// Dashboard : l'essentiel seulement. Quatre chiffres (où l'argent se perd), l'avancement du plan, les décisions du jour.
// Le détail (pertes mois par mois, Paris contre Lyon, impact) vit dans Analyse.
export default async function Home({searchParams}:Props){
const p=await searchParams,s=scope(p)
const [all,r,imp,queue]=await Promise.all([indicators(),plan(s),impact(s),actions({site:s,status:'en_attente',priority:true,limit:3})])
const d=all[s||'groupe'],pct=Number(r.annual)/business.target*100,pending=Number(r.pending)
const q=(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')

return <>
<PageHero art="cockpit" eyebrow={<>{s?'Agence de '+siteName(s):'Paris et Lyon'} · au {today}</>} title="Dashboard">
<a className="btn primary" href={q('/agents?status=en_attente')}><ListChecks size={18} aria-hidden/>Valider {n(pending)} décision{pending>1?'s':''}</a>
</PageHero>

<KpiRow label="Où l’argent se perd">
<Kpi href={q('/cash?tab=facturation')} label="Jamais facturé" kind="mesure" tone="loss" value={<>{large(Math.round(Number(d.unbilled_estimated_eur)))} <small>HT</small></>} sub={<>{n(d.unbilled_count)} interventions</>}/>
<Kpi href={q('/cash?tab=relances')} label="Impayés échus" kind="prouve" tone="loss" value={<>{large(Math.round(Number(d.overdue_ttc)))} <small>TTC</small></>} sub={<>{n(d.overdue_count)} factures</>}/>
<Kpi href={q('/cash?tab=garanties')} label="Garanties perdues" kind="mesure" value={<>{large(Math.round(Number(d.missed_eur)))} <small>HT</small></>} sub={<>{n(d.missed)} pièces non réclamées</>}/>
<Kpi href={q('/clients?tag=renouveler')} label="Contrats perdus" kind="prouve" value={<>{large(Math.round(Number(d.expired_12m_eur)))} <small>HT/an</small></>} sub={<>{n(d.expired_12m)} en douze mois</>}/>
</KpiRow>

<section className="card stack gap-3!" aria-label="Plan de sauvegarde">
<div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-medium">Plan de sauvegarde · objectif +{large(business.target)}/an</span><b className="tabular-nums"><Count value={pct} digits={1} suffix=" %"/></b></div>
<div className="h-2 overflow-hidden rounded-full bg-[var(--sunken)]" role="progressbar" aria-label="Avancement du plan de sauvegarde" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i className="block h-full rounded-full bg-[var(--slate)]" style={{width:Math.min(100,pct)+'%'}}/></div>
<small className="text-muted">{large(Math.round(Number(r.annual)))}/an déjà sécurisés · {large(Math.round(imp.identified))} préparés par les agents · {n(imp.hours,0)} h rendues</small>
</section>

<section className="stack" aria-labelledby="queue-title">
<div className="section-head"><h2 id="queue-title"><ListChecks aria-hidden/>À valider</h2><a href={q('/agents?status=en_attente')} className="flex items-center gap-1 font-semibold">Tout voir<ArrowUpRight size={16} aria-hidden/></a></div>
<div className="queue">{queue.map(a=><Decision a={a} compact key={a.id}/>)}{!queue.length&&<div className="card flex items-center gap-3"><CircleCheck aria-hidden/>Tout est validé.</div>}</div>
</section>
</>}
