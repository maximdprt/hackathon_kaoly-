import Link from 'next/link'
import {MapPin,Snowflake,Wrench,ChevronRight,Navigation,Phone,Mic,History,FileText,ShieldCheck} from 'lucide-react'
import {date,n} from '@/lib/format'
import {label,PRIORITY,VISIT_TYPE,SCHEDULED_STATUS,OUTCOME} from '@/lib/labels'
import s from '@/app/m/m.module.css'
import BriefAudio from '@/components/BriefAudio'
type Row=Record<string,any>
export const hhmm=(v?:unknown)=>v?String(v).slice(0,5):''
export const tone=(p?:string)=>p==='P1'?s.urgent:p==='P2'?s.warn:''
export const addressOf=(j:Row)=>[j.address,[j.postal_code,j.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')
export function JobCard({j,href,current}:{j:Row,href:string,current?:boolean}){
return <Link href={href} className={s.card+' '+s.cardLink} aria-current={current?'true':undefined}>
<span className={s.slot}><b>{hhmm(j.slot_start)}</b>{hhmm(j.slot_end)}</span>
<span className={s.grow}>
<span className={s.chips}>{j.priority&&<span className={s.chip+' '+tone(j.priority)}>{label(PRIORITY,j.priority)}</span>}<span className={s.chip}>{label(VISIT_TYPE,j.visit_type)}</span>{j.status==='en_attente_piece'&&<span className={s.chip+' '+s.warn}>{label(SCHEDULED_STATUS,j.status)}</span>}</span>
<b className={s.title}>{j.client_name}</b>
<span className={s.meta}><MapPin/>{[j.address,j.city].filter(Boolean).join(', ')||'Adresse à confirmer'}</span>
<span className={s.meta}><Snowflake/>{[j.equipment_type,j.brand].filter(Boolean).join(' · ')||'Machine à identifier'}</span>
</span><ChevronRight size={20}/></Link>}
// Fiche intervention : client, adresse (Maps), machine, contrat, historique, pièce attendue
export function JobDetail({j,history,dictate,back}:{j:Row,history:Row[],dictate:string,back:string}){
const addr=addressOf(j)
return <div className={s.stack+' '+s.enter} style={{width:'100%'}}>
<Link href={back} className={s.btnGhost+' '+s.onlyPhone} style={{alignSelf:'flex-start',minHeight:40,padding:'0 6px'}}>‹ Toutes les interventions</Link>
<section className={s.card+' '+s.stack}>
<span className={s.chips}>{j.priority&&<span className={s.chip+' '+tone(j.priority)}>{label(PRIORITY,j.priority)}</span>}<span className={s.chip}>{label(VISIT_TYPE,j.visit_type)}</span><span className={s.chip+' '+s.blue}>{hhmm(j.slot_start)} – {hhmm(j.slot_end)}</span></span>
<h2 className={s.big}>{j.client_name}</h2>
{addr&&<p className={s.meta}><MapPin/>{addr}</p>}
{j.contact_name&&<p className={s.meta}><Phone/>{j.contact_name}{j.phone?' · '+j.phone:''}</p>}
<div className={s.btnRow}>
{addr?<a className={s.btn} href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(addr)} target="_blank" rel="noreferrer"><Navigation/>Itinéraire</a>:<span/>}
{j.phone?<a className={s.btn} href={'tel:'+String(j.phone).replace(/\s/g,'')}><Phone/>Appeler</a>:<span/>}
</div>
{/* Le bon est rempli par l'IA : bouton cyan (DESIGN.md, « Préparer mon bon ») */}
<Link href={dictate} className={s.btnAi+' '+s.full}><Mic/>Dicter mon bon</Link>
{j.planned_id&&<BriefAudio id={j.planned_id}/>}
</section>
<section className={s.card+' '+s.stack}>
<p className={s.meta} style={{color:'var(--ink)',fontWeight:600}}><Snowflake style={{color:'var(--slate)'}}/>{[j.equipment_type,j.brand,j.model].filter(Boolean).join(' · ')||'Machine à identifier'}</p>
<dl className={s.facts}>
{j.serial_number&&<><dt>N° de série</dt><dd>{j.serial_number}</dd></>}
{j.commissioned_on&&<><dt>Mise en service</dt><dd>{date(j.commissioned_on)}</dd></>}
{j.refrigerant&&<><dt>Fluide</dt><dd>{j.refrigerant}{j.charge_kg?' · '+n(j.charge_kg,2)+' kg':''}</dd></>}
{j.location&&<><dt>Emplacement</dt><dd>{j.location}</dd></>}
<dt>Contrat</dt><dd><span className={s.chip+' '+(j.under_contract?s.ok:'')}><ShieldCheck/>{j.under_contract?'Contrat '+j.contract_tier:'Hors contrat'}</span></dd>
</dl>
{j.expected_part_label&&<p className={s.meta} style={{color:'var(--pending)'}}><Wrench style={{color:'var(--pending)'}}/>Pièce attendue : {j.expected_part_label} ({j.expected_part_ref})</p>}
{j.dispatch_notes&&<p className={s.meta}><FileText/>{j.dispatch_notes}</p>}
</section>
<details className={s.more}><summary><History/>Historique de la machine<small>{n(history.length)} visite{history.length>1?'s':''}</small><ChevronRight className={s.chev}/></summary><div className={s.moreBody}>
{history.length?<ol className={s.timeline}>{history.map(v=><li key={v.intervention_id}><time>{date(v.visit_date)}</time><div><b>{label(VISIT_TYPE,v.visit_type)}</b> · {label(OUTCOME,v.outcome)}{v.notes&&<p>{String(v.notes).slice(0,160)}</p>}</div></li>)}</ol>
:<p className={s.meta}>Aucune visite enregistrée sur cette machine.</p>}
</div></details>
</div>}
