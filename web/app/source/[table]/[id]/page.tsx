import {notFound} from 'next/navigation'
import {sql} from '@/lib/db'
import {date,n,euro,siteName} from '@/lib/format'
import * as L from '@/lib/labels'
const tables:Record<string,[string,string]>={
clients:['client_id','Clients'],contracts:['contract_id','Contracts'],equipment:['equipment_id','Machine fleet'],interventions:['intervention_id','Jobs'],scheduled_interventions:['planned_id','Schedule'],invoices:['invoice_id','Invoices'],warranty_claims:['claim_id','Warranties'],agent_actions:['id','Agent log'],v_unbilled_priced:['intervention_id','Unbilled jobs'],v_receivables:['invoice_id','Open invoices']}
const fields:Record<string,string>={client_id:'Client reference',name:'Client',client_name:'Client',city:'City',address:'Address',site:'Branch',siret:'SIRET',tier:'Plan',contract_id:'Contract',start_date:'Start',end_date:'End',annual_price_ht:'Annual price excl. VAT',renewal_type:'Renewal',equipment_id:'Machine',equipment_type:'Machine type',brand:'Brand',model:'Model',commissioned_on:'Commissioned',refrigerant:'Refrigerant',charge_kg:'Charge (kg)',last_leak_check_on:'Last check',intervention_id:'Work order',visit_type:'Job type',visit_date:'Visit',outcome:'Outcome',status:'Status',on_site_min:'Duration (min)',notes:'Report',reported_symptom:'Fault',scheduled_date:'Scheduled date',planned_id:'Scheduled job',slot_start:'Start',slot_end:'End',invoice_id:'Invoice',invoice_date:'Issued',due_date:'Due date',amount_ht:'Amount excl. VAT',amount_ttc:'Amount incl. VAT',estimated_amount_ht:'Estimate excl. VAT',reminder_count:'Reminders',days_overdue:'Days overdue',category:'Type',claim_id:'Claim',claimed_on:'Filed',claimed_amount_ht:'Amount claimed excl. VAT',title:'Action',detail:'Details',amount_eur:'Amount',due_on:'Deadline',part_ref:'Part'}
const translations:Record<string,string>={...L.OUTCOME,...L.VISIT_TYPE,...L.AGENT_STATUS,...L.RENEWAL_TYPE,...L.CONTRACT_STATUS,...L.WARRANTY_STATUS,...L.SCHEDULED_STATUS,...L.INTERVENTION_STATUS,...L.INVOICE_CATEGORY}
function value(k:string,v:string){
if(k==='site')return siteName(v)
if(k.endsWith('_date')||k.endsWith('_on'))return date(v)
if(/_(ht|ttc|eur)$/.test(k))return euro(v)
if(typeof v==='number')return n(v,2)
return Object.hasOwn(translations,v)?translations[v]:String(v)}
export default async function Source({params}:{params:Promise<{table:string,id:string}>}){
const {table,id}=await params
if(!Object.hasOwn(tables,table))notFound()
const [pk,title]=tables[table],query='select to_jsonb(t) as ligne from brevane.'+table+' t where t.'+pk+'::text = $1::text'
const [r]=await sql.unsafe(query,[id])
if(!r)notFound()
return <><h1>Source · {title}</h1><section className="card">{Object.entries(fields).map(([k,l])=>r.ligne[k]!=null&&<div className="row item" key={k}><small>{l}</small><b>{value(k,r.ligne[k])}</b></div>)}</section><details><summary>Query on the Brévane database</summary><code className="break-all">{query}</code></details></>}