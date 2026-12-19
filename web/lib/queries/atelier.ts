import 'server-only'
import {sql} from '../db'
import {actions} from './actions'

// Date de référence des données et fenêtres d'analyse (cf. docs/spec/08-team-brief.md)
export const REF='2026-12-01'
// Seuil d'engagement sans accord de l'administrateur judiciaire (docs/concurrents.md, spec 4)
export const SEUIL_EUR=10000

// Libellés des familles de pièces (catalogue parts_catalog.family)
export const FAMILY:Record<string,string>={
REGUL:'Cartes de régulation',ELECV:'Électrovannes',COMP:'Compresseurs',POMPE:'Pompes de vidange',VEVAP:'Ventilateurs d’évaporateur',
VCOND:'Ventilateurs de condenseur',JOINT:'Joints de porte',CONTA:'Contacteurs et relais',FLUID:'Fluide frigorigène',GENVA:'Générateurs de vapeur',
RESIS:'Résistances de dégivrage',SONDE:'Sondes de température',SURCH:'Surchauffeurs',CONDO:'Condensateurs de démarrage',MOTEX:'Moteurs d’extraction',
BRAS:'Bras de lavage',FILTR:'Filtres déshydrateurs',CHARN:'Charnières',DETEN:'Détendeurs',THERM:'Thermostats'}
export const family=(f:string)=>FAMILY[f]??f

export const atelierQueries={
blocked:`-- Interventions en attente de pièce et source possible le jour prévu
select s.planned_id, s.expected_part_ref,
  (select sum(quantity) from brevane.warehouse_stock w where w.site=s.site and w.part_ref=s.expected_part_ref and w.quantity>0) as magasin,
  (select jsonb_agg(jsonb_build_object('tech',t.full_name,'qte',v.quantity)) from brevane.van_stock v
     join brevane.technician_roster r on r.technician_id=v.technician_id and r.roster_date=s.scheduled_date and r.status='travail'
     join brevane.technicians t on t.technician_id=v.technician_id
   where v.site=s.site and v.part_ref=s.expected_part_ref and v.quantity>0 and v.technician_id is distinct from s.technician_id) as camions
from brevane.scheduled_interventions s
where s.status='en_attente_piece'`,
returns:`-- Pièces qui causent un retour (visites « pièce à commander », 12 derniers mois) vs kit camion 2019
with kit as (select distinct site,part_ref from brevane.van_stock where kit_target_quantity>0),
r as (select i.site,p.part_ref from brevane.interventions i cross join unnest(i.part_refs_in_notes) p(part_ref)
      where i.outcome='piece_a_commander' and i.visit_date>date '2026-12-01'-365 and i.visit_date<=date '2026-12-01')
select r.site,c.family,count(*) retours,count(*) filter(where k.part_ref is null) hors_kit
from r join brevane.parts_catalog c using(part_ref) left join kit k on k.site=r.site and k.part_ref=r.part_ref group by 1,2`,
kit:`-- Compléter les camions : 1 pièce par camion, références hors kit classées par retours évités par euro, sous le seuil
with kit as (...), r as (...),
refs as (select site,part_ref,count(*) retours from r where not exists(kit) group by 1,2),
vans as (select site,count(distinct technician_id) camions from brevane.van_stock group by site)
select ..., purchase_price_ht*camions cout, sum(cout) over(order by retours/cout desc) cumul where cumul<=10000`,
firstPass:`-- Bonne pièce au premier passage : dépannages qui demandaient une pièce, part posée dès la 1re visite
select count(*) filter(where outcome='resolu' and cardinality(part_refs_in_notes)>0) posees,
       count(*) filter(where outcome='piece_a_commander') a_commander
from brevane.interventions where visit_type='depannage' and visit_date>date '2026-12-01'-365 and visit_date<=date '2026-12-01'`,
repeat:`-- Machines en panne répétée : ≥ 3 dépannages en 6 mois
select equipment_id,count(*) depannages,count(distinct technician_id) techniciens,max(visit_date) derniere
from brevane.interventions where visit_type='depannage' and equipment_id is not null
  and visit_date>date '2026-12-01'-182 and visit_date<=date '2026-12-01'
group by equipment_id having count(*)>=3`,
}

export async function blocked(site:string|null){
const rows=await sql`select s.planned_id,s.site,s.scheduled_date::text as sched_day,s.slot_start,s.client_id,s.client_name,s.equipment_id,s.technician_id,t.full_name tech_name,s.expected_part_ref,c.label part_label,c.purchase_price_ht,
 (select sum(quantity) from brevane.warehouse_stock w where w.site=s.site and w.part_ref=s.expected_part_ref and w.quantity>0) magasin,
 (select jsonb_agg(jsonb_build_object('tech',tt.full_name,'qte',v.quantity) order by v.quantity desc) from brevane.van_stock v
   join brevane.technician_roster r on r.technician_id=v.technician_id and r.roster_date=s.scheduled_date and r.status='travail'
   join brevane.technicians tt on tt.technician_id=v.technician_id
  where v.site=s.site and v.part_ref=s.expected_part_ref and v.quantity>0 and v.technician_id is distinct from s.technician_id) camions
from brevane.scheduled_interventions s left join brevane.technicians t on t.technician_id=s.technician_id left join brevane.parts_catalog c on c.part_ref=s.expected_part_ref
where s.status='en_attente_piece' and (${site}::text is null or s.site=${site})
order by s.scheduled_date,s.slot_start,s.planned_id`
return Array.from(rows,(r):Record<string,any>&{magasin:number,camions:{tech:string,qte:number}[]}=>({...r,magasin:r.magasin==null?0:Number(r.magasin),camions:(r.camions??[]) as {tech:string,qte:number}[]}))
}

export async function returns(site:string|null){
const rows=await sql`with kit as (select distinct site,part_ref from brevane.van_stock where kit_target_quantity>0),
r as (select i.site,p.part_ref from brevane.interventions i cross join unnest(i.part_refs_in_notes) p(part_ref)
 where i.outcome='piece_a_commander' and i.visit_date>date '2026-12-01'-365 and i.visit_date<=date '2026-12-01' and (${site}::text is null or i.site=${site}))
select c.family,count(*)::int retours,count(*) filter(where k.part_ref is null)::int hors_kit
from r join brevane.parts_catalog c using(part_ref) left join kit k on k.site=r.site and k.part_ref=r.part_ref
group by 1 order by 2 desc`
const list=Array.from(rows,r=>({family:String(r.family),retours:Number(r.retours),hors_kit:Number(r.hors_kit)}))
const total=list.reduce((a,r)=>a+r.retours,0),outside=list.reduce((a,r)=>a+r.hors_kit,0)
return {list,total,outside}
}

// Sélection gloutonne sous le seuil : les références hors kit qui évitent le plus de retours par euro
export async function kitPlan(site:string|null){
const rows=await sql`with kit as (select distinct site,part_ref from brevane.van_stock where kit_target_quantity>0),
r as (select i.site,p.part_ref from brevane.interventions i cross join unnest(i.part_refs_in_notes) p(part_ref)
 where i.outcome='piece_a_commander' and i.visit_date>date '2026-12-01'-365 and i.visit_date<=date '2026-12-01' and (${site}::text is null or i.site=${site})),
refs as (select r.site,r.part_ref,count(*)::int retours from r where not exists(select 1 from kit k where k.site=r.site and k.part_ref=r.part_ref) group by 1,2),
vans as (select site,count(distinct technician_id)::int camions from brevane.van_stock group by site),
c as (select refs.*,v.camions,p.label,p.family,p.purchase_price_ht,p.purchase_price_ht*v.camions cout from refs join vans v using(site) join brevane.parts_catalog p using(part_ref) where p.purchase_price_ht>0)
select *,sum(cout) over(order by retours/cout desc,part_ref,site rows unbounded preceding) cumul from c order by retours/cout desc,part_ref,site`
const all=Array.from(rows,r=>({site:String(r.site),part_ref:String(r.part_ref),label:String(r.label),family:String(r.family),retours:Number(r.retours),camions:Number(r.camions),cout:Number(r.cout),cumul:Number(r.cumul)}))
const picked=all.filter(r=>r.cumul<=SEUIL_EUR)
const cost=picked.reduce((a,r)=>a+r.cout,0),avoided=picked.reduce((a,r)=>a+r.retours,0)
const vans=new Map(all.map(r=>[r.site,r.camions]))
return {picked,cost,avoided,vans:[...vans.values()].reduce((a,b)=>a+b,0),under:cost<=SEUIL_EUR}
}

export async function firstPass(site:string|null){
const [r]=await sql`select count(*) filter(where outcome='resolu' and cardinality(part_refs_in_notes)>0)::int posees,count(*) filter(where outcome='piece_a_commander')::int a_commander
from brevane.interventions where visit_type='depannage' and visit_date>date '2026-12-01'-365 and visit_date<=date '2026-12-01' and (${site}::text is null or site=${site})`
const posees=Number(r.posees),manquees=Number(r.a_commander),base=posees+manquees
return {posees,manquees,base,rate:base?posees/base:null}
}

export async function repeated(site:string|null){
const rows=await sql`with d as (select equipment_id,count(*)::int depannages,count(distinct coalesce(technician_id,technician_raw))::int techniciens,max(visit_date)::text derniere,min(visit_date)::text premiere
 from brevane.interventions where visit_type='depannage' and equipment_id is not null and visit_date>date '2026-12-01'-182 and visit_date<=date '2026-12-01' and (${site}::text is null or site=${site})
 group by equipment_id having count(*)>=3)
select d.*,e.equipment_type,e.brand,e.model,e.site,e.client_id,c.name client_name,ct.tier,count(*) over()::int total
from d join brevane.equipment e using(equipment_id) left join brevane.clients c on c.client_id=e.client_id left join brevane.contracts ct on ct.contract_id=e.contract_id and ct.status='actif'
order by d.depannages desc,d.derniere desc limit 200`
return Array.from(rows,r=>({...r}) as Record<string,any>)
}

export async function agentQueue(site:string|null){
const lists=await Promise.all(['pieces','kit_camion','pannes_repetees'].map(agent=>actions({site,agent,status:'en_attente',limit:6})))
return lists.flat()
}
