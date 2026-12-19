import Link from 'next/link'
import {MapPin,Navigation,Phone,Snowflake,ShieldCheck,ShieldOff,AlertTriangle,Package,PackageCheck,PackageX,ChevronRight,CalendarX2,FileText,History,Mail,PhoneIncoming,PhoneMissed,MailOpen,UserRound} from 'lucide-react'
import BriefAudio from '@/components/BriefAudio'
import ShareTrack from './ShareTrack'
import {hhmm,addressOf} from './Jobs'
import {date,n} from '@/lib/format'
import {label,PRIORITY,VISIT_TYPE,OUTCOME,CALL_REASON,EMAIL_DIRECTION} from '@/lib/labels'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
type Need=Row&{camions:{tech:string,qte:number}[]}
export type Contact={name:string|null,phone:string|null,email:string|null,last:Row&{kind:'email'|'call'}|null}|null
const REF=new Date('2026-12-01T12:00:00Z')
const age=(d?:unknown)=>{if(!d)return null;const y=(REF.getTime()-new Date(String(d)).getTime())/31557600000;return y<1?'moins d’un an':n(Math.floor(y))+' an'+(Math.floor(y)>1?'s':'')}
const maps=(a:string)=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(a)

// Onglet « Aujourd'hui » : l'intervention à faire en grand, puis le reste de la journée en lignes compactes
export default function Today({jobs,hero,repeats,need,contact,href,partsHref}:{jobs:Row[],hero?:Row,repeats:Record<string,number>,need?:Need,contact?:Contact,href:(planned:string)=>string,partsHref:string}){
if(!hero)return <div className={s.card+' '+s.empty}><CalendarX2/>Aucune intervention planifiée ce jour-là.<br/>Choisissez un autre jour au-dessus.</div>
const addr=addressOf(hero),pannes=hero.equipment_id?repeats[hero.equipment_id]??0:0,machine=[hero.equipment_type,hero.brand,hero.model].filter(Boolean).join(' · ')
const rest=jobs.filter(j=>j.planned_id!==hero.planned_id),idx=jobs.findIndex(j=>j.planned_id===hero.planned_id)
const fromMyVan=need&&need.mine>0
return <div className={s.stack}>
<article className={s.hero+' '+s.enter} aria-labelledby="hero-client">
<header className={s.heroHead}>
<span className={s.heroTime}>{hhmm(hero.slot_start)}<small> – {hhmm(hero.slot_end)}</small></span>
<span className={s.heroIdx}>{idx===0?'Première intervention':'Intervention '+n(idx+1)+' sur '+n(jobs.length)}</span>
</header>
<span className={s.chips}>{hero.priority&&<span className={s.chip+' '+(hero.priority==='P1'?s.urgent:hero.priority==='P2'?s.warn:'')}>{label(PRIORITY,hero.priority)}</span>}<span className={s.chip}>{label(VISIT_TYPE,hero.visit_type)}</span></span>
<h2 id="hero-client" className={s.heroClient}>{hero.client_name}</h2>
{addr?<p className={s.meta}><MapPin/>{addr}</p>:<p className={s.meta}><MapPin/>Adresse à confirmer avec le bureau</p>}

{pannes>=3&&<p className={s.alert} role="note"><AlertTriangle/><span><b>Panne répétée</b> · {n(pannes)} dépannages sur cette machine en 6 mois. Cherchez la cause, pas seulement le symptôme.</span></p>}

<dl className={s.heroFacts}>
<div><dt><Snowflake/>Machine</dt><dd>{machine||'À identifier sur place'}{hero.commissioned_on&&<small>Installée il y a {age(hero.commissioned_on)}{hero.refrigerant?' · '+hero.refrigerant:''}</small>}</dd></div>
<div><dt>{hero.under_contract?<ShieldCheck/>:<ShieldOff/>}Contrat</dt><dd>{hero.under_contract?'Contrat '+hero.contract_tier:'Hors contrat'}<small>{hero.under_contract?'Main-d’œuvre couverte selon la formule':'Tout est facturable : notez bien le temps passé'}</small></dd></div>
{hero.expected_part_ref&&<div><dt>{fromMyVan?<PackageCheck/>:<PackageX/>}Pièce</dt><dd>{hero.expected_part_label||hero.expected_part_ref}
<small className={fromMyVan?s.okText:s.warnText}>{fromMyVan?'Dans votre camion ('+n(need!.mine)+')':need?.magasin?'Pas dans le camion · '+n(need.magasin)+' au magasin':need?.camions.length?'Pas dans le camion · chez '+need.camions[0].tech:'Pas dans le camion · à commander'}</small></dd></div>}
</dl>
<ContactCard c={contact} fallback={hero}/>
{hero.dispatch_notes&&<p className={s.meta}><FileText/>{hero.dispatch_notes}</p>}

{addr&&<a className={s.btnAction+' '+s.full+' '+s.xl} href={maps(addr)} target="_blank" rel="noreferrer"><Navigation/>Y aller</a>}
<div id="brief" className={s.anchor}><BriefAudio id={hero.planned_id}/></div>
<div className={s.btnRow}>
{hero.phone?<a className={s.btn} href={'tel:'+String(hero.phone).replace(/\s/g,'')}><Phone/>Appeler</a>:<span/>}
{hero.expected_part_ref&&!fromMyVan?<Link className={s.btn} href={partsHref}><Package/>Où trouver</Link>:<span/>}
</div>
<ShareTrack id={hero.planned_id} client={hero.client_name}/>
{Array.isArray(hero.last_visits)&&hero.last_visits.length>0&&<details className={s.moreFlat}><summary><History/>Dernières visites sur la machine<ChevronRight className={s.chev}/></summary>
<ol className={s.timeline}>{hero.last_visits.map((v:Row)=><li key={v.intervention_id}><time>{date(v.visit_date)}</time><div><b>{label(VISIT_TYPE,v.visit_type)}</b> · {label(OUTCOME,v.outcome)}{v.notes&&<p>{String(v.notes).slice(0,140)}</p>}</div></li>)}</ol></details>}
</article>

{rest.length>0&&<><p className={s.section}>Le reste de la journée · {n(rest.length)}</p>
<ol className={s.rows}>{rest.map(j=>{const p=j.equipment_id?repeats[j.equipment_id]??0:0
return <li key={j.planned_id}><Link href={href(j.planned_id)} className={s.row} replace>
<span className={s.rowTime}>{hhmm(j.slot_start)}</span>
<span className={s.grow}><b>{j.client_name}</b><small>{[label(VISIT_TYPE,j.visit_type),j.city].filter(Boolean).join(' · ')}</small></span>
{(p>=3||j.status==='en_attente_piece'||j.priority==='P1')&&<AlertTriangle className={s.rowFlag} aria-label="À surveiller"/>}
<ChevronRight className={s.rowChev}/></Link></li>})}</ol></>}
</div>}

// Carte « Contact » : qui appeler sur place, et ce qui s'est dit en dernier (pour ne pas arriver à froid)
const tel=(p:string)=>'tel:'+p.replace(/\s/g,'')
function lastLine(l:Row&{kind:'email'|'call'}){
const d=date(l.at)
if(l.kind==='email')return {Icon:MailOpen,text:'E-mail '+label(EMAIL_DIRECTION,l.direction).toLowerCase()+' le '+d,detail:l.subject?'« '+String(l.subject).slice(0,70)+' »':null}
return {Icon:l.answered?PhoneIncoming:PhoneMissed,text:'Appel '+(l.answered?'au bureau':'manqué')+' le '+d,detail:l.reason?label(CALL_REASON,l.reason):l.note?String(l.note).slice(0,70):null}}
function ContactCard({c,fallback}:{c?:Contact,fallback:Row}){
const name=c?.name??fallback.contact_name,phone=c?.phone??fallback.phone,email=c?.email
if(!name&&!phone&&!email)return null
const last=c?.last?lastLine(c.last):null
return <section className={s.contact} aria-label="Contact sur place">
<p className={s.contactName}><UserRound aria-hidden/><span><b>{name||'Contact non renseigné'}</b><small>Contact du client</small></span></p>
<ul className={s.contactLinks}>
{phone&&<li><a href={tel(String(phone))}><Phone aria-hidden/>{phone}</a></li>}
{email&&<li><a href={'mailto:'+email}><Mail aria-hidden/><span>{email}</span></a></li>}
</ul>
{last&&<p className={s.contactLast}><last.Icon aria-hidden/><span><b>Dernier échange · {last.text}</b>{last.detail&&<small>{last.detail}</small>}</span></p>}
</section>}
