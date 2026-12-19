import 'server-only'
import { sql } from '../db'
import { isoDate } from './config'

// Chaque agent lit une vue ou une requête vérifiée (docs/spec/02-data-contract.md) et prépare des actions.
// Aucune action n'est exécutée : elles arrivent « en attente » et un salarié valide.

export const AGENTS = ['facturation', 'garanties', 'relances', 'renouvellements', 'fgas', 'radar', 'service_client', 'avoirs', 'pieces', 'devis', 'kit_camion', 'pannes_repetees'] as const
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
    const texte = `Brévane Froid & Cuisine : bonjour, ${prenom} interviendra ${jour} entre ${r.debut} et ${r.fin}${r.equipment_type ? ` pour votre ${String(r.equipment_type).toLowerCase()}` : ''}. Il vous préviendra 30 min avant. Suivi : https://brevane-os.vercel.app/suivi/${r.planned_id} . Répondez STOP pour ne plus recevoir ces messages.`
    return {
      agent: 'service_client' as AgentName, kind: 'sms_arrivee', site: r.site, client_id: r.client_id,
      title: `Prévenir ${r.client_name ?? r.client_id} : ${prenom} arrive ${jour} entre ${r.debut} et ${r.fin}`,
      detail: `SMS prêt pour ${r.phone ?? 'le numéro du client'}. Évite l'appel « quand arrive le technicien ? » (18,8 % des appels, 32 % d'appels perdus le lundi 8h-10h).`,
      amount: 0, recurring: false, source_table: 'scheduled_interventions', source_id: r.planned_id,
      priority: r.priority === 'P1' ? 75 : 45, draft: { texte, telephone: r.phone, planned_id: r.planned_id },
    }
  })
}

// ---------------------------------------------------------------------------------------------
// Agents ajoutés le 19/12 (idées vues chez les autres équipes, réécrites à notre façon).
// Grille 2026 : Paris déplacement 79 €, 92 €/h, contrôle 145 € ; Lyon 69 €, 86 €/h, 135 €.

const TIER_COVERS: Record<string, string> = {
  Essentiel: 'le déplacement', Confort: 'le déplacement et la main d\'œuvre', Premium: 'le déplacement, la main d\'œuvre et les pièces',
}

// Agent avoirs : facturé à tort. Intervention facturée alors que la machine était couverte par un contrat
// actif à la date de visite. Trop-facturé = facturé - dû selon le palier, plafonné à la part couverte.
async function avoirs(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    with rate(site, travel, labour_h, fgas_check) as (values ('idf', 79::numeric, 92::numeric, 145::numeric), ('lyon', 69, 86, 135)),
    x as (
      select f.invoice_id, f.invoice_date, f.amount_ht, i.intervention_id, i.site, i.visit_date, i.visit_type, i.coverage_tier,
             i.active_contract_id, i.client_id, i.client_name, i.equipment_id, i.equipment_type, r.travel, r.fgas_check,
             r.labour_h * greatest(1, ceil(coalesce(i.on_site_min, 60) / 30.0) / 2) as labour_eur,
             coalesce((select sum(pu.quantity * pc.sale_price_ht) from brevane.parts_used pu
                       join brevane.parts_catalog pc on pc.part_ref = pu.part_ref where pu.intervention_id = i.intervention_id), 0) as parts_eur
      from brevane.invoices f
      join brevane.v_interventions_enriched i on i.intervention_id = f.matched_intervention_id
      join rate r on r.site = i.site
      where f.category in ('intervention', 'reparation') and i.coverage_tier is not null
        and f.invoice_date <= date '2026-12-01' and f.invoice_date > date '2026-12-01' - 366
        and i.visit_type in ('depannage', 'revisite', 'controle_etancheite') and i.status in ('terminee', 'client_absent')
        and (${site}::text is null or i.site = ${site}::text)
    ),
    z as (
      select x.*,
        case when visit_type = 'controle_etancheite' or coverage_tier = 'Premium' then 0
             when visit_type = 'depannage' and coverage_tier = 'Essentiel' then labour_eur + parts_eur
             else parts_eur end as due_eur,
        case when visit_type = 'controle_etancheite' then fgas_check
             when coverage_tier = 'Premium' then amount_ht
             when visit_type = 'depannage' and coverage_tier = 'Essentiel' then travel
             when visit_type = 'depannage' then travel + labour_eur
             else labour_eur end as covered_eur
      from x
    ),
    o as (select z.*, round(greatest(0, least(amount_ht - due_eur, covered_eur)), 2) as over_eur from z)
    select o.*, count(*) over ()::int as total_count, sum(over_eur) over () as total_eur
    from o where over_eur >= 20
    order by over_eur desc, invoice_date desc limit ${limit}`
  return rows.map((r) => ({
    agent: 'avoirs' as AgentName, kind: 'facture_a_tort', site: r.site, client_id: r.client_id,
    title: `Émettre un avoir de ${eur(r.over_eur)} HT à ${r.client_name ?? r.client_id}`,
    detail: `Facture ${r.invoice_id} du ${fr(r.invoice_date)} : ${VISIT[r.visit_type] ?? r.visit_type} du ${fr(r.visit_date)} sur une machine couverte par le contrat ${r.coverage_tier} ${r.active_contract_id}, qui inclut ${r.visit_type === 'controle_etancheite' ? 'le contrôle d\'étanchéité' : TIER_COVERS[r.coverage_tier] ?? 'cette prestation'}. Facturé ${eur(r.amount_ht)} HT, dû selon la grille 2026 : ${eur(r.due_eur)} HT.`,
    amount: Number(r.over_eur), recurring: false, source_table: 'invoices', source_id: r.invoice_id,
    priority: clamp(55 + Number(r.over_eur) / 10),
    draft: {
      invoice_id: r.invoice_id, intervention_id: r.intervention_id, contract_id: r.active_contract_id, palier: r.coverage_tier,
      facture_ht: Number(r.amount_ht), du_ht: Number(r.due_eur), avoir_ht: Number(r.over_eur),
      message: `Bonjour, en relisant nos factures nous avons constaté que la facture ${r.invoice_id} vous a compté ${TIER_COVERS[r.coverage_tier] ?? 'une prestation'} alors que votre contrat ${r.coverage_tier} l'inclut. Nous vous adressons un avoir de ${eur(r.over_eur)} HT. Toutes nos excuses pour cette erreur.`,
    },
  }))
}

// Agent pièces : interventions bloquées « en attente de pièce » alors que la pièce est déjà au magasin
// de l'agence ou dans le camion d'un autre technicien du même site qui travaille d'ici la date prévue.
async function pieces(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    with s as (
      select s.planned_id, s.site, s.scheduled_date, s.client_id, coalesce(c.name, s.client_name) as client_name, s.technician_id,
             t.full_name as technicien, s.expected_part_ref, pc.label as part_label, pc.sale_price_ht, s.origin_intervention_id
      from brevane.scheduled_interventions s
      left join brevane.clients c on c.client_id = s.client_id
      left join brevane.technicians t on t.technician_id = s.technician_id
      left join brevane.parts_catalog pc on pc.part_ref = s.expected_part_ref
      where s.status = 'en_attente_piece' and s.expected_part_ref is not null and (${site}::text is null or s.site = ${site}::text)
    )
    select s.*, w.warehouse, w.quantity::int as wh_qty, v.technician_id as van_tech_id, v.full_name as van_tech, v.quantity::int as van_qty,
           count(*) over ()::int as total_count
    from s
    left join brevane.warehouse_stock w on w.part_ref = s.expected_part_ref and w.site = s.site and w.quantity > 0
    left join lateral (
      select vs.technician_id, t2.full_name, vs.quantity from brevane.van_stock vs
      join brevane.technicians t2 on t2.technician_id = vs.technician_id
      where vs.part_ref = s.expected_part_ref and vs.site = s.site and vs.quantity > 0
        and vs.technician_id is distinct from s.technician_id and t2.left_on is null
        and exists (select 1 from brevane.technician_roster r where r.technician_id = vs.technician_id
                      and r.roster_date between date '2026-12-01' and s.scheduled_date and r.status = 'travail')
      order by vs.quantity desc, vs.technician_id limit 1
    ) v on true
    where w.part_ref is not null or v.technician_id is not null
    order by s.scheduled_date, s.sale_price_ht desc nulls last limit ${limit}`
  return rows.map((r) => {
    const where = r.warehouse ? `au magasin de ${r.warehouse} (${r.wh_qty} en stock)` : `dans le camion de ${r.van_tech}`
    return {
      agent: 'pieces' as AgentName, kind: 'transfert_piece', site: r.site, client_id: r.client_id,
      title: `Débloquer ${r.client_name ?? r.client_id} : la pièce ${r.expected_part_ref} est ${r.warehouse ? `au magasin de ${r.warehouse}` : `dans le camion de ${r.van_tech}`}`,
      detail: `Retour prévu le ${fr(r.scheduled_date)} avec ${r.technicien ?? 'un technicien'}, bloqué « en attente de pièce » (${r.part_label ?? r.expected_part_ref}). Or la pièce est ${where}${r.warehouse && r.van_tech ? ` et aussi dans le camion de ${r.van_tech}` : ''} : inutile d'attendre la commande fournisseur.`,
      amount: Number(r.sale_price_ht ?? 0), recurring: false, source_table: 'scheduled_interventions', source_id: r.planned_id,
      priority: clamp(90 - (new Date(r.scheduled_date).getDate() - 1) * 5), due_on: isoDate(r.scheduled_date),
      draft: {
        planned_id: r.planned_id, part_ref: r.expected_part_ref, source: r.warehouse ? 'magasin' : 'camion',
        magasin: r.warehouse ?? null, camion_de: r.van_tech ?? null, technicien_prevu: r.technicien,
        message: `${String(r.technicien ?? '').split(' ')[0] || 'Bonjour'}, la pièce ${r.expected_part_ref} pour ${r.client_name ?? r.client_id} est ${where}. Récupère-la avant le ${fr(r.scheduled_date)}.`,
      },
    }
  })
}

// Agent devis : devis prêts mais jamais envoyés, ou envoyés sans réponse depuis peu (encore rattrapables).
async function devis(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    select q.quote_id, q.site, q.client_id, c.name as client_name, c.contact_name, c.email, q.requested_on, q.sent_on, q.work_type,
           q.amount_ht, q.status, q.linked_intervention_id,
           date '2026-12-01' - coalesce(q.sent_on, q.requested_on) as days_waiting
    from brevane.quotes q left join brevane.clients c on c.client_id = q.client_id
    where (${site}::text is null or q.site = ${site}::text) and q.amount_ht > 0
      and (q.status in ('a_envoyer', 'en_attente')
        or (q.status = 'sans_reponse' and coalesce(q.sent_on, q.requested_on) > date '2026-12-01' - 60))
    order by (q.status = 'a_envoyer') desc, q.amount_ht desc limit ${limit}`
  return rows.map((r) => {
    const send = r.status === 'a_envoyer'
    return {
      agent: 'devis' as AgentName, kind: send ? 'envoi_devis' : 'relance_devis', site: r.site, client_id: r.client_id,
      title: `${send ? 'Envoyer' : 'Relancer'} le devis de ${eur(r.amount_ht)} HT à ${r.client_name ?? r.client_id}`,
      detail: send
        ? `Devis ${r.quote_id} (${r.work_type ?? 'travaux'}) demandé le ${fr(r.requested_on)}, prêt mais jamais envoyé depuis ${r.days_waiting} jours.`
        : `Devis ${r.quote_id} (${r.work_type ?? 'travaux'}) envoyé le ${fr(r.sent_on ?? r.requested_on)}, sans réponse depuis ${r.days_waiting} jours. Plus on attend, moins il est signé.`,
      amount: Number(r.amount_ht), recurring: false, source_table: 'quotes', source_id: r.quote_id,
      priority: clamp((send ? 70 : 50) + Number(r.amount_ht) / 2000),
      draft: {
        quote_id: r.quote_id, montant_ht: Number(r.amount_ht), destinataire: r.email ?? null,
        message: `Bonjour${r.contact_name ? ' ' + r.contact_name : ''}, ${send ? 'vous trouverez ci-joint notre devis' : 'je reviens vers vous au sujet de notre devis'} ${r.quote_id} (${r.work_type ?? 'travaux'}) d'un montant de ${eur(r.amount_ht)} HT. Nous pouvons intervenir dès votre accord. Bien cordialement, Brévane Froid & Cuisine.`,
      },
    }
  })
}

// Agent kit camion : pièces qui ont causé un retour (« pièce à commander ») sur 12 mois et qui ne sont pas
// dans le kit camion 2019 de l'agence. Sélection gloutonne (retours évités par euro) sous 10 000 € au total.
async function kit_camion(site: string | null): Promise<Action[]> {
  const rows = await sql`
    with rate(site, travel, labour_h) as (values ('idf', 79::numeric, 92::numeric), ('lyon', 69, 86)),
    vans as (select site, count(distinct technician_id)::int as vans from brevane.van_stock group by site),
    kit as (select distinct site, part_ref from brevane.van_stock where kit_target_quantity > 0),
    ret as (
      select i.site, x.ref as part_ref, count(*)::int as retours
      from brevane.interventions i, unnest(i.part_refs_in_notes) x(ref)
      where i.outcome = 'piece_a_commander' and i.status <> 'annulee'
        and i.visit_date > date '2026-12-01' - 366 and i.visit_date <= date '2026-12-01'
      group by 1, 2
    ),
    c as (
      select r.site, r.part_ref, pc.label, pc.family, r.retours, v.vans, pc.purchase_price_ht * v.vans as cout,
             r.retours * (rt.travel + rt.labour_h) as gain
      from ret r join brevane.parts_catalog pc on pc.part_ref = r.part_ref
      join vans v on v.site = r.site join rate rt on rt.site = r.site
      where not exists (select 1 from kit k where k.site = r.site and k.part_ref = r.part_ref) and pc.family <> 'FLUID'
    ),
    g as (select c.*, sum(cout) over (order by retours / nullif(cout, 0) desc, part_ref) as cumul from c)
    select site, max(vans)::int as vans, count(*)::int as refs, sum(retours)::int as retours, round(sum(cout), 2) as cout, round(sum(gain), 2) as gain,
           (array_agg(label || ' : ' || retours || ' retours' order by retours desc))[1:5] as top5,
           json_agg(json_build_object('part_ref', part_ref, 'famille', family, 'retours', retours, 'cout_ht', round(cout, 2)) order by retours desc) as lignes
    from g where cumul <= 10000 and (${site}::text is null or site = ${site}::text)
    group by site order by site`
  return rows.map((r) => {
    const ville = r.site === 'idf' ? 'Paris' : 'Lyon'
    return {
      agent: 'kit_camion' as AgentName, kind: 'commande_kit', site: r.site, client_id: null,
      title: `Ajouter ${r.refs} pièces au kit des camions de ${ville} : ${eur(r.cout)} HT d'achat, ≈ ${r.retours} retours évités par an`,
      detail: `Sur 12 mois, ces pièces absentes du kit 2019 ont obligé à repasser ${r.retours} fois (déplacement + 1 h facturable perdus à chaque fois, soit ≈ ${eur(r.gain)} HT). Une unité par camion (${r.vans} camions). Commande totale des deux agences sous 10 000 €. Top 5 : ${(r.top5 as string[]).join(' ; ')}.`,
      amount: Number(r.gain), recurring: true, source_table: 'van_stock', source_id: `kit-${r.site}-2026-12`,
      priority: 80,
      draft: { site: r.site, camions: r.vans, cout_achat_ht: Number(r.cout), retours_evites_an: r.retours, lignes: r.lignes },
    }
  })
}

// Agent pannes répétées : même machine en dépannage au moins 3 fois en 6 mois → alerte + brief technicien.
async function pannes_repetees(site: string | null, limit: number): Promise<Action[]> {
  const rows = await sql`
    with b as (
      select i.equipment_id, count(*)::int as pannes, count(distinct i.technician_raw)::int as techniciens,
             min(i.visit_date) as premiere, max(i.visit_date) as derniere,
             mode() within group (order by coalesce(i.fault_code, i.reported_symptom)) as panne_type,
             count(*) filter (where i.outcome is distinct from 'resolu')::int as non_resolues
      from brevane.interventions i
      where i.visit_type = 'depannage' and i.status <> 'annulee' and i.equipment_id is not null
        and i.visit_date > date '2026-12-01' - 183 and i.visit_date <= date '2026-12-01'
        and (${site}::text is null or i.site = ${site}::text)
      group by i.equipment_id having count(*) >= 3
    )
    select b.*, e.site, e.client_id, c.name as client_name, e.equipment_type, e.brand, e.model, e.commissioned_on, k.tier, k.status as contract_status,
      (select array_agg(distinct pu.part_ref) from brevane.parts_used pu join brevane.interventions i2 on i2.intervention_id = pu.intervention_id
         where i2.equipment_id = b.equipment_id and i2.visit_date > date '2026-12-01' - 183) as pieces,
      (select coalesce(sum(f.amount_ht), 0) from brevane.invoices f join brevane.interventions i3 on i3.intervention_id = f.matched_intervention_id
         where i3.equipment_id = b.equipment_id and i3.visit_date > date '2026-12-01' - 183 and f.invoice_date <= date '2026-12-01') as facture_6m,
      (select count(*)::int from brevane.interventions i4 where i4.equipment_id = b.equipment_id
         and i4.visit_date > date '2026-12-01' - 183 and i4.visit_date <= date '2026-12-01' and i4.status <> 'annulee') as visites
    from b join brevane.equipment e on e.equipment_id = b.equipment_id
    left join brevane.clients c on c.client_id = e.client_id
    left join brevane.contracts k on k.contract_id = e.contract_id
    order by b.pannes desc, b.derniere desc limit ${limit}`
  return rows.map((r) => {
    const age = r.commissioned_on ? 2026 - new Date(r.commissioned_on).getFullYear() : null
    const machine = `${String(r.equipment_type ?? 'machine').toLowerCase()} ${r.brand ?? ''} ${r.model ?? ''}`.replace(/\s+/g, ' ').trim()
    const pieces = (r.pieces as string[] | null) ?? []
    const covered = r.contract_status === 'actif'
    return {
      agent: 'pannes_repetees' as AgentName, kind: 'alerte_panne_repetee', site: r.site, client_id: r.client_id,
      title: `Alerte : la machine ${r.equipment_id} (${machine}) chez ${r.client_name ?? r.client_id} est tombée en panne ${r.pannes} fois en 6 mois, proposer ${age && age >= 10 ? 'son remplacement' : 'un devis de remise en état'}`,
      detail: `${r.pannes} dépannages du ${fr(r.premiere)} au ${fr(r.derniere)} (${r.visites} passages au total, ${r.techniciens} techniciens différents, ${r.non_resolues} non résolus du premier coup). Panne la plus fréquente : ${r.panne_type ?? 'non renseignée'}. ${covered ? `Sous contrat ${r.tier} : chaque panne nous coûte.` : `Hors contrat : ${eur(r.facture_6m)} HT facturés en 6 mois au client.`}${age ? ` Machine de ${age} ans.` : ''}`,
      amount: Number(r.facture_6m), recurring: false, source_table: 'equipment', source_id: r.equipment_id,
      priority: clamp(50 + Number(r.pannes) * 8),
      draft: {
        equipment_id: r.equipment_id, pannes_6m: r.pannes, techniciens: r.techniciens, pieces_changees: pieces,
        brief: `Machine ${machine} (${r.equipment_id})${age ? `, ${age} ans` : ''}, ${r.pannes} pannes depuis le ${fr(r.premiere)}, vue par ${r.techniciens} techniciens. Panne récurrente : ${r.panne_type ?? 'non renseignée'}. ${pieces.length ? `Déjà changé : ${pieces.join(', ')}.` : 'Aucune pièce changée : chercher la cause racine.'} Vérifier l'installation et proposer au client ${age && age >= 10 ? 'un remplacement' : 'un devis de remise en état'}${covered ? '' : ' ou un contrat d\'entretien'}.`,
      },
    }
  })
}

const RUNNERS: Record<AgentName, (site: string | null, limit: number) => Promise<Action[]>> = {
  facturation, garanties, relances, renouvellements, fgas, radar, service_client,
  avoirs, pieces, devis, kit_camion, pannes_repetees,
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
