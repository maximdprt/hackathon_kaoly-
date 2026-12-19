import {notFound} from 'next/navigation'
import {sql} from '@/lib/db'
import {date,n,euro,siteName} from '@/lib/format'
import * as L from '@/lib/labels'
const tables:Record<string,[string,string]>={
clients:['client_id','Clients'],contracts:['contract_id','Contrats'],equipment:['equipment_id','Parc machines'],interventions:['intervention_id','Interventions'],scheduled_interventions:['planned_id','Planning'],invoices:['invoice_id','Factures'],warranty_claims:['claim_id','Garanties'],agent_actions:['id','Journal des agents'],v_unbilled_priced:['intervention_id','Interventions non facturées'],v_receivables:['invoice_id','Factures ouvertes']}
const fields:Record<string,string>={client_id:'Référence client',name:'Client',client_name:'Client',city:'Ville',address:'Adresse',site:'Agence',siret:'SIRET',tier:'Formule',contract_id:'Contrat',start_date:'Début',end_date:'Fin',annual_price_ht:'Prix annuel HT',renewal_type:'Renouvellement',equipment_id:'Machine',equipment_type:'Type de machine',brand:'Marque',model:'Modèle',commissioned_on:'Mise en service',refrigerant:'Fluide',charge_kg:'Charge (kg)',last_leak_check_on:'Dernier contrôle',intervention_id:'Bon',visit_type:'Intervention',visit_date:'Visite',outcome:'Résultat',status:'État',on_site_min:'Durée (min)',notes:'Compte rendu',reported_symptom:'Panne',scheduled_date:'Date prévue',planned_id:'Intervention prévue',slot_start:'Début',slot_end:'Fin',invoice_id:'Facture',invoice_date:'Émission',due_date:'Échéance',amount_ht:'Montant HT',amount_ttc:'Montant TTC',estimated_amount_ht:'Estimation HT',reminder_count:'Relances',days_overdue:'Jours de retard',category:'Nature',claim_id:'Réclamation',claimed_on:'Dépôt',claimed_amount_ht:'Montant réclamé HT',title:'Action',detail:'Détail',amount_eur:'Montant',due_on:'Date limite',part_ref:'Pièce'}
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
return <><h1>Source · {title}</h1><section className="card">{Object.entries(fields).map(([k,l])=>r.ligne[k]!=null&&<div className="row item" key={k}><small>{l}</small><b>{value(k,r.ligne[k])}</b></div>)}</section><details><summary>Requête sur la base Brévane</summary><code className="break-all">{query}</code></details></>}