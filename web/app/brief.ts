'use server'
import {sql} from '@/lib/db'

const d=(v:unknown)=>v?new Date(String(v instanceof Date?v.toISOString():v)).toLocaleDateString('en-GB',{day:'numeric',month:'long',timeZone:'UTC'}):''
const VT:Record<string,string>={depannage:'repair',revisite:'return',preventive:'preventive maintenance',controle_etancheite:'leak check',installation:'installation',visite_devis:'quote'}
const OC:Record<string,string>={resolu:'resolved',non_resolu:'not resolved',piece_a_commander:'part to order',devis_a_faire:'quote to prepare'}

// Technician audio brief: deterministic summary, built only from database data.
export async function brief(plannedId:string){
if(!/^PLAN-\d{4}-\d{4}$/.test(plannedId))return ''
const [j]=await sql`select s.planned_id,s.scheduled_date,s.slot_start,s.visit_type,s.priority,s.expected_part_ref,s.dispatch_notes,
 coalesce(c.name,s.client_name) client,c.address,c.postal_code,c.city,c.contact_name,
 e.equipment_id,e.equipment_type,e.brand,e.model,e.commissioned_on,ct.tier,p.label part_label,
 extract(year from age(date '2026-12-01',e.commissioned_on))::int age
from brevane.scheduled_interventions s left join brevane.clients c on c.client_id=s.client_id left join brevane.equipment e on e.equipment_id=s.equipment_id
left join brevane.contracts ct on ct.contract_id=e.contract_id and ct.status='actif' left join brevane.parts_catalog p on p.part_ref=s.expected_part_ref
where s.planned_id=${plannedId}`
if(!j)return ''
const last=j.equipment_id?await sql`select visit_date,visit_type,outcome,fault_code,part_refs_in_notes from brevane.interventions where equipment_id=${j.equipment_id} and visit_date<=date '2026-12-01' order by visit_date desc limit 3`:[]
const [rep]=j.equipment_id?await sql`select count(*)::int n,count(distinct coalesce(technician_id,technician_raw))::int techs from brevane.interventions where equipment_id=${j.equipment_id} and visit_type='depannage' and visit_date>date '2026-12-01'-182 and visit_date<=date '2026-12-01'`:[{n:0,techs:0}]
const out:string[]=[]
out.push(`${j.client}${j.city?', in '+j.city:''}.`)
if(j.address)out.push(`Address: ${j.address}${j.postal_code?', '+j.postal_code:''}.`)
if(j.contact_name)out.push(`On-site contact: ${j.contact_name}.`)
out.push(`${(VT[j.visit_type]??'job').replace(/^./,(c:string)=>c.toUpperCase())} visit${j.slot_start?' at '+String(j.slot_start).slice(0,5):''}${j.priority==='P1'?', urgent':''}.`)
if(j.equipment_type)out.push(`Machine: ${String(j.equipment_type).toLowerCase()} ${j.brand??''}${j.model?', model '+j.model:''}${j.age!=null?', '+j.age+' year'+(j.age>1?'s':'')+' old':''}.`)
out.push(j.tier?`Under ${j.tier} contract${j.tier!=='Essentiel'?', labour included':''}.`:'No contract: everything is billable.')
if(last.length){out.push('Last visits: '+Array.from(last).map(v=>`${d(v.visit_date)}, ${VT[v.visit_type]??'visit'}${v.outcome?', '+(OC[v.outcome]??v.outcome):''}${v.part_refs_in_notes?.length?', part '+v.part_refs_in_notes[0]:''}`).join('; ')+'.')}
if(j.expected_part_ref)out.push(`Expected part: ${j.part_label??j.expected_part_ref}, reference ${j.expected_part_ref}. Check it’s in your van before you leave.`)
if(rep&&Number(rep.n)>=3)out.push(`Warning, repeat breakdown: ${rep.n} repairs in six months, by ${rep.techs} different technicians. Look for the root cause and report it to the office.`)
return out.join(' ')
}
