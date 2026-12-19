import Link from 'next/link'
import {Search,MapPin,Snowflake,ChevronRight,ShieldCheck,History,Phone,Navigation,Users} from 'lucide-react'
import {date,euro,n,siteName} from '@/lib/format'
import {label,VISIT_TYPE,OUTCOME,CONTRACT_STATUS} from '@/lib/labels'
import {findClients,clientCard} from '@/lib/queries/mobile'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
// Recherche client + fiche courte (machines, contrat, dernières interventions). base = URL de l'onglet.
export default async function Clients({base,q,id,site=null}:{base:string,q:string,id?:string,site?:string|null}){
const [list,card]=await Promise.all([findClients(q,site),id?clientCard(id):undefined])
const link=(c?:string)=>base+'&q='+encodeURIComponent(q)+(c?'&client='+encodeURIComponent(c):'')
const action=base.split('?')[0],hidden=Object.fromEntries(new URLSearchParams(base.split('?')[1]))
return <div className={s.split} data-detail={!!card}>
<div className={s.list+' '+s.stack}>
<form className={s.search} action={action} role="search">
{Object.entries(hidden).map(([k,v])=><input key={k} type="hidden" name={k} value={v}/>)}
<input name="q" defaultValue={q} placeholder="Nom du client, ex. Celtic" aria-label="Rechercher un client" autoComplete="off" enterKeyHint="search"/>
<button className={s.btnPrimary} aria-label="Rechercher"><Search/></button>
</form>
{!q?<div className={s.card+' '+s.empty}><Users/>Tapez le nom d’un restaurant, d’un hôtel ou d’une boulangerie.</div>
:!list.length?<div className={s.card+' '+s.empty}><Search/>Aucun client ne correspond à « {q} ».</div>
:<><p className={s.section}>{n(list[0].total_count)} client{list[0].total_count>1?'s':''}{list[0].total_count>list.length?' · '+n(list.length)+' premiers':''}</p>
{list.map(c=><Link key={c.client_id} href={link(c.client_id)} className={s.card+' '+s.cardLink} aria-current={c.client_id===id?'true':undefined}>
<span className={s.grow}><b className={s.title}>{c.name}</b><span className={s.meta}><MapPin/>{[c.city,siteName(c.site)].filter(Boolean).join(' · ')}</span>
<span className={s.chips}><span className={s.chip}><Snowflake/>{n(c.machines)} machine{c.machines>1?'s':''}</span><span className={s.chip+' '+(c.has_active_contract?s.ok:'')}>{c.has_active_contract?'Sous contrat':'Sans contrat'}</span></span></span><ChevronRight size={20}/></Link>)}</>}
</div>
<div className={s.detail+' '+s.stack}>{card?<ClientCard d={card} back={link()}/>:<div className={s.card+' '+s.empty}><Users/>Choisissez un client pour voir sa fiche.</div>}</div>
</div>}
function ClientCard({d,back}:{d:{client:Row,machines:Row[],contracts:Row[],visits:Row[]},back:string}){
const c=d.client,addr=[c.address,[c.postal_code,c.city].filter(Boolean).join(' ')].filter(Boolean).join(', '),active=d.contracts.find(k=>k.status==='actif')||d.contracts[0]
return <div className={s.stack+' '+s.enter} style={{width:'100%'}}>
<Link href={back} className={s.btnGhost+' '+s.onlyPhone} style={{alignSelf:'flex-start',minHeight:40,padding:'0 6px'}}>‹ Résultats</Link>
<section className={s.card+' '+s.stack}>
<span className={s.chips}><span className={s.chip+' '+s.blue}>{siteName(c.site)}</span>{c.segment&&<span className={s.chip}>{c.segment}</span>}</span>
<h2 className={s.big}>{c.name}</h2>
{addr&&<p className={s.meta}><MapPin/>{addr}</p>}
{c.contact_name&&<p className={s.meta}><Phone/>{c.contact_name}{c.phone?' · '+c.phone:''}</p>}
<div className={s.btnRow}>{addr?<a className={s.btn} href={'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(addr)} target="_blank" rel="noreferrer"><Navigation/>Itinéraire</a>:<span/>}{c.phone?<a className={s.btn} href={'tel:'+String(c.phone).replace(/\s/g,'')}><Phone/>Appeler</a>:<span/>}</div>
<dl className={s.facts}><dt>Chiffre d’affaires 12 mois</dt><dd>{euro(c.revenue_12m_ht)} HT</dd><dt>Machines</dt><dd>{n(c.machines)}</dd></dl>
</section>
<section className={s.card+' '+s.stack}>
<p className={s.meta} style={{color:'var(--ink)',fontWeight:600}}><ShieldCheck style={{color:'var(--slate)'}}/>Contrat</p>
{active?<dl className={s.facts}><dt>Formule</dt><dd>{active.tier}</dd><dt>Statut</dt><dd>{label(CONTRACT_STATUS,active.status)}</dd>{active.annual_price_ht&&<><dt>Prix annuel</dt><dd>{euro(active.annual_price_ht)} HT</dd></>}{active.next_anniversary&&<><dt>Prochaine échéance</dt><dd>{date(active.next_anniversary)}</dd></>}</dl>:<p className={s.meta}>Aucun contrat de maintenance.</p>}
</section>
<details className={s.more}><summary><Snowflake/>Machines<small>{n(d.machines.length)}</small><ChevronRight className={s.chev}/></summary><div className={s.moreBody}>
{d.machines.length?<ol className={s.timeline}>{d.machines.slice(0,8).map(m=><li key={m.equipment_id}><time>{m.refrigerant||'—'}</time><div><b>{m.equipment_type}</b> · {[m.brand,m.model].filter(Boolean).join(' ')}<p>{m.under_contract?'Sous contrat '+m.contract_tier:'Hors contrat'}{m.location?' · '+m.location:''}</p></div></li>)}</ol>:<p className={s.meta}>Aucune machine enregistrée.</p>}
{d.machines.length>8&&<p className={s.meta}>Et {n(d.machines.length-8)} autres machines.</p>}
</div></details>
<details className={s.more}><summary><History/>Dernières interventions<small>{n(d.visits.length)}</small><ChevronRight className={s.chev}/></summary><div className={s.moreBody}>
{d.visits.length?<ol className={s.timeline}>{d.visits.map(v=><li key={v.intervention_id}><time>{date(v.visit_date)}</time><div><b>{label(VISIT_TYPE,v.visit_type)}</b> · {label(OUTCOME,v.outcome)}{(v.technician_name||v.technician_raw)&&<p>{v.technician_name||v.technician_raw}</p>}</div></li>)}</ol>:<p className={s.meta}>Aucune intervention.</p>}
</div></details>
</div>}
