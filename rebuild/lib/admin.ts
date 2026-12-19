import 'server-only'
import {sql} from './db'
import {TODAY} from './rules'

// Chaque indicateur de l'espace direction = une requête sur la base Brévane, au 01/12/2026.
// Fenêtre « 12 mois » = du 02/12/2025 au 01/12/2026. Aucun chiffre n'est écrit dans le code.

type Scope = 'idf' | 'lyon' | 'groupe'
const by = <T extends {scope: string}>(rows: T[]) => Object.fromEntries(rows.map(r => [r.scope, r])) as Record<Scope, T>
const scopeCol = () => sql`case when grouping(site) = 1 then 'groupe' else site end as scope`

export async function unbilled() {
  return by(await sql<{scope: string; n12: number; eur12: number; n_all: number; eur_all: number; first: string}[]>`
    select ${scopeCol()},
      count(*) filter (where visit_date > ${TODAY}::date - 366)::int as n12,
      coalesce(sum(estimated_amount_ht) filter (where visit_date > ${TODAY}::date - 366), 0)::float8 as eur12,
      count(*)::int as n_all, sum(estimated_amount_ht)::float8 as eur_all, min(visit_date)::text as first
    from brevane.v_unbilled_priced where site is not null group by grouping sets ((site), ())`)
}

export async function warranties() {
  return by(await sql<{scope: string; eligible: number; claimed: number; missed12: number; missed12_eur: number; still_open: number; still_open_eur: number}[]>`
    with wm(brand, months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
    pr as (
      select pu.intervention_id, pu.part_ref, pu.quantity from brevane.parts_used pu
      union
      select i.intervention_id, x.ref, 1 from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
      where i.outcome = 'resolu' and not exists (select 1 from brevane.parts_used p where p.intervention_id = i.intervention_id)
    ),
    el as (
      select i.site, i.visit_date, pc.purchase_price_ht * pr.quantity + 65 as v,
             exists (select 1 from brevane.warranty_claims w where w.intervention_id = i.intervention_id and w.part_ref = pr.part_ref) as claimed
      from pr join brevane.interventions i on i.intervention_id = pr.intervention_id
      join brevane.equipment e on e.equipment_id = i.equipment_id
      join wm on wm.brand = e.brand
      join brevane.parts_catalog pc on pc.part_ref = pr.part_ref
      where i.status = 'terminee' and pc.brand = e.brand
        and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
        and i.visit_date >= e.commissioned_on and i.visit_date <= e.commissioned_on + make_interval(months => wm.months)
        and i.visit_date <= ${TODAY}::date
    )
    select ${scopeCol()}, count(*)::int as eligible, count(*) filter (where claimed)::int as claimed,
      count(*) filter (where not claimed and visit_date <= ${TODAY}::date - 60 and visit_date > ${TODAY}::date - 366)::int as missed12,
      coalesce(sum(v) filter (where not claimed and visit_date <= ${TODAY}::date - 60 and visit_date > ${TODAY}::date - 366), 0)::float8 as missed12_eur,
      count(*) filter (where not claimed and visit_date > ${TODAY}::date - 60)::int as still_open,
      coalesce(sum(v) filter (where not claimed and visit_date > ${TODAY}::date - 60), 0)::float8 as still_open_eur
    from el group by grouping sets ((site), ())`)
}

// Vitesse d'envoi des devis : taux de signature selon le délai entre demande et envoi (devis tranchés : signés, refusés, sans réponse).
export async function quotes() {
  const buckets = await sql<{bucket: string; n: number; won: number; win: number; no_reply: number}[]>`
    select case when sent_on - requested_on <= 2 then '≤ 2 jours' when sent_on - requested_on <= 7 then '3 à 7 jours' else 'plus de 7 jours' end as bucket,
      count(*)::int as n, count(*) filter (where status = 'accepte')::int as won,
      (100.0 * count(*) filter (where status = 'accepte') / count(*))::float8 as win,
      (100.0 * count(*) filter (where status = 'sans_reponse') / count(*))::float8 as no_reply
    from brevane.quotes where sent_on is not null and status in ('accepte','refuse','sans_reponse')
    group by 1 order by min(sent_on - requested_on)`
  const [y] = await sql<{n12: number; win12: number; avg_won_ht: number; avg_delay: number; fast_share: number; from_visit_win: number; other_win: number; no_reply12: number; no_reply12_ht: number; visit_n12: number; visit_avg_won_ht: number}[]>`
    select count(*)::int as n12,
      (100.0 * count(*) filter (where status = 'accepte') / count(*))::float8 as win12,
      (avg(amount_ht) filter (where status = 'accepte'))::float8 as avg_won_ht,
      avg(sent_on - requested_on)::float8 as avg_delay,
      (100.0 * count(*) filter (where sent_on - requested_on <= 2) / count(*))::float8 as fast_share,
      (100.0 * count(*) filter (where status = 'accepte' and lead_source = 'intervention') / nullif(count(*) filter (where lead_source = 'intervention'), 0))::float8 as from_visit_win,
      (100.0 * count(*) filter (where status = 'accepte' and lead_source <> 'intervention') / nullif(count(*) filter (where lead_source <> 'intervention'), 0))::float8 as other_win,
      count(*) filter (where lead_source = 'intervention')::int as visit_n12,
      (avg(amount_ht) filter (where status = 'accepte' and lead_source = 'intervention'))::float8 as visit_avg_won_ht,
      count(*) filter (where status = 'sans_reponse')::int as no_reply12,
      coalesce(sum(amount_ht) filter (where status = 'sans_reponse'), 0)::float8 as no_reply12_ht
    from brevane.quotes
    where sent_on is not null and status in ('accepte','refuse','sans_reponse') and sent_on > ${TODAY}::date - 366`
  return {buckets, ...y}
}

export async function renewals() {
  return by(await sql<{scope: string; renewed12: number; expired12: number; expired12_eur: number; rate12: number; due60: number; due60_eur: number}[]>`
    with x as (
      select site, status, last_renewal_date, end_date, annual_price_ht,
        (start_date + make_interval(years => greatest(1, ceil(extract(epoch from age(${TODAY}::date, start_date)) / 31557600.0)::int)))::date as next_anniv
      from brevane.contracts where renewal_type = 'expresse'
    )
    select ${scopeCol()},
      count(*) filter (where status = 'actif' and last_renewal_date > ${TODAY}::date - 366)::int as renewed12,
      count(*) filter (where status = 'échu non renouvelé' and end_date > ${TODAY}::date - 366 and end_date <= ${TODAY}::date)::int as expired12,
      coalesce(sum(annual_price_ht) filter (where status = 'échu non renouvelé' and end_date > ${TODAY}::date - 366 and end_date <= ${TODAY}::date), 0)::float8 as expired12_eur,
      (100.0 * count(*) filter (where status = 'actif' and last_renewal_date > ${TODAY}::date - 366)
        / nullif(count(*) filter (where (status = 'actif' and last_renewal_date > ${TODAY}::date - 366) or (status = 'échu non renouvelé' and end_date > ${TODAY}::date - 366 and end_date <= ${TODAY}::date)), 0))::float8 as rate12,
      count(*) filter (where status = 'actif' and next_anniv <= ${TODAY}::date + 60)::int as due60,
      coalesce(sum(annual_price_ht) filter (where status = 'actif' and next_anniv <= ${TODAY}::date + 60), 0)::float8 as due60_eur
    from x group by grouping sets ((site), ())`)
}

export async function fgas() {
  return by(await sql<{scope: string; clients: number; machines: number; annual_eur: number}[]>`
    with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
    m as (
      select e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t
      from brevane.equipment e join gwp g using (refrigerant)
      left join brevane.contracts k on k.contract_id = e.contract_id
      where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
        and (e.last_leak_check_on is null or e.last_leak_check_on <
             ${TODAY}::date - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
    )
    select ${scopeCol()}, count(distinct client_id)::int as clients, count(*)::int as machines,
      sum(case when site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end)::float8 as annual_eur
    from m group by grouping sets ((site), ())`)
}

export async function conversions() {
  return by(await sql<{scope: string; clients: number; potential_eur: number}[]>`
    with b as (
      select i.site, i.client_id, count(*) as n from brevane.v_interventions_enriched i
      where i.visit_type = 'depannage' and i.status <> 'annulee' and i.coverage_tier is null
        and i.visit_date > ${TODAY}::date - 366 and i.visit_date <= ${TODAY}::date
      group by i.site, i.client_id having count(*) >= 3
    ), p as (
      select b.site, b.client_id, 480 + 60 * greatest(1, (select count(*) from brevane.equipment e where e.client_id = b.client_id)) as eur from b
    )
    select ${scopeCol()}, count(*)::int as clients, sum(eur)::float8 as potential_eur from p group by grouping sets ((site), ())`)
}

export async function cash() {
  return by(await sql<{scope: string; overdue_count: number; overdue_ttc: number; open_ttc: number; over_1y_ttc: number; small_count: number; small_ttc: number}[]>`
    select ${scopeCol()},
      count(*) filter (where days_overdue > 0)::int as overdue_count,
      coalesce(sum(amount_ttc) filter (where days_overdue > 0), 0)::float8 as overdue_ttc,
      sum(amount_ttc)::float8 as open_ttc,
      coalesce(sum(amount_ttc) filter (where days_overdue > 365), 0)::float8 as over_1y_ttc,
      count(*) filter (where days_overdue > 0 and amount_ttc < 500)::int as small_count,
      coalesce(sum(amount_ttc) filter (where days_overdue > 0 and amount_ttc < 500), 0)::float8 as small_ttc
    from brevane.v_receivables where site is not null group by grouping sets ((site), ())`)
}

// Capacité libérée sans toucher aux effectifs : appels « où en est mon intervention ? » décrochés sur 12 mois.
export async function calls() {
  const [r] = await sql<{answered12: number; tracking12: number; tracking_hours: number; missed_monday: number; missed_rest: number}[]>`
    select count(*) filter (where answered)::int as answered12,
      count(*) filter (where answered and reason = 'suivi_intervention')::int as tracking12,
      (coalesce(sum(duration_s + wait_s) filter (where answered and reason = 'suivi_intervention'), 0) / 3600.0)::float8 as tracking_hours,
      (100.0 * count(*) filter (where not answered and extract(isodow from started_at at time zone 'Europe/Paris') = 1 and extract(hour from started_at at time zone 'Europe/Paris') in (8, 9))
        / nullif(count(*) filter (where extract(isodow from started_at at time zone 'Europe/Paris') = 1 and extract(hour from started_at at time zone 'Europe/Paris') in (8, 9)), 0))::float8 as missed_monday,
      (100.0 * count(*) filter (where not answered and not (extract(isodow from started_at at time zone 'Europe/Paris') = 1 and extract(hour from started_at at time zone 'Europe/Paris') in (8, 9)))
        / nullif(count(*) filter (where not (extract(isodow from started_at at time zone 'Europe/Paris') = 1 and extract(hour from started_at at time zone 'Europe/Paris') in (8, 9))), 0))::float8 as missed_rest
    from brevane.calls where started_at >= (${TODAY}::date - 365)::timestamp at time zone 'Europe/Paris' and started_at < (${TODAY}::date + 1)::timestamp at time zone 'Europe/Paris'`
  return r
}

export async function field() {
  return by(await sql<{scope: string; ftfr12: number; returns12: number; part_missing12: number; techs: number}[]>`
    select ${scopeCol()},
      (100.0 * count(*) filter (where visit_type = 'depannage' and status = 'terminee' and outcome = 'resolu')
        / nullif(count(*) filter (where visit_type = 'depannage' and status = 'terminee'), 0))::float8 as ftfr12,
      count(*) filter (where visit_type = 'revisite' and status <> 'annulee')::int as returns12,
      count(*) filter (where outcome = 'piece_a_commander')::int as part_missing12,
      count(distinct technician_id)::int as techs
    from brevane.interventions
    where visit_date > ${TODAY}::date - 366 and visit_date <= ${TODAY}::date
    group by grouping sets ((site), ())`)
}

export async function all() {
  // Requêtes en série : le pooler Supabase (mode transaction) supporte mal plusieurs requêtes empilées sur une connexion.
  const unbilledR = await unbilled(), warrantiesR = await warranties(), quotesR = await quotes(), renewalsR = await renewals(), fgasR = await fgas()
  const conversionsR = await conversions(), cashR = await cash(), callsR = await calls(), fieldR = await field()
  return {unbilled: unbilledR, warranties: warrantiesR, quotes: quotesR, renewals: renewalsR, fgas: fgasR, conversions: conversionsR, cash: cashR, calls: callsR, field: fieldR}
}
