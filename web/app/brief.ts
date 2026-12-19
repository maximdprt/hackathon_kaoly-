'use server'
import {sql} from '@/lib/db'

const d=(v:unknown)=>v?new Date(String(v instanceof Date?v.toISOString():v)).toLocaleDateString('fr-FR',{day:'numeric',month:'long',timeZone:'UTC'}):''
const VT:Record<string,string>={depannage:'dépannage',revisite:'retour',preventive:'maintenance préventive',controle_etancheite:'contrôle d’étanchéité',installation:'installation',visite_devis:'visite pour devis'}
const OC:Record<string,string>={resolu:'résolu',non_resolu:'non résolu',piece_a_commander:'pièce à commander',devis_a_faire:'devis à faire'}

// Brief audio du technicien : résumé déterministe, construit uniquement à partir des données de la base.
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
out.push(`${j.client}${j.city?', à '+j.city:''}.`)
if(j.address)out.push(`Adresse : ${j.address}${j.postal_code?', '+j.postal_code:''}.`)
if(j.contact_name)out.push(`Contact sur place : ${j.contact_name}.`)
out.push(`Visite de ${VT[j.visit_type]??'intervention'}${j.slot_start?' à '+String(j.slot_start).slice(0,5).replace(':',' heures '):''}${j.priority==='P1'?', urgente':''}.`)
if(j.equipment_type)out.push(`Machine : ${String(j.equipment_type).toLowerCase()} ${j.brand??''}${j.model?', modèle '+j.model:''}${j.age!=null?', '+j.age+' an'+(j.age>1?'s':''):''}.`)
out.push(j.tier?`Sous contrat ${j.tier}${j.tier!=='Essentiel'?', main-d’œuvre incluse':''}.`:'Hors contrat : tout est facturable.')
if(last.length){out.push('Dernières visites : '+Array.from(last).map(v=>`le ${d(v.visit_date)}, ${VT[v.visit_type]??'visite'}${v.outcome?', '+(OC[v.outcome]??v.outcome):''}${v.part_refs_in_notes?.length?', pièce '+v.part_refs_in_notes[0]:''}`).join(' ; ')+'.')}
if(j.expected_part_ref)out.push(`Pièce attendue : ${j.part_label??j.expected_part_ref}, référence ${j.expected_part_ref}. Vérifie qu’elle est dans ton camion avant de partir.`)
if(rep&&Number(rep.n)>=3)out.push(`Attention, panne répétée : ${rep.n} dépannages en six mois, par ${rep.techs} techniciens différents. Cherche la cause de fond et signale-la au bureau.`)
return out.join(' ')
}
