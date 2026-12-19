import Link from 'next/link'
import {RefreshCw,FileCheck2,Mic,History,Mail,BellRing,Calculator} from 'lucide-react'
import InstallCard from './InstallCard'
import {date,euro,n,siteName} from '@/lib/format'
import {label,TECH_LEVEL,VISIT_TYPE,OUTCOME,AGENT_STATUS} from '@/lib/labels'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
type Me={bons:Row[],messages:Row[],quotes:Row[],actions:number,score:number|null,hours:number,month:{n:number,resolu:number,depannages:number,aCommander:number},recent:Row[]}

// Onglet « Moi » : mes bons de la semaine, mon mois, le temps que Sentinel m'a rendu, changer de profil
export default function MoiTech({tech,d,bonHref}:{tech:Row,d:Me,bonHref:string}){
const h=Math.floor(d.hours),m=Math.round((d.hours-h)*60)
return <div className={s.stack}>
<section className={s.card+' '+s.stack}>
<span className={s.chips}><span className={s.chip+' '+s.blue}>{siteName(tech.site)}</span>{tech.tech_level&&<span className={s.chip}>{label(TECH_LEVEL,tech.tech_level)}</span>}</span>
<h2 className={s.big}>{tech.full_name}</h2><p className={s.meta}>{tech.job_title}</p>
</section>

<section className={s.stats} aria-label="Mes chiffres">
<div className={s.statMain}><span>Temps rendu par Sentinel</span><strong>{d.hours?(h?n(h)+' h ':'')+(m?n(m)+' min':''):'0 min'}</strong><small>{d.actions?'Paperasse évitée sur '+n(d.actions)+' action'+(d.actions>1?'s':'')+' préparée'+(d.actions>1?'s':'')+' à partir de vos bons':'Dictez un bon : chaque document préparé vous rend du temps'}</small></div>
<div><span>Bons envoyés</span><strong>{n(d.bons.length)}</strong><small>cette semaine</small></div>
<div><span>Score moyen</span><strong>{d.score==null?'—':n(d.score)+'/100'}</strong><small>qualité du bon</small></div>
<div><span>Interventions</span><strong>{n(d.month.n)}</strong><small>sur 30 jours</small></div>
<div><span>Réglées au 1<sup>er</sup> passage</span><strong>{d.month.n?n(d.month.resolu/d.month.n*100)+' %':'—'}</strong><small>{n(d.month.aCommander)} pièce{d.month.aCommander>1?'s':''} à commander</small></div>
</section>

<p className={s.section+' '+s.anchor} id="messages">Messages préparés pour mes clients</p>
{d.messages.length||d.quotes.length?<ul className={s.msgs}>
{d.quotes.map(q=><li key={q.id} className={s.msg}>
<span className={s.msgHead}><Calculator aria-hidden/><b>{q.amount_eur!=null?'Devis préparé : '+euro(q.amount_eur)+' HT':'Devis à chiffrer'} · {q.client_name}</b></span>
<small>{q.comparables?'Chiffré sur la médiane de '+n(q.comparables)+' devis comparables, envoyé au bureau':'Aucun devis comparable : le bureau le chiffre'}</small>
<span className={s.msgState} data-done={q.status==='validee'}>{label(AGENT_STATUS,q.status)}</span></li>)}
{d.messages.map(m=>{const relance=m.kind==='relance_devis'
return <li key={m.id} className={s.msg}>
<span className={s.msgHead}>{relance?<BellRing aria-hidden/>:<Mail aria-hidden/>}<b>{relance?'Relance du devis':'Compte rendu'} · {m.client_name}</b></span>
<small>{relance?'Prévue le '+date(m.due_on):'Par e-mail'}{m.dest?' à '+m.dest:' · adresse à compléter par le bureau'}</small>
<span className={s.msgTag}>✦ Rédigé par l’IA</span>
<span className={s.msgState} data-done={m.status==='validee'}>{m.status==='en_attente'?'Attend la validation du bureau, rien n’est parti':label(AGENT_STATUS,m.status)}</span></li>})}
</ul>
:<div className={s.card+' '+s.empty}><Mail/>Valide un bon : le compte rendu client et, s’il y a un devis, sa relance à J+2 se préparent ici tout seuls.</div>}

<p className={s.section}>Mes bons de la semaine</p>
{d.bons.length?<ul className={s.rows}>{d.bons.slice(0,6).map(b=><li key={b.id}><div className={s.row}><FileCheck2 className={s.rowIcon}/><span className={s.grow}><b>{b.client_name}</b><small>{label(AGENT_STATUS,b.status)}{b.score!=null?' · score '+n(b.score)+'/100':''} · {date(b.created_at)}</small></span></div></li>)}</ul>
:<div className={s.card+' '+s.empty}><Mic/>Aucun bon envoyé cette semaine.<Link href={bonHref} className={s.btnAi+' '+s.full}><Mic/>Dicter mon premier bon</Link></div>}

{d.recent.length>0&&<details className={s.more}><summary><History/>Mes dernières interventions<small>{n(d.recent.length)}</small></summary><div className={s.moreBody}>
<ol className={s.timeline}>{d.recent.map(v=><li key={v.intervention_id}><time>{date(v.visit_date)}</time><div><b>{v.client_name}</b><p>{label(VISIT_TYPE,v.visit_type)} · {label(OUTCOME,v.outcome)}</p></div></li>)}</ol></div></details>}

<InstallCard/>
<Link href="/m?changer=1" className={s.btn+' '+s.full}><RefreshCw/>Changer de profil</Link>
</div>}
