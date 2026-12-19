-- 05_priced_views.sql — montant estimé des interventions non facturées (grille tarifaire 2026).
-- Paris : déplacement 79 € + 92 €/h ; Lyon : 69 € + 86 €/h. Main d'œuvre par demi-heure entamée, 1 h minimum.
-- Contrat : déplacement toujours inclus ; main d'œuvre incluse en Confort et Premium ; pièces incluses en Premium.
-- Pièces : parts_used (Paris) sinon références trouvées dans les notes (Lyon), au prix de vente catalogue.

create or replace view brevane.v_unbilled_priced with (security_invoker = true) as
with parts as (
  select u.intervention_id,
         coalesce(sum(pc.sale_price_ht * coalesce(pu.quantity, 1)), 0) as parts_ht
  from brevane.v_unbilled_interventions u
  join brevane.parts_used pu on pu.intervention_id = u.intervention_id
  join brevane.parts_catalog pc on pc.part_ref = pu.part_ref
  group by u.intervention_id
), note_parts as (
  select u.intervention_id, coalesce(sum(pc.sale_price_ht), 0) as parts_ht
  from brevane.v_unbilled_interventions u
  join brevane.interventions i on i.intervention_id = u.intervention_id
  cross join lateral unnest(i.part_refs_in_notes) as r(part_ref)
  join brevane.parts_catalog pc on pc.part_ref = r.part_ref
  where i.outcome = 'resolu'
  group by u.intervention_id
)
select u.*,
       case when u.coverage_tier is not null then 0
            when u.site = 'idf' then 79 else 69 end::numeric(12,2) as travel_ht,
       case when u.coverage_tier in ('Confort','Premium') then 0
            else greatest(1.0, ceil(coalesce(u.on_site_min, 60) / 30.0) / 2.0)
                 * case when u.site = 'idf' then 92 else 86 end end::numeric(12,2) as labour_ht,
       case when u.coverage_tier = 'Premium' then 0
            else coalesce(p.parts_ht, np.parts_ht, 0) end::numeric(12,2) as parts_ht,
       (case when u.coverage_tier is not null then 0 when u.site = 'idf' then 79 else 69 end
        + case when u.coverage_tier in ('Confort','Premium') then 0
               else greatest(1.0, ceil(coalesce(u.on_site_min, 60) / 30.0) / 2.0)
                    * case when u.site = 'idf' then 92 else 86 end end
        + case when u.coverage_tier = 'Premium' then 0 else coalesce(p.parts_ht, np.parts_ht, 0) end
       )::numeric(12,2) as estimated_amount_ht
from brevane.v_unbilled_interventions u
left join parts p on p.intervention_id = u.intervention_id
left join note_parts np on np.intervention_id = u.intervention_id;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on brevane.v_unbilled_priced from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on brevane.v_unbilled_priced from authenticated; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant select on brevane.v_unbilled_priced to service_role; end if;
end $$;
