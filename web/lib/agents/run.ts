import 'server-only'
import { sql } from '../db'
import { isoDate } from './config'

// Chaque agent lit une vue ou une requête vérifiée (docs/spec/02-data-contract.md) et prépare des actions.
// Aucune action n'est exécutée : elles arrivent « en attente » et un salarié valide.

export const AGENTS = ['facturation', 'garanties', 'relances', 'renouvellements', 'fgas', 'radar', 'service_client'] as const
export type AgentName = (typeof AGENTS)[number]

const fr = (d: unknown) => (isoDate(d) ?? '').split('-').reverse().join('/')
const eur = (v: unknown) => Number(v ?? 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' €'
const VISIT: Record<string, string> = { depannage: 'dépannage', revisite: 'retour', controle_etancheite: "contrôle d'étanchéité", preventive: 'visite préventive', installation: 'installation', visite_devis: 'visite pour devis' }

type Action = {
  agent: AgentName; kind: string; site: string | null; client_id: string | null; title: string; detail: string
  amount: number; recurring: boolean; source_table: string; source_id: string; priority: number; due_on?: string | null; draft?: unknown
}

async function insertAll(actions: Action[]) {
  let created = 0
  for (const a of actions) {
    const r = await sql`
      insert into brevane.agent_actions (agent, kind, site, client_id, title, detail, draft, amount_eur, recurring, source_table, source_id, priority, due_on)
      values (${a.agent}, ${a.kind}, ${a.site}, ${a.client_id}, ${a.title}, ${a.detail}, ${a.draft ? sql.json(a.draft as never) : null},
              ${a.amount}, ${a.recurring}, ${a.source_table}, ${a.source_id}, ${a.priority}, ${a.due_on ?? null})
      on conflict (agent, kind, source_table, source_id) do nothing
      returning id`
    created += r.length
  }
  return created
}

const clamp = (n: number) => Math.max(1, Math.min(100, Math.round(n)))

async function facturation(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    select intervention_id, site, visit_date, client_id, client_name, visit_type, coverage_tier, on_site_min, days_since_visit, estimated_amount_ht
    from brevane.v_unbilled_priced
    where estimated_amount_ht > 0 and (${site}::text is null or site = ${site}::text)
    order by visit_date desc, estimated_amount_ht desc limit ${limit}`
  return rows.map((r) => ({
    agent: 'facturation', kind: 'facture_oubliee', site: r.site, client_id: r.client_id,
    title: `Facturer le ${VISIT[r.visit_type] ?? r.visit_type} du ${fr(r.visit_date)} : ${r.client_name ?? r.client_id}`,
    detail: `Intervention terminée il y a ${r.days_since_visit} jours, aucune facture émise. ${r.coverage_tier ? `Contrat ${r.coverage_tier}` : 'Hors contrat'}. Montant calculé sur la grille 2026.`,
    amount: Number(r.estimated_amount_ht), recurring: false, source_table: 'interventions', source_id: r.intervention_id,
    priority: clamp(60 + Number(r.estimated_amount_ht) / 50), draft: { intervention_id: r.intervention_id, montant_ht: Number(r.estimated_amount_ht) },
  }))
}

async function garanties(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    with wm(brand, months) as (values ('Polarys',24),('Glacéo',24),('Vulcane',24),('Frigonord',12),('Thermaline',12),('Inoxa',12),('Kalda',12)),
    pr as (
      select pu.intervention_id, pu.part_ref, pu.quantity from brevane.parts_used pu
      union
      select i.intervention_id, x.ref, 1 from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
      where i.outcome = 'resolu' and not exists (select 1 from brevane.parts_used p where p.intervention_id = i.intervention_id)
    )
    select i.intervention_id, i.site, i.visit_date, i.client_id, c.name as client_name, e.equipment_id, e.brand,
           pr.part_ref, pc.label as part_label, pc.purchase_price_ht * pr.quantity + 65 as claim_value_eur,
           i.visit_date + 60 as claim_deadline, (i.visit_date + 60) - date '2026-12-01' as days_left
    from pr
    join brevane.interventions i on i.intervention_id = pr.intervention_id
    join brevane.equipment e on e.equipment_id = i.equipment_id
    join wm on wm.brand = e.brand
    join brevane.parts_catalog pc on pc.part_ref = pr.part_ref
    left join brevane.clients c on c.client_id = i.client_id
    where i.status = 'terminee' and pc.brand = e.brand
      and pc.family not in ('FLUID','FILTR','JOINT','SONDE','THERM','CONTA','CONDO')
      and i.visit_date >= e.commissioned_on and i.visit_date <= e.commissioned_on + make_interval(months => wm.months)
      and i.visit_date <= date '2026-12-01' and i.visit_date > date '2026-12-01' - 60
      and not exists (select 1 from brevane.warranty_claims w where w.intervention_id = i.intervention_id and w.part_ref = pr.part_ref)
      and (${site}::text is null or i.site = ${site}::text)
    order by days_left, claim_value_eur desc limit ${limit}`
  return rows.map((r) => ({
    agent: 'garanties', kind: 'reclamation_garantie', site: r.site, client_id: r.client_id,
    title: `Réclamer la garantie ${r.brand} : ${r.part_label}`,
    detail: `Pièce remplacée le ${fr(r.visit_date)} chez ${r.client_name ?? r.client_id}, machine sous garantie ${r.brand}. Plus que ${r.days_left} jours avant le refus automatique (délai de 60 jours).`,
    amount: Number(r.claim_value_eur), recurring: false, source_table: 'interventions', source_id: `${r.intervention_id}:${r.part_ref}`,
    priority: clamp(100 - Number(r.days_left)), due_on: isoDate(r.claim_deadline),
    draft: { intervention_id: r.intervention_id, equipment_id: r.equipment_id, part_ref: r.part_ref, fabricant: r.brand },
  }))
}

async function relances(site: string | null, limit: number): Promise<Action[]> {
  const big = await sql`
    select invoice_id, site, client_id, client_name, category, invoice_date, due_date, amount_ttc, reminder_count, days_overdue
    from brevane.v_receivables
    where days_overdue > 0 and (${site}::text is null or site = ${site}::text)
    order by days_overdue * amount_ttc desc limit ${Math.ceil(limit / 2)}`
  // Les petites factures que personne ne relance (« les petites, je n'y arrive jamais »).
  const small = await sql`
    select invoice_id, site, client_id, client_name, category, invoice_date, due_date, amount_ttc, reminder_count, days_overdue
    from brevane.v_receivables
    where days_overdue > 30 and amount_ttc < 500 and coalesce(reminder_count, 0) = 0 and (${site}::text is null or site = ${site}::text)
    order by days_overdue desc limit ${Math.floor(limit / 2)}`
  return [...big, ...small].map((r) => ({
    agent: 'relances', kind: 'relance_impaye', site: r.site, client_id: r.client_id,
    title: `Relancer ${r.client_name ?? r.client_id} : ${eur(r.amount_ttc)} TTC, ${r.days_overdue} jours de retard`,
    detail: `Facture ${r.invoice_id} du ${fr(r.invoice_date)}, échue le ${fr(r.due_date)}. ${Number(r.reminder_count) > 0 ? `${r.reminder_count} relance(s) déjà envoyée(s).` : 'Jamais relancée.'}`,
    amount: Number(r.amount_ttc), recurring: false, source_table: 'invoices', source_id: r.invoice_id,
    priority: clamp(40 + Number(r.days_overdue) / 10), draft: { invoice_id: r.invoice_id, montant_ttc: Number(r.amount_ttc) },
  }))
}

async function renouvellements(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    select k.contract_id, k.site, k.client_id, c.name as client_name, k.tier, k.annual_price_ht, k.status, k.end_date,
           case when k.status = 'actif' then (k.start_date + make_interval(years => extract(year from age(date '2026-11-30', k.start_date))::int + 1))::date end as next_anniversary
    from brevane.contracts k left join brevane.clients c on c.client_id = k.client_id
    where k.renewal_type = 'expresse' and (${site}::text is null or k.site = ${site}::text)
      and ((k.status = 'échu non renouvelé' and k.end_date > date '2026-12-01' - 366)
        or (k.status = 'actif' and (k.start_date + make_interval(years => extract(year from age(date '2026-11-30', k.start_date))::int + 1))::date < date '2026-12-01' + 60))
    order by (k.status = 'actif') desc, k.annual_price_ht desc limit ${limit}`
  return rows.map((r) => {
    const active = r.status === 'actif'
    return {
      agent: 'renouvellements', kind: 'renouvellement', site: r.site, client_id: r.client_id,
      title: active
        ? `Envoyer le renouvellement ${r.tier} avant le ${fr(r.next_anniversary)} : ${r.client_name ?? r.client_id}`
        : `Reconquérir ${r.client_name ?? r.client_id} : contrat ${r.tier} échu le ${fr(r.end_date)}`,
      detail: active
        ? 'Contrat à renouvellement exprès : sans proposition signée, il s\'arrête à l\'échéance.'
        : 'Contrat arrivé à échéance sans proposition de renouvellement. Le client fait toujours appel à nous.',
      amount: Number(r.annual_price_ht), recurring: true, source_table: 'contracts', source_id: r.contract_id,
      priority: active ? 85 : 65, due_on: active ? isoDate(r.next_anniversary) : null,
      draft: { contract_id: r.contract_id, tier: r.tier, montant_annuel: Number(r.annual_price_ht) },
    }
  })
}

async function fgas(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    with gwp(refrigerant, gwp) as (values ('R404A',3922),('R134a',1430),('R452A',2140),('R449A',1397),('R290',3),('R744',1)),
    m as (
      select e.equipment_id, e.site, e.client_id, e.charge_kg * g.gwp / 1000 as t
      from brevane.equipment e join gwp g using (refrigerant)
      left join brevane.contracts k on k.contract_id = e.contract_id
      where e.charge_kg * g.gwp / 1000 >= 5 and k.status is distinct from 'actif'
        and (e.last_leak_check_on is null or e.last_leak_check_on <
             date '2026-12-01' - case when e.charge_kg * g.gwp / 1000 >= 50 then interval '6 months' else interval '12 months' end)
        and (${site}::text is null or e.site = ${site}::text)
    )
    select m.client_id, c.name as client_name, m.site, count(*)::int as machines_due, round(max(t), 1) as max_t,
           sum(case when m.site = 'idf' then 145 else 135 end * case when t >= 50 then 2 else 1 end)::numeric as annual_eur
    from m left join brevane.clients c on c.client_id = m.client_id
    group by m.client_id, c.name, m.site order by annual_eur desc, machines_due desc limit ${limit}`
  return rows.map((r) => ({
    agent: 'fgas', kind: 'controle_fgas', site: r.site, client_id: r.client_id,
    title: `Proposer le contrôle d'étanchéité obligatoire : ${r.client_name ?? r.client_id} (${r.machines_due} machine${r.machines_due > 1 ? 's' : ''})`,
    detail: `Jusqu'à ${String(r.max_t).replace('.', ',')} t équivalent CO2 : contrôle obligatoire pour le client, aucun contrôle à jour. Pas de contrat avec nous.`,
    amount: Number(r.annual_eur), recurring: true, source_table: 'clients', source_id: r.client_id,
    priority: clamp(50 + Number(r.machines_due) * 5), draft: { client_id: r.client_id, machines: r.machines_due },
  }))
}

async function radar(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    with b as (
      select client_id, site, count(*)::int as breakdowns_12m, max(visit_date) as last_breakdown
      from brevane.v_interventions_enriched
      where visit_type = 'depannage' and status <> 'annulee' and coverage_tier is null
        and visit_date > date '2026-12-01' - 366 and visit_date <= date '2026-12-01'
        and client_id is not null and (${site}::text is null or site = ${site}::text)
      group by client_id, site having count(*) >= 3
    )
    select b.client_id, c.name as client_name, b.site, b.breakdowns_12m, b.last_breakdown,
           greatest((select count(*) from brevane.equipment e where e.client_id = b.client_id), 1)::int as machines,
           (select coalesce(sum(i.amount_ht), 0) from brevane.invoices i where i.client_id = b.client_id
              and i.category in ('intervention','reparation') and i.invoice_date > date '2026-12-01' - 366) as paid_12m
    from b left join brevane.clients c on c.client_id = b.client_id
    where not exists (select 1 from brevane.contracts k where k.client_id = b.client_id and k.status = 'actif')
    order by b.breakdowns_12m desc limit ${limit}`
  return rows.map((r) => {
    const essentiel = 480 + 60 * Number(r.machines)
    return {
      agent: 'radar', kind: 'offre_contrat', site: r.site, client_id: r.client_id,
      title: `Proposer un contrat Essentiel : ${r.client_name ?? r.client_id} (${r.breakdowns_12m} pannes en 12 mois)`,
      detail: `A payé ${eur(r.paid_12m)} HT de dépannages en 12 mois ; le contrat Essentiel coûte ${eur(essentiel)} HT/an (déplacement inclus, intervention garantie sous 48 h).`,
      amount: essentiel, recurring: true, source_table: 'clients', source_id: r.client_id,
      priority: clamp(40 + Number(r.breakdowns_12m) * 3), draft: { client_id: r.client_id, machines: r.machines, essentiel, paye_12m: Number(r.paid_12m) },
    }
  })
}


// Agent service client : prévenir le client de l'heure d'arrivée (« où est le technicien ? » = 18,8 % des appels).
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']
async function service_client(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    select s.planned_id, s.site, s.scheduled_date, to_char(s.slot_start, 'HH24"h"MI') as debut, to_char(s.slot_end, 'HH24"h"MI') as fin,
           s.client_id, coalesce(c.name, s.client_name) as client_name, c.phone, s.priority, s.status,
           t.full_name as technicien, e.equipment_type
    from brevane.scheduled_interventions s
    left join brevane.clients c on c.client_id = s.client_id
    left join brevane.technicians t on t.technician_id = s.technician_id
    left join brevane.equipment e on e.equipment_id = s.equipment_id
    where s.status in ('planifiee', 'en_cours') and (${site}::text is null or s.site = ${site}::text)
    order by s.scheduled_date, s.slot_start, s.priority limit ${limit}`
  return rows.map((r) => {
    const d = new Date(r.scheduled_date)
    const jour = `${JOURS[d.getDay()]} ${d.getDate()}/${String(d.getMonth() + 1).padStart(2, '0')}`
    const prenom = String(r.technicien ?? 'notre technicien').split(' ')[0]
    const texte = `Brévane Froid & Cuisine : bonjour, ${prenom} interviendra ${jour} entre ${r.debut} et ${r.fin}${r.equipment_type ? ` pour votre ${String(r.equipment_type).toLowerCase()}` : ''}. Il vous préviendra 30 min avant. Répondez STOP pour ne plus recevoir ces messages.`
    return {
      agent: 'service_client' as AgentName, kind: 'sms_arrivee', site: r.site, client_id: r.client_id,
      title: `Prévenir ${r.client_name ?? r.client_id} : ${prenom} arrive ${jour} entre ${r.debut} et ${r.fin}`,
      detail: `SMS prêt pour ${r.phone ?? 'le numéro du client'}. Évite l'appel « quand arrive le technicien ? » (18,8 % des appels, 32 % d'appels perdus le lundi 8h-10h).`,
      amount: 0, recurring: false, source_table: 'scheduled_interventions', source_id: r.planned_id,
      priority: r.priority === 'P1' ? 75 : 45, draft: { texte, telephone: r.phone, planned_id: r.planned_id },
    }
  })
}

const RUNNERS: Record<AgentName, (site: string | null, limit: number) => Promise<Action[]>> = {
  facturation, garanties, relances, renouvellements, fgas, radar, service_client,
}

export async function runAgents(agents: AgentName[], site: string | null, limit: number) {
  const by_agent: Record<string, number> = {}
  let created = 0
  for (const a of agents) {
    const n = await insertAll(await RUNNERS[a](site, limit))
    by_agent[a] = n
    created += n
  }
  return { created, by_agent }
}
