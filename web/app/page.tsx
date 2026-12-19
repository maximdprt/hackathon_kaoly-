import Comparison,{type View} from '@/components/Comparison'
import Decision from '@/components/Decision'
import {actions} from '@/lib/queries/actions'
import {ShieldCheck,Wallet,ClipboardCheck,ReceiptText,Mail,RefreshCw,ArrowUpRight,Target,TrendingUp,ChartPie,ChevronDown,ChevronUp} from 'lucide-react'
import {business} from '../lib/config/business'
import {Props,scope,n,euro,large,siteName} from '../lib/format'
import {indicators,plan,potential,REFERENCE_DATE} from '../lib/queries/dashboard'
import Proof from '../components/Proof'
import {Money,Count} from '../components/Flow'
import Evidence from '../components/Evidence'
const today=new Date(REFERENCE_DATE+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(/ 1 /,' 1er ')
// Onglets de l'analyse repliée (?vue=) : rien n'est rendu tant qu'aucun onglet n'est ouvert.
const VIEWS={dossiers:'Dossiers à traiter',agences:'Paris et Lyon',graphiques:'Graphiques',declarations:'Déclarations'} as const
type Tab=keyof typeof VIEWS
export default async function Home({searchParams}:Props){
const p=await searchParams,s=scope(p),view=(p.vue&&Object.hasOwn(VIEWS,p.vue)?p.vue:null) as Tab|null
const [all,r,queue]=await Promise.all([indicators(),plan(s),actions({site:s,status:'en_attente',priority:true,limit:3})]),d=all[s||'groupe'],pct=Number(r.annual)/business.target*100
const q=(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const tab=(v:Tab|null)=>{const u=new URLSearchParams();if(s)u.set('site',s);if(v)u.set('vue',v);const t=u.toString();return '/'+(t?'?'+t:'')+'#analyse'}
const tiles=[
{href:'/cash?tab=facturation',Icon:ReceiptText,title:'Interventions non facturées',count:d.unbilled_count,value:d.unbilled_estimated_eur,unit:'HT',tone:'loss',ev:'mesure' as const},
{href:'/cash?tab=relances',Icon:Mail,title:'Factures en retard',count:d.overdue_count,value:d.overdue_ttc,unit:'TTC',tone:'loss',ev:'prouve' as const},
{href:'/cash?tab=garanties',Icon:ShieldCheck,title:'Garanties à réclamer',count:d.still_open,value:d.warranty_eur,unit:'HT',tone:'',ev:'mesure' as const},
{href:'/clients?tag=renouveler',Icon:RefreshCw,title:'Contrats à renouveler (60 j)',count:d.due_60d,value:d.due_60d_eur,unit:'HT/an',tone:'',ev:'prouve' as const},
]
return <>
<section className="card welcome min-h-0! py-4!">
<div><h1>Bonjour, Marion</h1><p className="date">{today[0].toUpperCase()+today.slice(1)} · {s?'Agence de '+siteName(s):'Groupe, Paris et Lyon'}</p></div>
<img src="/illustrations/2.5d/cockpit.webp" alt="" width={900} height={476} fetchPriority="high" className="h-[96px]! max-sm:hidden!"/>
</section>

<section aria-label="Indicateurs clés" className="four max-sm:grid-cols-2! max-sm:gap-2! max-sm:[&_.card]:p-3! max-sm:[&_.kpi]:text-[22px]! max-sm:[&_.label]:flex-wrap max-sm:[&_.label]:gap-1 max-sm:[&_.label>svg]:hidden">
<div className="card metric">
<span className="label"><Target/>Plan de sauvegarde <Evidence kind="simule" note="Projection annuelle des décisions validées ; le potentiel identifié, lui, est mesuré sur les données."/></span>
<div className="kpi text-gain text-[32px]!"><Money value={r.annual}/><small> /an</small></div>
<div className="bar" role="progressbar" aria-label="Avancement du plan de sauvegarde" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.min(100,pct)+'%'}}/></div>
<span className="sub"><Count value={pct} digits={1} suffix=" %"/> de l’objectif +{large(business.target)}/an</span>
</div>
<a href={q('/cash?tab=relances')} className="card metric tile">
<span className="label"><Wallet/>Argent à récupérer <Evidence kind="prouve" note="Chaque euro correspond à une facture échue non réglée."/></span>
<div className="kpi text-loss text-[32px]!"><Money value={d.overdue_ttc} large/></div>
<span className="sub">TTC · {n(d.overdue_count)} factures échues</span>
</a>
<a href={q('/agents?status=en_attente')} className="card metric tile">
<span className="label"><ClipboardCheck/>Décisions en attente <Evidence kind="prouve" note="Actions préparées par les agents, en attente de validation humaine."/></span>
<div className="kpi text-[32px]! text-[var(--pending)]"><Count value={Number(r.pending)}/></div>
<span className="sub">À valider dans le journal</span>
</a>
<div className="card metric">
<span className="label"><TrendingUp/>Potentiel identifié <Evidence kind="mesure" note="Non-facturé, contrats échus et contrôles F-gas sur douze mois."/></span>
<div className="kpi text-[32px]!"><Money value={Math.round(Number(potential(d)))} large/><small> /an</small></div>
<span className="sub">HT · <a href={tab('agences')}>voir le détail</a></span>
</div>
</section>

<section className="stack">
<div className="section-head"><h2><ClipboardCheck/>Décisions qui attendent votre accord</h2><a href={q('/agents?status=en_attente')} className="flex items-center gap-1 font-medium">Voir les {n(r.pending)} <ArrowUpRight size={16}/></a></div>
<div className="queue">{queue.map(a=><Decision a={a} compact key={a.id}/>)}{!queue.length&&<div className="card flex items-center gap-3"><TrendingUp/>Aucune décision en attente. <a href="/agents">Ouvrir le journal</a></div>}</div>
</section>

<section id="analyse" aria-label="Analyse" className="stack scroll-mt-20">
<div className="flex flex-wrap items-center justify-between gap-3">
<h2><ChartPie/>Voir l’analyse</h2>
<nav className="segments ml-0!" aria-label="Vues de l’analyse">{(Object.keys(VIEWS) as Tab[]).map(v=><a key={v} href={tab(view===v?null:v)} className={view===v?'chosen bg-surface':''} aria-current={view===v?'page':undefined}>{VIEWS[v]}</a>)}
{view&&<a href={tab(null)} aria-label="Replier l’analyse" title="Replier"><ChevronUp size={16}/></a>}</nav>
</div>
{!view&&<a href={tab('dossiers')} className="flex items-center gap-2 text-sm text-muted">Dossiers, comparaison des agences, graphiques et déclarations <ChevronDown size={16}/></a>}
{view==='dossiers'&&<div className="stack">
<div className="four">{tiles.map(({href,Icon,title,count,value,unit,tone,ev})=><a key={title} href={q(href)} className="card tile">
<span className="top"><span className="flex items-center gap-2"><Icon/>{title} <Evidence kind={ev}/></span><ArrowUpRight className="go"/></span>
<strong className={tone==='loss'?'text-loss':''}><Money value={value}/> <small>{unit}</small></strong><small>{n(count)} {count==1?'dossier':'dossiers'}</small></a>)}</div>
<div className="card flex flex-wrap items-start justify-between gap-4">
<div className="stack gap-1"><b>Plan de sauvegarde : {euro(r.annual)} /an sur +{euro(business.target)}</b><small className="text-muted">Trésorerie ponctuelle attendue {euro(r.cash)} · potentiel identifié {euro(potential(d))} HT/an · impayés {euro(d.overdue_ttc)} TTC</small>
<small className="text-muted max-w-prose">Échéance du 30 juin 2027. Potentiel sur douze mois : non-facturé, contrats échus et contrôles F-gas. Une facture validée compte une fois dans la projection annuelle.</small></div>
<Proof keys={['unbilled','overdue','warranty','due','gas']}/></div>
</div>}
{view&&view!=='dossiers'&&<Comparison all={all} site={s} view={view as View}/>}
</section></>}
