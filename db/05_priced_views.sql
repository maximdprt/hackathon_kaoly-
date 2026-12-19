-- 05_priced_views.sql — montant estimé (HT) des interventions non facturées, grille tarifaire 2026.
-- Même formule que docs/spec/02-data-contract.md § 2.1 (validée : estimation / facture réelle = 1,00 à Paris, 0,93 à Lyon).
-- Paris : déplacement 79 €, 92 €/h, contrôle d'étanchéité 145 € ; Lyon : 69 €, 86 €/h, 135 €.
-- Main d'œuvre par demi-heure entamée, 1 h minimum. Retour : déplacement jamais refacturé.

drop view if exists brevane.v_unbilled_priced;
create view brevane.v_unbilled_priced with (security_invoker = true) as
with rate(site, travel, labour_h, fgas_check) as (
  values ('idf', 79::numeric, 92::numeric, 145::numeric), ('lyon', 69, 86, 135)
),
p as (
  select u.*, r.travel, r.fgas_check,
    r.labour_h * greatest(1, ceil(coalesce(u.on_site_min, 60) / 30.0) / 2) as labour_eur,
    coalesce(
      (select sum(pu.quantity * pc.sale_price_ht) from brevane.parts_used pu
         join brevane.parts_catalog pc on pc.part_ref = pu.part_ref where pu.intervention_id = u.intervention_id),
      case when u.outcome = 'resolu' then (select sum(pc.sale_price_ht) from unnest(i.part_refs_in_notes) x(ref)
         join brevane.parts_catalog pc on pc.part_ref = x.ref) end, 0) as parts_eur
  from brevane.v_unbilled_interventions u
  join brevane.interventions i using (intervention_id)
  join rate r on r.site = u.site
)
select p.*,
  (case
    when status = 'client_absent' then case when coverage_tier is null and visit_type = 'depannage' then travel else 0 end
    when visit_type = 'depannage' then case when coverage_tier is null then travel + labour_eur + parts_eur
                                            when coverage_tier = 'Essentiel' then labour_eur + parts_eur
                                            when coverage_tier = 'Confort' then parts_eur else 0 end
    when visit_type = 'revisite' then case when coverage_tier is null then labour_eur + parts_eur
                                           when coverage_tier in ('Essentiel','Confort') then parts_eur else 0 end
    when visit_type = 'controle_etancheite' then case when coverage_tier is null then fgas_check else 0 end
    else 0 end)::numeric(12,2) as estimated_amount_ht
from p;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then revoke all on brevane.v_unbilled_priced from anon; end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then revoke all on brevane.v_unbilled_priced from authenticated; end if;
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant select on brevane.v_unbilled_priced to service_role; end if;
end $$;
