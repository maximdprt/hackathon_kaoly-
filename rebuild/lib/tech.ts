import 'server-only'
import {sql} from './db'
import {TODAY} from './rules'

export type Tech = {technician_id: string; full_name: string; initials: string; site: 'idf' | 'lyon'; job_title: string; tech_level: string | null; initials_ambiguous: boolean | null; roster_status: string | null; on_call: boolean | null; planned_week: number}

export async function techs(): Promise<Tech[]> {
  return sql<Tech[]>`
    select t.technician_id, t.full_name, t.initials, t.site, t.job_title, t.tech_level, t.initials_ambiguous,
           r.status as roster_status, r.on_call,
           (select count(*) from brevane.scheduled_interventions s where s.technician_id = t.technician_id)::int as planned_week
    from brevane.technicians t
    left join brevane.technician_roster r on r.technician_id = t.technician_id and r.roster_date = ${TODAY}::date
    where (t.left_on is null or t.left_on > ${TODAY}::date)
      and exists (select 1 from brevane.scheduled_interventions s where s.technician_id = t.technician_id)
    order by t.site, t.full_name`
}

export async function tech(id: string): Promise<Tech | undefined> {
  return (await techs()).find(t => t.technician_id === id)
}

export type Visit = {
  planned_id: string; scheduled_date: string; slot_start: string; slot_end: string; status: string; visit_type: string; priority: string | null
  client_id: string; client_name: string; address: string | null; postal_code: string | null; city: string | null; phone: string | null; contact_name: string | null; email: string | null
  segment: string | null; site: 'idf' | 'lyon'
  equipment_id: string | null; equipment_type: string | null; brand: string | null; model: string | null; serial_number: string | null
  refrigerant: string | null; charge_kg: number | null; location: string | null; commissioned_on: string | null; last_leak_check_on: string | null
  contract_id: string | null; contract_tier: string | null; under_contract: boolean
  expected_part_ref: string | null; expected_part_label: string | null; expected_part_price: number | null; expected_part_family: string | null
  origin_intervention_id: string | null; dispatch_notes: string | null; technician_id: string
  van_qty: number | null; warehouse_qty: number | null; warehouse: string | null
  last_visits: {intervention_id: string; visit_date: string; visit_type: string; outcome: string | null; technician_raw: string | null; notes: string | null; on_site_min: number | null}[] | null
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const visitSelect = (where: any) => sql<Visit[]>`
  select s.planned_id, s.scheduled_date::text, s.slot_start::text, s.slot_end::text, s.status, s.visit_type, s.priority, s.technician_id,
         s.client_id, coalesce(c.name, s.client_name) as client_name, c.address, c.postal_code, c.city, c.phone, c.contact_name, c.email, c.segment,
         coalesce(s.site, c.site) as site,
         s.equipment_id, e.equipment_type, e.brand, e.model, e.serial_number, e.refrigerant, e.charge_kg::float8 as charge_kg, e.location,
         e.commissioned_on::text, e.last_leak_check_on::text,
         k.contract_id, k.tier as contract_tier, (k.status is not distinct from 'actif') as under_contract,
         s.expected_part_ref, pc.label as expected_part_label, pc.sale_price_ht::float8 as expected_part_price, pc.family as expected_part_family,
         s.origin_intervention_id, s.dispatch_notes,
         (select sum(v.quantity)::float8 from brevane.van_stock v where v.technician_id = s.technician_id and v.part_ref = s.expected_part_ref) as van_qty,
         (select sum(w.quantity)::float8 from brevane.warehouse_stock w where w.part_ref = s.expected_part_ref and w.site = coalesce(s.site, c.site)) as warehouse_qty,
         (select min(w.warehouse) from brevane.warehouse_stock w where w.site = coalesce(s.site, c.site)) as warehouse,
         h.last_visits
  from brevane.scheduled_interventions s
  left join brevane.clients c on c.client_id = s.client_id
  left join brevane.equipment e on e.equipment_id = s.equipment_id
  left join brevane.contracts k on k.contract_id = e.contract_id
  left join brevane.parts_catalog pc on pc.part_ref = s.expected_part_ref
  left join lateral (
    select jsonb_agg(jsonb_build_object('intervention_id', i.intervention_id, 'visit_date', i.visit_date, 'visit_type', i.visit_type,
             'outcome', i.outcome, 'technician_raw', i.technician_raw, 'notes', left(i.notes, 220), 'on_site_min', i.on_site_min) order by i.visit_date desc) as last_visits
    from (select * from brevane.interventions i0 where i0.equipment_id = s.equipment_id and i0.visit_date <= ${TODAY}::date
          order by i0.visit_date desc limit 3) i
  ) h on true
  ${where}
  order by s.scheduled_date, s.slot_start`

export const day = (techId: string, date: string) =>
  visitSelect(sql`where s.technician_id = ${techId} and s.scheduled_date = ${date}::date`)

export async function visit(id: string) {
  return (await visitSelect(sql`where s.planned_id = ${id}`))[0]
}

export async function weekCounts(techId: string) {
  const rows = await sql<{d: string; n: number}[]>`
    select scheduled_date::text as d, count(*)::int as n from brevane.scheduled_interventions
    where technician_id = ${techId} group by 1`
  return Object.fromEntries(rows.map(r => [r.d, r.n])) as Record<string, number>
}

// Tout ce que le technicien doit savoir sur le client avant de sonner : argent dû, obligations F-gas, pannes à répétition, devis ouverts.
export async function clientSignals(clientId: string) {
  const [r] = await sql<{
    overdue_count: number; overdue_ttc: number; oldest_days: number | null
    fgas_machines: number; fgas_eur: number
    breakdowns_12m_out: number; machines: number; has_active_contract: boolean
    open_quotes: number; open_quotes_ht: number
  }[]>`
    with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
    f as (
      select e.site, e.charge_kg * g.gwp / 1000 as t from brevane.equipment e join gwp g using (refrigerant)
      left join brevane.contracts k on k.contract_id = e.contract_id
      where e.client_id = ${clientId} and e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
        and (e.last_leak_check_on is null or e.last_leak_check_on < ${TODAY}::date - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
    )
    select
      (select count(*) from brevane.v_receivables r where r.client_id = ${clientId} and r.days_overdue > 0)::int as overdue_count,
      (select coalesce(sum(amount_ttc), 0) from brevane.v_receivables r where r.client_id = ${clientId} and r.days_overdue > 0)::float8 as overdue_ttc,
      (select max(days_overdue) from brevane.v_receivables r where r.client_id = ${clientId} and r.days_overdue > 0)::int as oldest_days,
      (select count(*) from f)::int as fgas_machines,
      (select coalesce(sum(case when site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end), 0) from f)::float8 as fgas_eur,
      (select count(*) from brevane.v_interventions_enriched i where i.client_id = ${clientId} and i.visit_type = 'depannage'
         and i.status <> 'annulee' and i.coverage_tier is null and i.visit_date > ${TODAY}::date - 366 and i.visit_date <= ${TODAY}::date)::int as breakdowns_12m_out,
      (select count(*) from brevane.equipment e where e.client_id = ${clientId})::int as machines,
      exists (select 1 from brevane.contracts k where k.client_id = ${clientId} and k.status = 'actif') as has_active_contract,
      (select count(*) from brevane.quotes q where q.client_id = ${clientId} and q.status in ('en_attente','a_envoyer'))::int as open_quotes,
      (select coalesce(sum(amount_ht), 0) from brevane.quotes q where q.client_id = ${clientId} and q.status in ('en_attente','a_envoyer'))::float8 as open_quotes_ht`
  return r
}

export type Part = {part_ref: string; label: string; family: string; brand: string | null; sale_price_ht: number; purchase_price_ht: number; van_qty: number | null}
export async function partsFor(techId: string, brand: string | null) {
  return sql<Part[]>`
    select pc.part_ref, pc.label, pc.family, pc.brand, pc.sale_price_ht::float8, pc.purchase_price_ht::float8,
           (select sum(v.quantity)::float8 from brevane.van_stock v where v.technician_id = ${techId} and v.part_ref = pc.part_ref) as van_qty
    from brevane.parts_catalog pc
    where pc.brand = ${brand} or pc.brand is null or exists (select 1 from brevane.van_stock v where v.technician_id = ${techId} and v.part_ref = pc.part_ref and v.quantity > 0)
    order by (pc.brand = ${brand}) desc nulls last, pc.label
    limit 400`
}

export async function weekClients(techId: string) {
  return sql<{client_id: string; name: string; city: string | null; phone: string | null; visits: number; next_date: string; overdue_ttc: number; under_contract: boolean}[]>`
    select s.client_id, coalesce(c.name, max(s.client_name)) as name, c.city, c.phone, count(*)::int as visits, min(s.scheduled_date)::text as next_date,
      (select coalesce(sum(amount_ttc), 0) from brevane.v_receivables r where r.client_id = s.client_id and r.days_overdue > 0)::float8 as overdue_ttc,
      exists (select 1 from brevane.contracts k where k.client_id = s.client_id and k.status = 'actif') as under_contract
    from brevane.scheduled_interventions s left join brevane.clients c on c.client_id = s.client_id
    where s.technician_id = ${techId}
    group by s.client_id, c.name, c.city, c.phone order by min(s.scheduled_date), name`
}

// Devis ouverts et factures en retard des clients que le technicien voit cette semaine : il peut en parler sur place.
export async function followUps(techId: string) {
  const quotes = await sql<{quote_id: string; client_id: string; client_name: string; work_type: string; amount_ht: number; sent_on: string | null; requested_on: string; status: string; age: number}[]>`
    select q.quote_id, q.client_id, c.name as client_name, q.work_type, q.amount_ht::float8, q.sent_on::text, q.requested_on::text, q.status,
           (${TODAY}::date - coalesce(q.sent_on, q.requested_on))::int as age
    from brevane.quotes q join brevane.clients c on c.client_id = q.client_id
    where q.status in ('en_attente', 'a_envoyer')
      and q.client_id in (select client_id from brevane.scheduled_interventions where technician_id = ${techId})
    order by q.amount_ht desc`
  const invoices = await sql<{invoice_id: string; client_id: string; client_name: string; amount_ttc: number; due_date: string; days_overdue: number; reminder_count: number | null}[]>`
    select r.invoice_id, r.client_id, r.client_name, r.amount_ttc::float8, r.due_date::text, r.days_overdue, r.reminder_count
    from brevane.v_receivables r
    where r.days_overdue > 0 and r.client_id in (select client_id from brevane.scheduled_interventions where technician_id = ${techId})
    order by r.days_overdue desc`
  return {quotes, invoices}
}

export async function machine(id: string) {
  const [m] = await sql<{equipment_id: string; client_id: string; client_name: string | null; equipment_type: string; brand: string; model: string; serial_number: string; refrigerant: string | null; charge_kg: number | null; commissioned_on: string | null; last_leak_check_on: string | null; contract_tier: string | null; under_contract: boolean; location: string | null}[]>`
    select e.equipment_id, e.client_id, c.name as client_name, e.equipment_type, e.brand, e.model, e.serial_number, e.refrigerant, e.charge_kg::float8,
           e.commissioned_on::text, e.last_leak_check_on::text, k.tier as contract_tier, (k.status is not distinct from 'actif') as under_contract, e.location
    from brevane.equipment e left join brevane.clients c on c.client_id = e.client_id left join brevane.contracts k on k.contract_id = e.contract_id
    where upper(e.equipment_id) = upper(${id}) or upper(e.serial_number) = upper(${id}) limit 1`
  if (!m) return null
  const history = await sql<{intervention_id: string; visit_date: string; visit_type: string; outcome: string | null; notes: string | null}[]>`
    select intervention_id, visit_date::text, visit_type, outcome, left(notes, 200) as notes from brevane.interventions
    where equipment_id = ${m.equipment_id} and visit_date <= ${TODAY}::date order by visit_date desc limit 8`
  return {...m, history}
}
