import {date,n} from '@/lib/format'
import {label,VISIT_TYPE,OUTCOME,INTERVENTION_STATUS,PRIORITY} from '@/lib/labels'

type Visit={intervention_id:string,visit_date:unknown,visit_type:string,priority:string|null,status:string,outcome:string|null,
fault_code:string|null,reported_symptom:string|null,technician_raw:string|null,on_site_min:number|null,notes:string|null,
parts_used:string[]|null,part_refs_in_notes:string[]|null,invoice_id:string|null}

const tone=(v:Visit)=>v.status==='annulee'?'bg-line':v.visit_type==='depannage'||v.visit_type==='revisite'?'bg-loss':v.visit_type==='controle_etancheite'?'bg-accent':'bg-gain'

// Frise verticale des interventions, de la plus récente à la plus ancienne.
export default function Timeline({visits}:{visits:Visit[]}){
if(!visits.length)return <p className="text-muted">Aucune intervention enregistrée sur cette machine.</p>
return <ol className="relative ml-1.5 border-l border-line">{visits.map(v=>{
const parts=v.parts_used?.length?v.parts_used:null,cited=!parts&&v.part_refs_in_notes?.length?v.part_refs_in_notes:null
return <li key={v.intervention_id} className="relative pb-5 pl-5 last:pb-0">
  <span aria-hidden className={'absolute -left-[5px] top-[7px] size-[9px] rounded-full ring-2 ring-white '+tone(v)}/>
  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
    <b className="tabular-nums">{date(v.visit_date)}</b>
    <span>{label(VISIT_TYPE,v.visit_type)}</span>
    <span className={v.outcome==='resolu'?'text-gain':v.status==='annulee'?'text-muted':'text-[var(--pending)]'}>{v.outcome?label(OUTCOME,v.outcome):label(INTERVENTION_STATUS,v.status)}</span>
    {v.priority&&<small>{label(PRIORITY,v.priority)}</small>}
  </div>
  {v.reported_symptom&&<p className="mt-0.5">« {v.reported_symptom} »{v.fault_code&&<small> · code panne {v.fault_code}</small>}</p>}
  {v.notes&&<p className="mt-0.5 text-sm text-muted max-w-prose">{v.notes}</p>}
  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-muted">
    {v.technician_raw&&<span>Technicien {v.technician_raw}</span>}
    {v.on_site_min!=null&&<span>{n(v.on_site_min)} min sur place</span>}
    {parts&&<span>Pièces posées : {parts.join(', ')}</span>}
    {cited&&<span>Pièces citées : {cited.join(', ')}</span>}
    {v.invoice_id?<a href={'/source/invoices/'+encodeURIComponent(v.invoice_id)}>Facture {v.invoice_id}</a>:v.status!=='annulee'&&<span>Aucune facture rapprochée</span>}
    <a className="source" href={'/source/interventions/'+encodeURIComponent(v.intervention_id)}>Bon {v.intervention_id} ↗</a>
  </div>
</li>})}</ol>}
