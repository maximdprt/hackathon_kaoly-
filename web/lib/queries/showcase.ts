import 'server-only'
import {sql} from '../db'
import {technician} from './mobile'
// Vitrine /app : pour chaque technicien de démo, l'intervention la plus parlante de sa semaine et quelques faits réels
// qui étayent les bénéfices affichés (aucun chiffre en dur). Date de référence : 2026-12-01.
export type ShowTech={id:string,first:string,name:string,site:string,planned_id:string,day:string,client:string,pannes:number,missing:number,parts:number,suivi:number}
export async function showTech(id:string,prefer:string|null=null):Promise<ShowTech|null>{
const t=await technician(id);if(!t)return null
const [[j],[p],[c]]=await Promise.all([
sql`select s.planned_id,s.scheduled_date::text as day,coalesce(cl.name,s.client_name) client,
 (select count(*) from brevane.interventions i where i.equipment_id=s.equipment_id and i.visit_type='depannage'
   and i.visit_date>date '2026-12-01'-182 and i.visit_date<=date '2026-12-01')::int pannes
from brevane.scheduled_interventions s left join brevane.clients cl on cl.client_id=s.client_id
where s.technician_id=${id} order by (s.planned_id=${prefer ?? ''}) desc,pannes desc,s.scheduled_date,s.slot_start limit 1`,
// Pièces attendues sur ses interventions de la semaine, et celles absentes de son camion
sql`select count(*)::int parts,count(*) filter(where coalesce((select sum(quantity) from brevane.van_stock v where v.technician_id=s.technician_id and v.part_ref=s.expected_part_ref),0)<=0)::int missing
from brevane.scheduled_interventions s where s.technician_id=${id} and s.expected_part_ref is not null`,
// Appels « où est le technicien ? » reçus par le bureau de son agence sur 12 mois
sql`select count(*)::int n from brevane.calls where reason='suivi_intervention' and site=${t.site} and started_at>date '2026-12-01'-365 and started_at<date '2026-12-01'+1`])
if(!j)return null
return {id,first:String(t.full_name).split(' ')[0],name:t.full_name,site:t.site,planned_id:j.planned_id,day:j.day,client:j.client,pannes:Number(j.pannes),
missing:Number(p?.missing??0),parts:Number(p?.parts??0),suivi:Number(c?.n??0)}}
