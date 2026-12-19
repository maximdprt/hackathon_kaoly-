import Comparison,{type View} from '@/components/Comparison'
import Decision from '@/components/Decision'
import {actions} from '@/lib/queries/actions'
import {impact} from '@/lib/queries/impact'
import {FileText,ReceiptText,ShieldCheck,Mail,RefreshCw,ArrowRight,ArrowUpRight,Mic,Sparkles,CheckCheck,MonitorPlay,ListChecks,Smartphone,LineChart,TrendingUp,ChartPie,Building2,Quote,ChevronRight,CircleCheck} from 'lucide-react'
import {business} from '../lib/config/business'
import {Props,scope,n,euro,large,siteName} from '../lib/format'
import {indicators,plan,REFERENCE_DATE} from '../lib/queries/dashboard'
import Proof from '../components/Proof'
import {Money,Count} from '../components/Flow'
import Evidence from '../components/Evidence'
const today=new Date(REFERENCE_DATE+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(/^1 /,'1er ')
// Analyse dépliable (?vue=) : rien n'est rendu tant qu'aucune vue n'est demandée
const VIEWS={agences:['Paris contre Lyon',Building2],graphiques:['Graphiques',ChartPie],declarations:['Ce qu’on nous dit, ce que montrent les données',Quote]} as const

// Accueil : le problème de Brévane en une phrase, la chaîne de l'argent et ses fuites, puis ce que Sentinel fait et ce qui attend une décision.
export default async function Home({searchParams}:Props){
const p=await searchParams,s=scope(p),view=(p.vue&&Object.hasOwn(VIEWS,p.vue)?p.vue:null) as View|null
const [all,r,imp,queue]=await Promise.all([indicators(),plan(s),impact(s),actions({site:s,status:'en_attente',priority:true,limit:3})])
const d=all[s||'groupe'],pct=Number(r.annual)/business.target*100,pending=Number(r.pending)
const q=(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const where=s?'Agence de '+siteName(s):'Paris et Lyon'
const claimed=Number(d.claimed),eligible=Number(d.eligible)

// La chaîne de l'argent : chaque étape entre la visite et l'encaissement, et ce qui s'y perd
const chain=[
{Icon:FileText,step:'Le bon',title:'Le bon arrive au bureau',href:q('/admin'),value:<>{n(imp.lyon.days,1)}<small>jours</small></>,
 leak:<>pour ressaisir un bon papier à Lyon. À Paris, {n(imp.paris.days,1)} jours de la visite à la facture.</>,kind:'mesure' as const},
{Icon:ReceiptText,step:'La facture',title:'La facture part au client',href:q('/cash?tab=facturation'),value:<><Money value={d.unbilled_estimated_eur} large/><small>HT</small></>,
 leak:<>{n(d.unbilled_count)} interventions réalisées et jamais facturées.</>,kind:'mesure' as const},
{Icon:ShieldCheck,step:'La garantie',title:'Le fabricant rembourse la pièce',href:q('/cash?tab=garanties'),value:<><Money value={d.missed_eur} large/><small>HT</small></>,
 leak:<>perdus : {n(d.missed)} pièces sous garantie jamais réclamées. {eligible?n(claimed/eligible*100,0)+' % seulement réclamées.':''}</>,kind:'mesure' as const},
{Icon:Mail,step:'Le paiement',title:'Le client paie à l’échéance',href:q('/cash?tab=relances'),value:<><Money value={d.overdue_ttc} large/><small>TTC</small></>,
 leak:<>bloqués dans {n(d.overdue_count)} factures échues, jamais relancées pour la plupart.</>,kind:'prouve' as const},
{Icon:RefreshCw,step:'Le contrat',title:'Le contrat est renouvelé',href:q('/clients?tag=renouveler'),value:<><Money value={d.expired_12m_eur} large/><small>HT/an</small></>,
 leak:<>perdus : {n(d.expired_12m)} contrats morts en douze mois, faute de proposition envoyée.</>,kind:'prouve' as const},
]

return <>
<section className="hello" aria-labelledby="hello-title">
<div className="hello-text">
<p className="eyebrow">Brévane Froid &amp; Cuisine · {where} · au {today}</p>
<h1 id="hello-title">Le travail est fait. <em>L’argent ne rentre pas.</em></h1>
<p className="lead">Vos techniciens réparent tous les jours. Mais entre le camion et le compte en banque, des bons se perdent, des garanties expirent et des factures ne sont jamais relancées. Sentinel rattrape chaque euro, sans embaucher personne.</p>
<div className="hello-cta">
<a className="btn primary" href={q('/agents?status=en_attente')}><ListChecks size={18} aria-hidden/>Valider {n(pending)} décision{pending>1?'s':''}</a>
<a className="btn" href="/demo"><MonitorPlay size={18} aria-hidden/>Voir la démo en 60 s</a>
</div>
</div>
<aside className="leak-meter" aria-label="Ce qui fuit aujourd’hui">
<span className="tag"><i aria-hidden/>Fuite en cours</span>
<div><small>Travail fait, jamais facturé</small>
<p className="big"><Money value={d.unbilled_estimated_eur} large/><small>HT</small></p>
<p>{n(d.unbilled_count)} interventions de vos techniciens n’ont jamais donné de facture.</p></div>
<hr/>
<div className="goal">
<div className="row"><span>Plan de sauvegarde : objectif <b>+{large(business.target)}/an</b></span><span><b><Count value={pct} digits={1} suffix=" %"/></b></span></div>
<div className="track" role="progressbar" aria-label="Avancement du plan de sauvegarde" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.min(100,pct)+'%'}}/></div>
<small>Déjà sécurisé par des décisions validées : {euro(r.annual)}/an</small>
</div>
<div className="meter-figs">
<div><small>Préparé par les agents</small><b>{large(Math.round(imp.identified))}</b><small>{n(imp.pending)} actions à valider</small></div>
<div><small>Heures rendues</small><b>{n(imp.hours,0)} h</b><small>≈ {n(imp.days,1)} jours de travail</small></div>
</div>
</aside>
</section>

<a className="tech-banner m-hide" href="/m"><Smartphone size={24} aria-hidden/><span><b>Vous êtes technicien ?</b><small>Votre journée et votre bon dicté, dans l’app.</small></span><span className="go"><ArrowRight size={20} aria-hidden/></span></a>

<section className="stack" aria-labelledby="chain-title">
<div className="chain-head">
<div className="stack gap-1!"><h2 id="chain-title">Où l’argent s’échappe</h2>
<p>De la visite à l’encaissement, cinq étapes. À chacune, une fuite que vos données mesurent.</p></div>
<Proof keys={['unbilled','warranty','overdue','due']}/>
</div>
<div className="chain">{chain.map((c,i)=><a key={c.step} href={c.href} className={'station'+(i>0?' hot':'')} style={{['--i' as string]:i}}>
<span className="step"><c.Icon aria-hidden/>{n(i+1)} · {c.step}</span>
<h3>{c.title}</h3>
<span className="leak"><b>{c.value}</b><span>{c.leak}</span></span>
<span className="flex items-center justify-between gap-2"><Evidence kind={c.kind}/><span className="go">Traiter<ArrowRight aria-hidden/></span></span>
</a>)}</div>
</section>

<section className="stack m-hide" aria-labelledby="fix-title">
<div className="chain-head"><div className="stack gap-1!"><h2 id="fix-title">Comment Sentinel referme la fuite</h2>
<p>Pas un logiciel de plus que personne n’ouvre : le technicien parle, les agents préparent, le bureau valide.</p></div></div>
<div className="fix">
<article className="fix-step"><span className="num" aria-hidden>1</span><span className="ico"><Mic aria-hidden/></span>
<h3>Le technicien parle</h3><p>Dans son camion, il dicte son bon en français. L’IA remplit le bon, repère la garantie et chiffre la facture.</p>
<p className="stat"><b>Le jour même</b>au lieu de {n(Math.max(imp.lyon.days,imp.paris.days),0)} jours</p>
<a href="/m">Ouvrir l’app technicien<ArrowUpRight aria-hidden/></a></article>
<article className="fix-step ai"><span className="num" aria-hidden>2</span><span className="ico"><Sparkles aria-hidden/></span>
<h3>Les agents préparent</h3><p>Ils lisent Paris et Lyon : factures oubliées, garanties, relances, renouvellements, contrôles F-gas. Chaque action est chiffrée.</p>
<p className="stat"><b>{n(imp.prepared)}</b>actions préparées</p>
<a href={q('/agents')}>Voir ce qu’ils ont préparé<ArrowUpRight aria-hidden/></a></article>
<article className="fix-step ok"><span className="num" aria-hidden>3</span><span className="ico"><CheckCheck aria-hidden/></span>
<h3>Vous validez d’un clic</h3><p>Rien ne part sans un humain. Chaque décision est datée, signée et reliée à la ligne source.</p>
<p className="stat"><b>{large(Math.round(imp.secured))}</b>sécurisés à ce jour</p>
<a href={q('/agents?status=en_attente')}>Valider maintenant<ArrowUpRight aria-hidden/></a></article>
</div>
</section>

<section className="stack" aria-labelledby="queue-title">
<div className="section-head"><h2 id="queue-title"><ListChecks aria-hidden/>À valider maintenant</h2><a href={q('/agents?status=en_attente')} className="flex items-center gap-1 font-semibold">Voir les {n(pending)}<ArrowUpRight size={16} aria-hidden/></a></div>
<div className="queue">{queue.map(a=><Decision a={a} compact key={a.id}/>)}{!queue.length&&<div className="card flex items-center gap-3"><CircleCheck aria-hidden/>Tout est validé. Les agents préparent les prochaines actions.</div>}</div>
</section>

<section id="analyse" className="stack scroll-mt-24 m-hide" aria-labelledby="dig-title">
<h2 id="dig-title" className="text-[17px]!">Pour creuser</h2>
<nav className="dig" aria-label="Analyses">
<a href={q('/admin')}><LineChart aria-hidden/>Pertes mois par mois</a>
<a href={q('/impact')}><TrendingUp aria-hidden/>Ce que Sentinel rapporte</a>
{(Object.keys(VIEWS) as View[]).map(v=>{const [label,Icon]=VIEWS[v];const u=new URLSearchParams();if(s)u.set('site',s);if(view!==v)u.set('vue',v);const t=u.toString()
return <a key={v} href={'/'+(t?'?'+t:'')+'#analyse'} aria-current={view===v?'page':undefined} className={view===v?'border-[var(--action-line)]! bg-[var(--action-soft)]!':''}><Icon aria-hidden/>{label}<ChevronRight size={14} className={'transition-transform '+(view===v?'rotate-90':'')} aria-hidden/></a>})}
</nav>
{view&&<Comparison all={all} site={s} view={view}/>}
</section>
</>}
