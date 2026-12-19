import 'server-only'
import { sql } from '../db'
import {
  CONSUMABLE_FAMILIES, RATES, REFERENCE_DATE, WARRANTY_CLAIM_DAYS, WARRANTY_HOW, WARRANTY_LABOUR_ALLOWANCE,
  WARRANTY_MONTHS, addDays, addMonths, daysBetween, isoDate, labourHours, type Site,
} from './config'
import { extract, hasLlm } from './llm'

export type Piece = { part_ref: string; label: string; family: string; quantity: number; a_commander: boolean; sale_price_ht: number; purchase_price_ht: number; brand: string | null }
export type Bon = {
  planned_id: string | null; client_id: string | null; client_name: string | null; site: Site
  equipment_id: string | null; equipment_label: string | null; brand: string | null
  visit_date: string; visit_type: string; coverage_tier: string | null
  panne: string; travail: string; pieces: Piece[]; temps_min: number
  resultat: 'resolu' | 'piece_a_commander' | 'non_resolu' | 'devis_a_faire'
  fluide: { manipule: boolean; gaz: string | null; kg: number | null }
}
export type BonResult = {
  mode: 'llm' | 'regles'; transcript: string; bon: Bon
  garantie: { eligible: boolean; fabricant: string | null; jours_restants: number | null; montant_eur: number; date_limite: string | null; procedure: string | null; pieces: string[]; fin_garantie: string | null }
  facture: { a_facturer: boolean; motif: string; montant_ht: number; lignes: { label: string; montant: number }[] }
  devis: { necessaire: boolean; motif: string | null }
  actions_creees: number[]
}

type Context = {
  planned_id: string | null; site: Site; scheduled_date: string; client_id: string | null; client_name: string | null
  equipment_id: string | null; visit_type: string; brand: string | null; model: string | null; equipment_type: string | null
  commissioned_on: string | null; refrigerant: string | null; charge_kg: number | null; tier: string | null; contract_status: string | null
}

async function loadContext(plannedId: string | null): Promise<Context | null> {
  if (!plannedId) return null
  const rows = await sql`
    select s.planned_id, s.site, s.scheduled_date::text as scheduled_date, s.client_id,
           coalesce(c.name, s.client_name) as client_name, s.equipment_id, s.visit_type,
           e.brand, e.model, e.equipment_type, e.commissioned_on::text as commissioned_on, e.refrigerant, e.charge_kg,
           k.tier, k.status as contract_status
    from brevane.scheduled_interventions s
    left join brevane.clients c on c.client_id = s.client_id
    left join brevane.equipment e on e.equipment_id = s.equipment_id
    left join brevane.contracts k on k.contract_id = e.contract_id
    where s.planned_id = ${plannedId}`
  if (!rows.length) return null
  const r = rows[0]
  return { ...(r as unknown as Context), charge_kg: r.charge_kg == null ? null : Number(r.charge_kg) }
}

async function candidateParts(brand: string | null) {
  const rows = await sql`
    select part_ref, label, family, brand, sale_price_ht, purchase_price_ht
    from brevane.parts_catalog
    where brand is null or brand = '' or brand = ${brand ?? ''}
    order by family, part_ref`
  return rows.map((r) => ({
    part_ref: String(r.part_ref), label: String(r.label), family: String(r.family), brand: r.brand ? String(r.brand) : null,
    sale_price_ht: Number(r.sale_price_ht), purchase_price_ht: Number(r.purchase_price_ht),
  }))
}

// ---------- Extraction par règles (secours sans modèle) ----------
const FAMILY_WORDS: [RegExp, string][] = [
  [/ventil|ventilo/i, 'VEVAP'], [/joint/i, 'JOINT'], [/thermostat/i, 'THERM'], [/sonde/i, 'SONDE'],
  [/r[ée]gulat|carte/i, 'REGUL'], [/compresseur/i, 'COMP'], [/pompe/i, 'POMPE'], [/[ée]lectrovanne/i, 'ELECV'],
  [/condensateur/i, 'CONDO'], [/contacteur|relais/i, 'CONTA'], [/filtre|d[ée]shydrat/i, 'FILTR'],
  [/r[ée]sistance|d[ée]givr/i, 'RESIS'], [/d[ée]tendeur/i, 'DETEN'], [/charni[èe]re|ferme-porte/i, 'CHARN'],
]
const NUMBERS: Record<string, number> = { une: 1, un: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, dix: 10, quinze: 15, vingt: 20, trente: 30, quarante: 40, cinquante: 50 }
const num = (w: string) => (/^\d+$/.test(w) ? Number(w) : NUMBERS[w.toLowerCase()] ?? NaN)

function minutesFromText(t: string): number | null {
  const s = t.toLowerCase()
  let m = s.match(/(\d+)\s*h\s*(\d{1,2})?/)
  if (m) return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0)
  m = s.match(/(\w+)\s+heures?(?:\s+et)?\s*(\w+)?/)
  if (m && !isNaN(num(m[1]))) {
    const extra = m[2] === 'demie' ? 30 : m[2] && !isNaN(num(m[2])) ? num(m[2]) : 0
    return num(m[1]) * 60 + extra
  }
  m = s.match(/(\d+)\s*min/)
  if (m) return Number(m[1])
  return null
}

function rulesExtract(text: string, parts: Awaited<ReturnType<typeof candidateParts>>, brand: string | null) {
  const pieces: { part_ref: string; quantity: number; a_commander: boolean }[] = []
  for (const sentence of text.split(/[.;,]| et /i)) {
    for (const [re, family] of FAMILY_WORDS) {
      if (!re.test(sentence)) continue
      const pick = parts.find((p) => p.family === family && p.brand === brand) ?? parts.find((p) => p.family === family)
      if (pick && !pieces.some((x) => x.part_ref === pick.part_ref)) {
        pieces.push({ part_ref: pick.part_ref, quantity: 1, a_commander: /command|pas en stock|manque/i.test(sentence) })
      }
    }
  }
  const temp = text.match(/(\d+)\s*degr[ée]s?\s*au lieu de\s*(\d+)/i)
  const resultat = /devis|remplacer l.appareil|irr[ée]parable/i.test(text) ? 'devis_a_faire'
    : pieces.some((p) => p.a_commander) ? 'piece_a_commander'
    : /pas r[ée]gl[ée]|toujours en panne|non r[ée]solu/i.test(text) ? 'non_resolu' : 'resolu'
  return {
    panne: temp ? `${temp[1]} °C au lieu de ${temp[2]} °C` : text.split(/[.]/)[0].slice(0, 120),
    travail: pieces.length ? 'Remplacement : ' + pieces.map((p) => parts.find((x) => x.part_ref === p.part_ref)?.label).join(', ') : 'Diagnostic et réglage',
    pieces,
    temps_min: minutesFromText(text) ?? 60,
    resultat: resultat as Bon['resultat'],
    fluide: { manipule: /recharg|gaz ajout|fluide ajout/i.test(text) && !/pas touch[ée] au gaz/i.test(text), gaz: null, kg: null },
  }
}

// ---------- Extraction par le modèle ----------
const BON_TOOL = {
  name: 'bon_intervention',
  description: "Bon d'intervention structuré à partir du compte rendu oral d'un technicien frigoriste.",
  input_schema: {
    type: 'object',
    properties: {
      panne: { type: 'string', description: 'Panne constatée, courte, en français (ex. « 9 °C au lieu de 3 °C »).' },
      travail: { type: 'string', description: 'Travail effectué, une phrase.' },
      pieces: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            part_ref: { type: 'string', description: 'Référence EXACTE choisie dans la liste fournie.' },
            quantity: { type: 'number' },
            a_commander: { type: 'boolean', description: 'true si la pièce manque et doit être commandée.' },
          },
          required: ['part_ref', 'quantity', 'a_commander'],
        },
      },
      temps_min: { type: 'integer', description: 'Temps passé sur place en minutes.' },
      resultat: { type: 'string', enum: ['resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire'] },
      fluide_manipule: { type: 'boolean' },
      fluide_kg: { type: ['number', 'null'] },
    },
    required: ['panne', 'travail', 'pieces', 'temps_min', 'resultat', 'fluide_manipule'],
  },
}

type LlmBon = { panne: string; travail: string; pieces: { part_ref: string; quantity: number; a_commander: boolean }[]; temps_min: number; resultat: Bon['resultat']; fluide_manipule: boolean; fluide_kg?: number | null }

async function llmExtract(text: string, ctx: Context | null, parts: Awaited<ReturnType<typeof candidateParts>>) {
  const machine = ctx ? `${ctx.equipment_type ?? 'machine'} ${ctx.brand ?? ''} ${ctx.model ?? ''}, fluide ${ctx.refrigerant ?? 'inconnu'}` : 'inconnue'
  const catalogue = parts.map((p) => `${p.part_ref} | ${p.label} | ${p.family}`).join('\n')
  return extract<LlmBon>(
    "Tu remplis le bon d'intervention d'un technicien frigoriste français à partir de ce qu'il a dicté dans son camion. " +
      "N'invente rien : seulement ce qui est dit. Un technicien ne dit jamais les références : pour chaque pièce qu'il cite " +
      "(« le ventilateur », « le joint »…), choisis TOI-MÊME la référence la plus proche dans le catalogue fourni (bonne famille ; " +
      "si la pièce appartient à la machine, la marque de la machine, sinon une référence universelle UNI). C'est attendu, ne demande pas de confirmation. " +
      "N'ajoute aucune pièce qui n'est pas citée. Texte court, sans commentaire.",
    `Machine : ${machine}\nCatalogue des pièces possibles :\n${catalogue}\n\nCe que le technicien a dicté :\n« ${text} »`,
    BON_TOOL,
  )
}

// ---------- Calculs métier ----------
// rules : extraction par règles seulement (rapide, déterministe), utilisée par la page /histoire.
export async function analyseBon(input: { text: string; planned_id?: string | null; technician_id?: string | null; rules?: boolean }): Promise<BonResult> {
  const text = input.text.trim()
  const ctx = await loadContext(input.planned_id ?? null)
  const brand = ctx?.brand ?? null
  const parts = await candidateParts(brand)
  let mode: 'llm' | 'regles' = 'regles'
  let raw: ReturnType<typeof rulesExtract>
  if (hasLlm() && !input.rules) {
    try {
      const r = await llmExtract(text, ctx, parts)
      const rules = rulesExtract(text, parts, brand)
      const llmPieces = (r.pieces ?? []).filter((p) => parts.some((x) => x.part_ref === p.part_ref))
      raw = { panne: r.panne, travail: r.travail, pieces: llmPieces.length ? llmPieces : rules.pieces, temps_min: r.temps_min || rules.temps_min, resultat: r.resultat, fluide: { manipule: r.fluide_manipule, gaz: null, kg: r.fluide_kg ?? null } }
      mode = 'llm'
    } catch {
      raw = rulesExtract(text, parts, brand)
    }
  } else raw = rulesExtract(text, parts, brand)
  return finalize(text, mode, raw, ctx, parts)
}

/** Recalcule côté serveur garantie et facture à partir d'un bon (éventuellement modifié par le technicien).
 *  Seuls les champs saisissables sont repris ; les prix viennent toujours de la base. */
export async function recomputeBon(r: BonResult): Promise<BonResult> {
  const ctx = await loadContext(r.bon?.planned_id ?? null)
  const parts = await candidateParts(ctx?.brand ?? null)
  const b = r.bon
  const raw = {
    panne: String(b?.panne ?? '').slice(0, 300), travail: String(b?.travail ?? '').slice(0, 500),
    pieces: (b?.pieces ?? []).map((p) => ({ part_ref: String(p.part_ref), quantity: Math.min(Math.max(Number(p.quantity) || 1, 1), 20), a_commander: Boolean(p.a_commander) })),
    temps_min: Math.min(Math.max(Number(b?.temps_min) || 60, 1), 600),
    resultat: (['resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire'].includes(String(b?.resultat)) ? b.resultat : 'resolu') as Bon['resultat'],
    fluide: { manipule: Boolean(b?.fluide?.manipule), gaz: null, kg: b?.fluide?.kg ?? null },
  }
  return finalize(String(r.transcript ?? '').slice(0, 4000), r.mode === 'llm' ? 'llm' : 'regles', raw, ctx, parts)
}

function finalize(text: string, mode: 'llm' | 'regles', raw: ReturnType<typeof rulesExtract>, ctx: Context | null, parts: Awaited<ReturnType<typeof candidateParts>>): BonResult {
  const brand = ctx?.brand ?? null
  const site: Site = (ctx?.site as Site) ?? 'lyon'
  const visitDate = ctx?.scheduled_date ?? REFERENCE_DATE
  const coverage = ctx?.contract_status === 'actif' ? ctx.tier : null
  const pieces: Piece[] = raw.pieces
    .map((p) => {
      const c = parts.find((x) => x.part_ref === p.part_ref)
      return c ? { ...c, quantity: p.quantity || 1, a_commander: p.a_commander } : null
    })
    .filter((p): p is Piece => p !== null)

  const bon: Bon = {
    planned_id: ctx?.planned_id ?? null, client_id: ctx?.client_id ?? null, client_name: ctx?.client_name ?? null, site,
    equipment_id: ctx?.equipment_id ?? null,
    equipment_label: ctx ? [ctx.equipment_type, ctx.brand, ctx.model].filter(Boolean).join(' ') : null,
    brand, visit_date: visitDate, visit_type: ctx?.visit_type ?? 'depannage', coverage_tier: coverage,
    panne: raw.panne, travail: raw.travail, pieces, temps_min: raw.temps_min, resultat: raw.resultat,
    fluide: { manipule: raw.fluide.manipule, gaz: raw.fluide.manipule ? ctx?.refrigerant ?? null : null, kg: raw.fluide.kg },
  }

  // Garantie fabricant : pièce de la marque de la machine, non consommable, dans la durée de garantie.
  const months = brand ? WARRANTY_MONTHS[brand] : undefined
  const warrantyEnd = ctx?.commissioned_on && months ? addMonths(ctx.commissioned_on, months) : null
  const underWarranty = Boolean(warrantyEnd && visitDate <= warrantyEnd && ctx?.commissioned_on && visitDate >= ctx.commissioned_on)
  const warrantyParts = underWarranty
    ? pieces.filter((p) => p.brand === brand && !CONSUMABLE_FAMILIES.includes(p.family) && !p.a_commander)
    : []
  const claimDeadline = addDays(visitDate, WARRANTY_CLAIM_DAYS)
  const garantie = {
    eligible: warrantyParts.length > 0,
    fabricant: warrantyParts.length ? brand : null,
    jours_restants: warrantyParts.length ? daysBetween(REFERENCE_DATE > visitDate ? REFERENCE_DATE : visitDate, claimDeadline) : null,
    montant_eur: Math.round(warrantyParts.reduce((s, p) => s + p.purchase_price_ht * p.quantity, 0) * 100) / 100 + (warrantyParts.length ? WARRANTY_LABOUR_ALLOWANCE : 0),
    date_limite: warrantyParts.length ? claimDeadline : null,
    procedure: warrantyParts.length && brand ? WARRANTY_HOW[brand] ?? null : null,
    pieces: warrantyParts.map((p) => p.label),
    fin_garantie: warrantyEnd,
  }

  // Facture client selon la grille 2026 et la couverture du contrat (pièces sous garantie non facturées).
  const rate = RATES[site]
  const lignes: { label: string; montant: number }[] = []
  const billedParts = pieces.filter((p) => !p.a_commander && !warrantyParts.includes(p))
  const hours = labourHours(bon.temps_min)
  const isRevisit = bon.visit_type === 'revisite'
  if (!coverage && !isRevisit) lignes.push({ label: `Déplacement ${rate.label}`, montant: rate.travel })
  if (!coverage || coverage === 'Essentiel') lignes.push({ label: `Main d'œuvre ${String(hours).replace('.', ',')} h × ${rate.labourPerHour} €`, montant: hours * rate.labourPerHour })
  if (coverage !== 'Premium') for (const p of billedParts) lignes.push({ label: `${p.label} × ${p.quantity}`, montant: Math.round(p.sale_price_ht * p.quantity * 100) / 100 })
  for (const p of warrantyParts) lignes.push({ label: `${p.label} (garantie ${brand}, réclamée au fabricant)`, montant: 0 })
  const montant = Math.round(lignes.reduce((s, l) => s + l.montant, 0) * 100) / 100
  const facture = {
    a_facturer: montant > 0,
    motif: coverage ? `Sous contrat ${coverage}` : 'Hors contrat',
    montant_ht: montant,
    lignes,
  }
  const devis = { necessaire: bon.resultat === 'devis_a_faire', motif: bon.resultat === 'devis_a_faire' ? 'Appareil à remplacer selon le technicien' : null }

  return { mode, transcript: text, bon, garantie, facture, devis, actions_creees: [] }
}

// ---------- Confirmation : création des actions à valider au bureau ----------
export async function confirmBon(r: BonResult, technicianId: string | null): Promise<number[]> {
  const b = r.bon
  const src = b.planned_id ?? `texte-${Date.now()}`
  const ids: number[] = []
  const insert = async (a: { agent: string; kind: string; title: string; detail: string; amount: number | null; priority: number; due_on?: string | null; draft: unknown }) => {
    const rows = await sql`
      insert into brevane.agent_actions (agent, kind, site, client_id, title, detail, draft, amount_eur, recurring, source_table, source_id, priority, due_on, status)
      values (${a.agent}, ${a.kind}, ${b.site}, ${b.client_id}, ${a.title}, ${a.detail}, ${sql.json(a.draft as never)}, ${a.amount}, false, 'bon_vocal', ${src}, ${a.priority}, ${a.due_on ?? null}, 'en_attente')
      on conflict (agent, kind, source_table, source_id) do update
        set title = excluded.title, detail = excluded.detail, draft = excluded.draft, amount_eur = excluded.amount_eur,
            status = 'en_attente', decided_by = null, decided_at = null, created_at = now()
      returning id`
    ids.push(Number(rows[0].id))
  }
  const client = b.client_name ?? 'client'
  if (r.facture.a_facturer) {
    await insert({
      agent: 'facturation', kind: 'facture_du_jour', priority: 80, amount: r.facture.montant_ht,
      title: `Facture prête : ${client}`,
      detail: `Bon dicté par le technicien${technicianId ? ` (${technicianId})` : ''} le ${b.visit_date.split('-').reverse().join('/')}. ${r.facture.motif}. Facture préparée le jour même au lieu d'attendre la ressaisie.`,
      draft: { lignes: r.facture.lignes, montant_ht: r.facture.montant_ht, bon: b },
    })
  }
  if (r.garantie.eligible) {
    await insert({
      agent: 'garanties', kind: 'reclamation_garantie', priority: 90, amount: r.garantie.montant_eur, due_on: r.garantie.date_limite,
      title: `Réclamer la garantie ${r.garantie.fabricant} : ${r.garantie.pieces.join(', ')}`,
      detail: `Machine sous garantie jusqu'au ${r.garantie.fin_garantie?.split('-').reverse().join('/')}. À déposer avant le ${r.garantie.date_limite?.split('-').reverse().join('/')} (${r.garantie.procedure}).`,
      draft: { fabricant: r.garantie.fabricant, pieces: r.garantie.pieces, montant_eur: r.garantie.montant_eur, equipment_id: b.equipment_id, procedure: r.garantie.procedure },
    })
  }
  if (r.devis.necessaire) {
    await insert({
      agent: 'bon_vocal', kind: 'devis_remplacement', priority: 70, amount: null,
      title: `Devis de remplacement à préparer : ${client}`,
      detail: `${b.equipment_label ?? 'Appareil'} : ${b.panne}. Le technicien recommande le remplacement.`,
      draft: { bon: b },
    })
  }
  await insert({
    agent: 'bon_vocal', kind: 'bon_intervention', priority: 40, amount: null,
    title: `Bon d'intervention reçu : ${client}`,
    detail: `${b.panne} · ${b.travail} · ${b.temps_min} min sur place.`,
    draft: { bon: b, transcript: r.transcript, mode: r.mode },
  })
  return ids
}
