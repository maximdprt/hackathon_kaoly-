import Comparison from '@/components/Comparison'
import Decision from '@/components/Decision'
import {actions} from '@/lib/queries/actions'
import {ShieldCheck,Wallet,ClipboardCheck,ReceiptText,Mail,RefreshCw,ArrowUpRight,Target,TrendingUp} from 'lucide-react'
import {business} from '../lib/config/business'
import {Props,scope,n,euro,large,siteName} from '../lib/format'
import {indicators,plan,potential,REFERENCE_DATE} from '../lib/queries/dashboard'
import Proof from '../components/Proof'
import {Money,Count} from '../components/Flow'
import Evidence from '../components/Evidence'
const today=new Date(REFERENCE_DATE+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(/ 1 /,' 1er ')
export default async function Home({searchParams}:Props){
const s=scope(await searchParams),[all,r,queue]=await Promise.all([indicators(),plan(s),actions({site:s,status:'en_attente',priority:true,limit:3})]),d=all[s||'groupe'],pct=Number(r.annual)/business.target*100
const q=(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const tiles=[
{href:'/cash?tab=facturation',Icon:ReceiptText,title:'Interventions non facturées',count:d.unbilled_count,value:d.unbilled_estimated_eur,unit:'HT',tone:'loss',ev:'mesure' as const},
{href:'/cash?tab=relances',Icon:Mail,title:'Factures en retard',count:d.overdue_count,value:d.overdue_ttc,unit:'TTC',tone:'loss',ev:'prouve' as const},
{href:'/cash?tab=garanties',Icon:ShieldCheck,title:'Garanties à réclamer',count:d.still_open,value:d.warranty_eur,unit:'HT',tone:'',ev:'mesure' as const},
{href:'/clients?tag=renouveler',Icon:RefreshCw,title:'Contrats à renouveler sous 60 j',count:d.due_60d,value:d.due_60d_eur,unit:'HT/an',tone:'',ev:'prouve' as const},
]
return <>
<section className="card welcome">
<div><h1>Bonjour, Marion</h1><p className="date">{today[0].toUpperCase()+today.slice(1)} · {s?'Agence de '+siteName(s):'Groupe, Paris et Lyon'}</p>
<div className="summary"><span className="badge pending">{n(r.pending)} décisions en attente</span><span className="badge loss">{large(d.overdue_ttc)} d’impayés échus</span><span className="badge">{large(potential(d))} de potentiel par an</span></div></div>
<img src="/illustrations/2.5d/cockpit.webp" alt="" width={900} height={476} fetchPriority="high"/>
</section>

<div className="hero-kpis">
<section className="card metric">
<span className="label"><Target/>Plan de sauvegarde · objectif +{large(business.target)}/an <Evidence kind="simule" note="Projection annuelle des décisions validées ; le potentiel identifié, lui, est mesuré sur les données."/></span>
<div className="row items-end"><div><div className="kpi text-gain"><Money value={r.annual}/><small> /an</small></div><span className="sub">Résultat récurrent estimé, issu des décisions validées</span></div><span className="pct"><Count value={pct} digits={1} suffix=" %"/></span></div>
<div className="bar" role="progressbar" aria-label="Avancement du plan de sauvegarde" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.min(100,pct)+'%'}}/></div>
<div className="split-figs"><div><small>Trésorerie ponctuelle attendue</small><b>{euro(r.cash)}</b></div><div><small>Potentiel identifié</small><b>{euro(potential(d))} HT/an</b></div></div>
<div className="foot"><small>Échéance du 30 juin 2027 · potentiel sur douze mois : non-facturé, contrats échus et contrôles F-gas. Une facture validée compte une fois dans la projection annuelle.</small><Proof keys={['unbilled','due','gas']}/></div>
</section>
<section className="card metric">
<span className="label"><Wallet/>Argent à récupérer <Evidence kind="prouve" note="Chaque euro correspond à une facture échue non réglée."/></span>
<div className="kpi text-loss"><Money value={d.overdue_ttc} large/></div>
<span className="sub">Impayés échus TTC · {euro(d.overdue_ttc)} sur {n(d.overdue_count)} factures</span>
<a className="btn primary self-start mt-2" href={q('/cash?tab=relances')}>Ouvrir les relances <ArrowUpRight size={16}/></a>
<div className="foot"><small>Factures échues non réglées au 1er décembre 2026.</small><Proof keys={['overdue']}/></div>
</section>
</div>

<div className="four">{tiles.map(({href,Icon,title,count,value,unit,tone,ev})=><a key={title} href={q(href)} className="card tile">
<span className="top"><span className="flex items-center gap-2"><Icon/>{title} <Evidence kind={ev}/></span><ArrowUpRight className="go"/></span>
<strong className={tone==='loss'?'text-loss':''}><Money value={value}/> <small>{unit}</small></strong><small>{n(count)} {count==1?'dossier':'dossiers'}</small></a>)}</div>
<div className="-mt-4 flex justify-end"><Proof keys={['unbilled','overdue','warranty','due']}/></div>

<section className="stack">
<div className="section-head"><h2><ClipboardCheck/><span className="count">{n(r.pending)}</span> décisions attendent votre accord</h2><a href={q('/agents')} className="flex items-center gap-1 font-medium">Voir le journal des agents <ArrowUpRight size={16}/></a></div>
<div className="queue">{queue.map(a=><Decision a={a} compact key={a.id}/>)}{!queue.length&&<div className="card flex items-center gap-3"><TrendingUp/>Aucune décision en attente. <a href="/agents">Ouvrir le journal</a></div>}</div>
</section>
<Comparison all={all} site={s}/></>}
