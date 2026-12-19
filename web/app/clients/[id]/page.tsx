import {gwp} from '@/lib/config/business'
import {notFound} from 'next/navigation'
import {Snowflake,ReceiptText,History,MessagesSquare,ClipboardList,Lightbulb} from 'lucide-react'
import {sql} from '@/lib/db'
import {read} from '@/lib/queries'
import {actions} from '@/lib/queries/actions'
import {date,euro,n,siteName} from '@/lib/format'
import {label,RENEWAL_TYPE,CALL_REASON,VISIT_TYPE,OUTCOME,INTERVENTION_STATUS} from '@/lib/labels'
import Decision from '@/components/Decision'
function source(table:string,id:string){return <a className="source" href={'/source/'+table+'/'+encodeURIComponent(id)}>Source ↗</a>}
export default async function Client({params}:{params:Promise<{id:string}>}){
const {id}=await params
const [[c],machines,contracts,invoices,visits,emails,calls,queue]=await Promise.all([read('client',id),read('machines',id),read('contracts',id),read('invoices',id),read('visits',id),read('emails',id),read('phone',id),actions({client:id,status:'en_attente',priority:true,limit:1})])
if(!c)notFound()
const siblings=c.siret_shared_cross_site?await sql`select name,site,client_id from brevane.clients where siret=${c.siret} and client_id<>${id}`:[]
const open=invoices.filter(f=>f.is_open),overdue=open.reduce((s,f)=>s+(f.days_overdue?+f.amount_ttc:0),0)
const events=[...emails.map(e=>({time:e.sent_at,channel:'Courriel',title:e.subject})),...calls.map(e=>({time:e.started_at,channel:e.answered?'Appel':'Appel manqué',title:label(CALL_REASON,e.reason)}))].sort((a,b)=>+new Date(b.time)-+new Date(a.time)).slice(0,5)
return <><div><div className="row"><small>Fiche client · {siteName(c.site)}</small>{source('clients',id)}</div><h1 className="my-2">{c.name}</h1>{c.address} · {c.postal_code} {c.city} {overdue>0&&<span className="badge loss">À relancer</span>}
{siblings.length>0&&<details><summary>Voir les doublons Paris / Lyon</summary>{siblings.map(s=><a key={s.client_id} href={'/clients/'+s.client_id}>{s.name} · {siteName(s.site)}</a>)}</details>}</div>
<div className="three client">
<div className="stack"><section className="card"><h2><Snowflake/>Parc machines · {n(c.machines)}</h2>{machines.map(m=>{
const t=Number(m.charge_kg)*gwp[m.refrigerant]/1000
const late=t>=5&&(!m.last_leak_check_on||new Date(m.last_leak_check_on)<new Date(t>=50?'2026-06-01':'2025-12-01'))
return <div key={m.equipment_id} className="item"><b>{m.equipment_type} {m.brand}</b><p>{m.model} · depuis le {date(m.commissioned_on)}</p>{m.refrigerant&&<p>{m.refrigerant} · {n(m.charge_kg,2)} kg {t>0&&'· '+n(t,2)+' t éq. CO₂'}</p>}{t>=5&&<p>Contrôle F-gas · {date(m.last_leak_check_on)} {late&&<span className="badge loss">Contrôle en retard</span>}</p>}{source('equipment',m.equipment_id)}</div>})}{!machines.length&&'Aucune machine enregistrée.'}</section>
<section className="card"><h2><ClipboardList/>Contrat de maintenance</h2>{contracts.map(k=><div key={k.contract_id} className="item"><b>{k.tier} · {k.status}</b><p>{euro(k.annual_price_ht)} HT/an · {label(RENEWAL_TYPE,k.renewal_type)}</p><p>Du {date(k.start_date)} au {date(k.end_date||k.next_anniversary)}</p>{source('contracts',k.contract_id)}</div>)}{!contracts.length&&'Hors contrat'}</section></div>
<div className="stack"><section className="card"><h2><ReceiptText/>Factures et impayés</h2><div className={'text-2xl font-semibold '+(overdue?'text-loss':'')}>{euro(overdue)} TTC</div><small>En retard · {n(open.length)} factures ouvertes</small>{open.map(f=><div key={f.invoice_id} className="item"><div className="row"><a href={'/source/invoices/'+f.invoice_id}>Facture {f.invoice_id}</a><b>{euro(f.amount_ttc)}</b></div><small>{f.days_overdue?f.days_overdue+' j de retard':'Échéance le '+date(f.due_date)} · {n(f.reminder_count)} relances</small></div>)}</section>
<section className="card"><h2><History/>Historique des interventions</h2>{visits.map(v=><div key={v.intervention_id} className="item"><small>{date(v.visit_date)} · {v.technician_name||'Équipe technique'}</small><p>{label(VISIT_TYPE,v.visit_type)} · {v.outcome?label(OUTCOME,v.outcome):label(INTERVENTION_STATUS,v.status)}</p><a href={'/source/interventions/'+v.intervention_id}>Voir le bon ↗</a></div>)}{!visits.length&&'Aucune intervention passée.'}</section></div>
<div className="stack"><h2><Lightbulb/>Prochaine action</h2>{queue[0]?<Decision a={queue[0]}/>:<div className="card soft">{overdue?'Examiner les factures en retard avant de contacter le client.':!contracts.length&&machines.length?'Vérifier les besoins de maintenance du parc hors contrat.':'Aucune décision en attente.'}</div>}
<section className="card"><h2><MessagesSquare/>Échanges récents</h2>{events.map((e,i)=><div className="item" key={i}><small>{date(e.time)} · {e.channel}</small><p>{e.title||'Sans objet'}</p></div>)}{!events.length&&'Aucun échange associé.'}</section></div></div></>}