import 'server-only'
import {unstable_cache} from 'next/cache'
import {sql} from '../db'
import {business} from '../config/business'
// Espace Admin (/admin) : courbes mensuelles des pertes d'argent de Brévane, au 1er décembre 2026.
// Chaque requête renvoie Paris, Lyon et Groupe (grouping sets) : le filtre de site choisit la série côté serveur.
// Le texte de chaque requête est affiché tel quel sous son graphique (« Source »).
export const ADMIN_SQL={
unbilled:`-- Non facturé : visites facturables (règles 2026) jamais facturées 6 semaines après, par mois de visite
-- (visites ≤ 20/10/2026 ; même règle que la vue v_unbilled_interventions)
with v as (select ie.site,ie.visit_date,ie.status,ie.visit_type,ie.coverage_tier,
  (exists(select 1 from brevane.parts_used p where p.intervention_id=ie.intervention_id)
   or (cardinality(ie.part_refs_in_notes)>0 and ie.outcome='resolu')) has_parts
 from brevane.v_interventions_enriched ie
 where ie.status in ('terminee','client_absent') and ie.visit_type in ('depannage','revisite','controle_etancheite')
   and ie.visit_date<=date '2026-12-01'-42),
b as (select site,date_trunc('month',visit_date)::date m,count(*) n from v
 where case when coverage_tier is null then true when status='client_absent' then false
  when visit_type='controle_etancheite' then false when coverage_tier='Premium' then false
  when coverage_tier='Essentiel' and visit_type='depannage' then true else has_parts end group by 1,2),
u as (select site,date_trunc('month',visit_date)::date m,count(*) n,sum(estimated_amount_ht) eur
 from brevane.v_unbilled_priced group by 1,2)
select coalesce(b.site,'groupe') scope,b.m::text m,sum(b.n)::int billable,coalesce(sum(u.n),0)::int unbilled,
 coalesce(sum(u.eur),0)::float8 eur
from b left join u using(site,m) group by grouping sets((b.site,b.m),(b.m)) order by 1,2`,
quotes:`-- Devis : délai demande → envoi et taux d'acceptation (devis ayant reçu une réponse ou expirés), par mois de demande
select coalesce(site,'groupe') scope,date_trunc('month',requested_on)::date::text m,
 avg(sent_on-requested_on)::float8 delay,
 avg((status='accepte')::int) filter(where status in ('accepte','refuse','sans_reponse'))::float8 accept,
 count(*) filter(where status in ('accepte','refuse','sans_reponse'))::int answered,
 count(*)::int n,coalesce(sum(amount_ht) filter(where sent_on is null),0)::float8 unsent
from brevane.quotes where requested_on<date '2026-12-01'
group by grouping sets((site,2),(2)) order by 1,2`,
warranty:`-- Garanties : remplacements de pièces sous garantie fabricant (règle § 5.4) et part réclamée, par mois de visite
with wm(brand,months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
pr as (select pu.intervention_id,pu.part_ref,pu.quantity from brevane.parts_used pu
 union select i.intervention_id,x.ref,1 from brevane.interventions i,unnest(i.part_refs_in_notes) x(ref)
 where i.outcome='resolu' and not exists(select 1 from brevane.parts_used p where p.intervention_id=i.intervention_id)),
el as (select i.site,date_trunc('month',i.visit_date)::date m,pc.purchase_price_ht*pr.quantity+65 v,
 exists(select 1 from brevane.warranty_claims w where w.intervention_id=i.intervention_id and w.part_ref=pr.part_ref) claimed
 from pr join brevane.interventions i on i.intervention_id=pr.intervention_id
 join brevane.equipment e on e.equipment_id=i.equipment_id join wm on wm.brand=e.brand
 join brevane.parts_catalog pc on pc.part_ref=pr.part_ref
 where i.status='terminee' and pc.brand=e.brand and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
   and i.visit_date>=e.commissioned_on and i.visit_date<=e.commissioned_on+make_interval(months=>wm.months)
   and i.visit_date<=date '2026-12-01')
select coalesce(site,'groupe') scope,m::text m,count(*)::int eligible,count(*) filter(where claimed)::int claimed,
 coalesce(sum(v) filter(where not claimed),0)::float8 unclaimed_eur
from el group by grouping sets((site,m),(m)) order by 1,2`,
renewal:`-- Renouvellements exprès : chaque anniversaire de contrat est un renouvellement (contrat encore actif ensuite),
-- chaque date de fin d'un contrat échu est une perte ; par trimestre, janvier 2025 → novembre 2026
with c as (select site,start_date,status,end_date from brevane.contracts where renewal_type='expresse'),
ev as (select site,a::date d,true renewed from c,
   generate_series(start_date+interval '1 year',coalesce(end_date-1,date '2026-12-01'),interval '1 year') a
 union all select site,end_date,false from c where status<>'actif' and end_date is not null)
select coalesce(site,'groupe') scope,date_trunc('quarter',d)::date::text q,
 count(*) filter(where renewed)::int renewed,count(*) filter(where not renewed)::int lost
from ev where d>=date '2025-01-01' and d<date '2026-12-01' group by grouping sets((site,2),(2)) order by 1,2`,
receivables:`-- Impayés : encours échu TTC et DSO (encours ouvert / ventes TTC des 90 jours × 90) en fin de mois
-- (factures postérieures à l'export exclues)
with m as (select (d+interval '1 month'-interval '1 day')::date eom,d::date m
  from generate_series(date '2025-03-01',date '2026-11-01',interval '1 month') d),
f as (select site,invoice_date,due_date,paid_date,amount_ttc from brevane.invoices where not coalesce(after_export_date,false))
select coalesce(f.site,'groupe') scope,m.m::text m,
 coalesce(sum(f.amount_ttc) filter(where f.due_date<m.eom and (f.paid_date is null or f.paid_date>m.eom)),0)::float8 overdue,
 coalesce(sum(f.amount_ttc) filter(where f.due_date<m.eom-365 and (f.paid_date is null or f.paid_date>m.eom)),0)::float8 over1y,
 coalesce(sum(f.amount_ttc) filter(where f.paid_date is null or f.paid_date>m.eom),0)::float8 open,
 coalesce(sum(f.amount_ttc) filter(where f.invoice_date>m.eom-90),0)::float8 sales90
from m join f on f.invoice_date<=m.eom group by grouping sets((f.site,m.m),(m.m)) order by 1,2`,
agents:`-- Ce que Sentinel rapporte : actions préparées par les agents, montants préparés et validés par un salarié
select coalesce(site,'groupe') scope,agent,count(*)::int n,count(*) filter(where status='validee')::int validated,
 coalesce(sum(amount_eur),0)::float8 prepared_eur,
 coalesce(sum(amount_eur) filter(where status='validee'),0)::float8 validated_eur,
 min(created_at)::date::text since
from brevane.agent_actions group by grouping sets((site,agent),(agent)) order by 1,4 desc`,
}

type Row=Record<string,unknown>
const pick=<T,>(rows:Row[],s:string|null,f:(r:Row)=>T)=>rows.filter(r=>r.scope===(s??'groupe')).map(f)
const all=(rows:Row[],f:(r:Row)=>number)=>({groupe:0,idf:0,lyon:0,...Object.fromEntries(['groupe','idf','lyon'].map(k=>[k,rows.filter(r=>r.scope===k).reduce((v,r)=>v+f(r),0)]))}) as Record<'groupe'|'idf'|'lyon',number>

const history=unstable_cache(async()=>{
const keys=['unbilled','quotes','warranty','renewal','receivables'] as const
const res=await Promise.all(keys.map(k=>sql.unsafe(ADMIN_SQL[k])))
return Object.fromEntries(keys.map((k,i)=>[k,Array.from(res[i],r=>({...r}) as Row)])) as unknown as Record<typeof keys[number],Row[]>
},['admin-history'],{revalidate:3600})

export async function admin(s:string|null){
const [h,agentRows]=await Promise.all([history(),sql.unsafe(ADMIN_SQL.agents)])
const num=(r:Row,k:string)=>Number(r[k]??0)
// 1. Non facturé
const unbilled=pick(h.unbilled,s,r=>({m:String(r.m),billable:num(r,'billable'),unbilled:num(r,'unbilled'),eur:num(r,'eur')}))
// 2. Devis
const quotes=pick(h.quotes,s,r=>({m:String(r.m),delay:r.delay==null?null:num(r,'delay'),accept:r.accept==null?null:num(r,'accept')*100,answered:num(r,'answered'),n:num(r,'n'),unsent:num(r,'unsent')}))
// 3. Garanties
const warranty=pick(h.warranty,s,r=>({m:String(r.m),eligible:num(r,'eligible'),claimed:num(r,'claimed'),eur:num(r,'unclaimed_eur')}))
// 4. Renouvellements
const renewal=pick(h.renewal,s,r=>({q:String(r.q),renewed:num(r,'renewed'),lost:num(r,'lost')}))
// 5. Impayés
const receivables=pick(h.receivables,s,r=>({m:String(r.m),overdue:num(r,'overdue'),over1y:num(r,'over1y'),open:num(r,'open'),dso:num(r,'sales90')?num(r,'open')/num(r,'sales90')*90:0}))
// Par site (12 derniers mois) pour les sous-titres
const last12=(m:string)=>m>='2025-12-01'
const unbilledBySite={u:all(h.unbilled.filter(r=>last12(String(r.m))),r=>num(r,'unbilled')),b:all(h.unbilled.filter(r=>last12(String(r.m))),r=>num(r,'billable'))}
const last12w=(m:string)=>m>='2025-12-01'
const warrantyBySite={c:all(h.warranty.filter(r=>last12w(String(r.m))),r=>num(r,'claimed')),e:all(h.warranty.filter(r=>last12w(String(r.m))),r=>num(r,'eligible'))}
const lastDso=Object.fromEntries(['groupe','idf','lyon'].map(k=>{const r=h.receivables.filter(x=>x.scope===k).at(-1);return [k,r&&num(r,'sales90')?num(r,'open')/num(r,'sales90')*90:0]}))
// 6. Ce que Sentinel rapporte
const agents=pick(Array.from(agentRows,r=>({...r})),s,r=>({agent:String(r.agent),n:num(r,'n'),validated:num(r,'validated'),prepared:num(r,'prepared_eur'),secured:num(r,'validated_eur'),since:String(r.since),hours:num(r,'n')*(business.minutes[String(r.agent)]??0)/60}))
return {unbilled,quotes,warranty,renewal,receivables,unbilledBySite,warrantyBySite,lastDso,agents}}
export type Admin=Awaited<ReturnType<typeof admin>>
