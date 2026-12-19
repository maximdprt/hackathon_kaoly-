import {sql} from '../db'
// Page publique de suivi client (/suivi/[plan_id]) : uniquement ce qu'un restaurant peut voir.
// Aucune donnée sensible : ni impayés, ni contacts internes, ni notes de dispatch, ni nom complet du technicien.
export type Suivi={planned_id:string,site:string,day:string,debut:string,fin:string,status:string,visit_type:string|null,
client_name:string|null,prenom:string|null,equipment_type:string|null,brand:string|null,location:string|null,part_label:string|null,tier:string|null}
export async function suivi(id:string):Promise<Suivi|null>{
if(!/^PLAN-\d{4}-\d{3,6}$/.test(id))return null
const [r]=await sql`select s.planned_id,s.site,s.scheduled_date::text as day,to_char(s.slot_start,'HH24"h"MI') debut,to_char(s.slot_end,'HH24"h"MI') fin,
 s.status,s.visit_type,coalesce(c.name,s.client_name) client_name,split_part(t.full_name,' ',1) prenom,e.equipment_type,e.brand,e.location,
 p.label part_label,k.tier
from brevane.scheduled_interventions s
left join brevane.clients c on c.client_id=s.client_id
left join brevane.technicians t on t.technician_id=s.technician_id
left join brevane.equipment e on e.equipment_id=s.equipment_id
left join brevane.parts_catalog p on p.part_ref=s.expected_part_ref
left join brevane.contracts k on k.contract_id=e.contract_id and k.status='actif'
where s.planned_id=${id} limit 1`
return r?r as unknown as Suivi:null
}
