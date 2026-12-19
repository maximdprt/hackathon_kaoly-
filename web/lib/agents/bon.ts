import 'server-only'
import { sql } from '../db'
import {
  CONSUMABLE_FAMILIES, RATES, REFERENCE_DATE, WARRANTY_CLAIM_DAYS, WARRANTY_HOW, WARRANTY_LABOUR_ALLOWANCE,
  WARRANTY_MONTHS, addDays, addMonths, daysBetween, isoDate, labourHours, type Site,
} from './config'
import { extract, hasLlm, type ImageInput } from './llm'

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
  devis: { necessaire: boolean; motif: string | null; estimation: QuoteEstimate | null }
  /** Destinataire des messages préparés pour le client (fiche client). */
  contact: { nom: string | null; email: string | null }
  photo: PhotoInfo | null
  score: Score
  compte_rendu_client: string
  actions_creees: number[]
}
/** Devis brouillon chiffré à partir des devis passés réels (médiane des devis du même type de travaux). */
export type QuoteEstimate = { work_type: string; montant_ht: number; bas_ht: number; haut_ht: number; comparables: number; acceptes: number; perimetre: 'site' | 'groupe' }
/** Ce que le modèle a lu sur la photo jointe, réconcilié avec la machine de l'intervention. */
export type PhotoInfo = {
  jointe: boolean; lue: boolean; message: string | null
  marque: string | null; modele: string | null; numero_serie: string | null; fluide: string | null; charge_kg: number | null
  piece_visible: string | null; etat_constate: string | null
  correspond: boolean | null; ecarts: string[]
}
export type Score = { total: number; criteres: { id: string; label: string; points: number; max: number; ok: boolean; detail: string }[]; conseil: string | null }

type Context = {
  planned_id: string | null; site: Site; scheduled_date: string; client_id: string | null; client_name: string | null
  equipment_id: string | null; visit_type: string; brand: string | null; model: string | null; equipment_type: string | null
  commissioned_on: string | null; refrigerant: string | null; charge_kg: number | null; tier: string | null; contract_status: string | null
  serial_number: string | null; contact_name: string | null; email: string | null
}

async function loadContext(plannedId: string | null): Promise<Context | null> {
  if (!plannedId) return null
  const rows = await sql`
    select s.planned_id, s.site, s.scheduled_date::text as scheduled_date, s.client_id,
           coalesce(c.name, s.client_name) as client_name, s.equipment_id, s.visit_type,
           e.brand, e.model, e.serial_number, e.equipment_type, e.commissioned_on::text as commissioned_on, e.refrigerant, e.charge_kg,
           k.tier, k.status as contract_status, c.contact_name, c.email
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
    panne: temp ? `${temp[1]} °C instead of ${temp[2]} °C` : text.split(/[.]/)[0].slice(0, 120),
    travail: pieces.length ? 'Replaced: ' + pieces.map((p) => parts.find((x) => x.part_ref === p.part_ref)?.label).join(', ') : 'Diagnosis and adjustment',
    pieces,
    temps_min: minutesFromText(text) ?? 60,
    temps_renseigne: minutesFromText(text) != null,
    resultat: resultat as Bon['resultat'],
    fluide: { manipule: /recharg|gaz ajout|fluide ajout/i.test(text) && !/pas touch[ée] au gaz/i.test(text), gaz: null, kg: null },
  }
}

// ---------- Extraction par le modèle ----------
const BON_TOOL = {
  name: 'bon_intervention',
  description: "Structured job sheet built from a refrigeration technician's spoken report.",
  input_schema: {
    type: 'object',
    properties: {
      panne: { type: 'string', description: 'Fault found, short, in English (e.g. "9 °C instead of 3 °C").' },
      travail: { type: 'string', description: 'Work done, one sentence, in English.' },
      pieces: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            part_ref: { type: 'string', description: 'EXACT reference picked from the list provided.' },
            quantity: { type: 'number' },
            a_commander: { type: 'boolean', description: 'true if the part is missing and must be ordered.' },
          },
          required: ['part_ref', 'quantity', 'a_commander'],
        },
      },
      temps_min: { type: 'integer', description: 'Time spent on site, in minutes.' },
      resultat: { type: 'string', enum: ['resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire'] },
      fluide_manipule: { type: 'boolean' },
      fluide_kg: { type: ['number', 'null'] },
      photo: {
        type: 'object',
        description: "Only if a photo is attached: what is READABLE on the photo (rating plate, part, installation). null for anything unreadable; invent nothing.",
        properties: {
          marque: { type: ['string', 'null'] }, modele: { type: ['string', 'null'] }, numero_serie: { type: ['string', 'null'] },
          fluide: { type: ['string', 'null'], description: 'Refrigerant written on the plate (e.g. R744).' },
          charge_kg: { type: ['number', 'null'], description: 'Refrigerant charge written on the plate, in kg.' },
          piece_visible: { type: ['string', 'null'], description: 'Visible part, in English, short.' },
          etat_constate: { type: ['string', 'null'], description: "Visible condition (wear, frost, leak, corrosion…), one short sentence in English, or null." },
        },
      },
    },
    required: ['panne', 'travail', 'pieces', 'temps_min', 'resultat', 'fluide_manipule'],
  },
}

type LlmPhoto = { marque?: string | null; modele?: string | null; numero_serie?: string | null; fluide?: string | null; charge_kg?: number | null; piece_visible?: string | null; etat_constate?: string | null }
type LlmBon = { panne: string; travail: string; pieces: { part_ref: string; quantity: number; a_commander: boolean }[]; temps_min: number; resultat: Bon['resultat']; fluide_manipule: boolean; fluide_kg?: number | null; photo?: LlmPhoto | null }

async function llmExtract(text: string, ctx: Context | null, parts: Awaited<ReturnType<typeof candidateParts>>, photo: ImageInput | null) {
  const machine = ctx ? `${ctx.equipment_type ?? 'machine'} ${ctx.brand ?? ''} ${ctx.model ?? ''}, refrigerant ${ctx.refrigerant ?? 'unknown'}` : 'unknown'
  const catalogue = parts.map((p) => `${p.part_ref} | ${p.label} | ${p.family}`).join('\n')
  return extract<LlmBon>(
    "You fill in the job sheet of a French refrigeration technician from what they dictated in their van. " +
      "The dictation is usually in French (e.g. « le ventilateur », « le joint », « deux heures et demie »): understand it, but write every text field in English. " +
      "Invent nothing: only what is said. A technician never says part references: for each part they mention, " +
      "pick YOURSELF the closest reference in the catalogue provided (right family; " +
      "if the part belongs to the machine, the machine's brand, otherwise a universal UNI reference). This is expected, do not ask for confirmation. " +
      "Add no part that is not mentioned. Short text, no commentary." +
      (photo ? " A photo taken on site is attached (rating plate, part or installation): fill the photo field with what is READABLE " +
        "(brand, model, serial number, refrigerant, charge, visible part, condition), copied exactly, null if unreadable. " +
        "You may use it to complete fault and work, without contradicting the technician." : ''),
    `Machine: ${machine}\nCatalogue of possible parts:\n${catalogue}\n\n` +
      (text ? `What the technician dictated:\n"${text}"` : "The technician dictated nothing: they only sent the photo. Infer fault and work from what is visible, without inventing (\"To be specified\" otherwise). temps_min = 0 if unknown."),
    BON_TOOL,
    photo ? 35000 : 20000,
    photo ? [photo] : [],
  )
}

// ---------- Calculs métier ----------
// rules : extraction par règles seulement (rapide, déterministe), utilisée par la page /histoire.
export async function analyseBon(input: { text: string; planned_id?: string | null; technician_id?: string | null; rules?: boolean; photo?: ImageInput | null }): Promise<BonResult> {
  const text = input.text.trim()
  const photo = input.photo ?? null
  const ctx = await loadContext(input.planned_id ?? null)
  const brand = ctx?.brand ?? null
  const parts = await candidateParts(brand)
  let mode: 'llm' | 'regles' = 'regles'
  let raw: ReturnType<typeof rulesExtract>
  let photoInfo: PhotoInfo | null = photo ? emptyPhoto("Photo received but not read: reading photos needs the AI model, unavailable here. The job sheet is filled from the text.") : null
  if (hasLlm() && !input.rules) {
    try {
      const r = await llmExtract(text, ctx, parts, photo)
      const rules = rulesExtract(text, parts, brand)
      const llmPieces = (r.pieces ?? []).filter((p) => parts.some((x) => x.part_ref === p.part_ref))
      const temps = r.temps_min || rules.temps_min
      raw = { panne: r.panne, travail: r.travail, pieces: llmPieces.length ? llmPieces : rules.pieces, temps_min: temps, temps_renseigne: Boolean(r.temps_min) || rules.temps_renseigne, resultat: r.resultat, fluide: { manipule: r.fluide_manipule, gaz: null, kg: r.fluide_kg ?? null } }
      mode = 'llm'
      if (photo) photoInfo = readPhoto(r.photo ?? null, ctx)
    } catch {
      raw = rulesExtract(text, parts, brand)
      if (photo) photoInfo = emptyPhoto("Photo received but reading failed (AI model unavailable). The job sheet is filled from the text.")
    }
  } else raw = rulesExtract(text, parts, brand)
  return withQuote(finalize(text, mode, raw, ctx, parts, photoInfo), ctx)
}

function emptyPhoto(message: string | null): PhotoInfo {
  return { jointe: true, lue: false, message, marque: null, modele: null, numero_serie: null, fluide: null, charge_kg: null, piece_visible: null, etat_constate: null, correspond: null, ecarts: [] }
}
const norm = (v: unknown) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toUpperCase()
const clean = (v: unknown, max = 120) => (v == null || String(v).trim() === '' ? null : String(v).trim().slice(0, max))

/** Réconcilie la plaque lue sur la photo avec la machine prévue pour l'intervention. */
function readPhoto(p: LlmPhoto | null, ctx: Context | null): PhotoInfo {
  const info = emptyPhoto(null)
  if (!p) return { ...info, message: "Nothing readable on the photo." }
  info.marque = clean(p.marque); info.modele = clean(p.modele); info.numero_serie = clean(p.numero_serie); info.fluide = clean(p.fluide, 20)
  info.charge_kg = p.charge_kg == null || isNaN(Number(p.charge_kg)) ? null : Number(p.charge_kg)
  info.piece_visible = clean(p.piece_visible); info.etat_constate = clean(p.etat_constate, 200)
  info.lue = Boolean(info.marque || info.modele || info.numero_serie || info.fluide || info.piece_visible || info.etat_constate)
  if (!info.lue) return { ...info, message: "Nothing readable on the photo." }
  const compared: [string, string | null, string | null | undefined][] = [
    ['Brand', info.marque, ctx?.brand], ['Model', info.modele, ctx?.model], ['Serial no.', info.numero_serie, ctx?.serial_number], ['Refrigerant', info.fluide, ctx?.refrigerant],
  ]
  let n = 0
  for (const [label, read, expected] of compared) {
    if (!read || !expected) continue
    n++
    if (norm(read) !== norm(expected)) info.ecarts.push(`${label}: photo "${read}", record "${expected}"`)
  }
  if (ctx?.charge_kg && info.charge_kg != null) {
    n++
    if (Math.abs(ctx.charge_kg - info.charge_kg) > 0.01) info.ecarts.push(`Charge: photo ${info.charge_kg} kg, record ${ctx.charge_kg} kg`)
  }
  info.correspond = n ? info.ecarts.length === 0 : null
  info.message = info.correspond === false ? "The plate does not match the scheduled machine: check you are on the right unit, otherwise the office will fix the record."
    : info.correspond ? 'Plate matches the machine record.' : null
  return info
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
    temps_renseigne: Boolean(Number(b?.temps_min)) && (r.score?.criteres?.find((c) => c.id === 'temps')?.ok ?? true),
    resultat: (['resolu', 'piece_a_commander', 'non_resolu', 'devis_a_faire'].includes(String(b?.resultat)) ? b.resultat : 'resolu') as Bon['resultat'],
    fluide: { manipule: Boolean(b?.fluide?.manipule), gaz: null, kg: b?.fluide?.kg ?? null },
  }
  // La photo n'est pas renvoyée par le navigateur : on reprend ce qui en a été lu, nettoyé, et on re-réconcilie.
  const ph = r.photo
  const photo = ph?.jointe ? (ph.lue ? readPhoto(ph, ctx) : emptyPhoto(clean(ph.message, 300))) : null
  return withQuote(finalize(String(r.transcript ?? '').slice(0, 4000), r.mode === 'llm' ? 'llm' : 'regles', raw, ctx, parts, photo), ctx)
}

function finalize(text: string, mode: 'llm' | 'regles', raw: ReturnType<typeof rulesExtract>, ctx: Context | null, parts: Awaited<ReturnType<typeof candidateParts>>, photo: PhotoInfo | null = null): BonResult {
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
  if (!coverage && !isRevisit) lignes.push({ label: `Travel ${rate.label}`, montant: rate.travel })
  if (!coverage || coverage === 'Essentiel') lignes.push({ label: `Labour ${hours} h × ${rate.labourPerHour} €`, montant: hours * rate.labourPerHour })
  if (coverage !== 'Premium') for (const p of billedParts) lignes.push({ label: `${p.label} × ${p.quantity}`, montant: Math.round(p.sale_price_ht * p.quantity * 100) / 100 })
  for (const p of warrantyParts) lignes.push({ label: `${p.label} (${brand} warranty, claimed from manufacturer)`, montant: 0 })
  const montant = Math.round(lignes.reduce((s, l) => s + l.montant, 0) * 100) / 100
  const facture = {
    a_facturer: montant > 0,
    motif: coverage ? `Under ${coverage} contract` : 'No contract',
    montant_ht: montant,
    lignes,
  }
  // Devis : le technicien conclut « devis à faire » ou conseille de remplacer l'appareil.
  const replace = REPLACE.test([text, bon.travail, bon.panne].join(' '))
  const necessaire = bon.resultat === 'devis_a_faire' || replace
  const devis = { necessaire, motif: necessaire ? (bon.resultat === 'devis_a_faire' ? 'Quote needed per the technician' : 'Replacement advised by the technician') : null, estimation: null }

  const score = scoreBon(bon, raw.temps_renseigne, photo, Boolean(months))
  return { mode, transcript: text, bon, garantie, facture, devis, photo, score, compte_rendu_client: clientReport(bon), contact: { nom: ctx?.contact_name ?? null, email: ctx?.email ?? null }, actions_creees: [] }
}

// ---------- Devis automatique : médiane des devis passés du même type de travaux ----------
const REPLACE = /remplacer (?:l['’]appareil|la machine|l['’][ée]quipement|le groupe|l['’]armoire|la vitrine|la chambre|la cellule|la saladette|le meuble)|remplacement (?:de l['’]appareil|de la machine|conseill|recommand|[àa] pr[ée]voir|n[ée]cessaire)|(?:appareil|machine) (?:hors d['’]usage|irr[ée]parable|[àa] remplacer|en fin de vie)|irr[ée]parable/i
const MIN_SITE = 10, MIN_GROUP = 5 // seuils de fiabilité : nombre minimal de devis comparables
const upperFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
async function withQuote(r: BonResult, ctx: Context | null): Promise<BonResult> {
  if (!r.devis.necessaire) return r
  const types = [ctx?.equipment_type ? 'Remplacement ' + lowerFirst(ctx.equipment_type) : null, 'Remplacement équipement'].filter((t): t is string => Boolean(t))
  const rows = await sql`
    select work_type, same, count(*)::int n, count(*) filter (where status = 'accepte')::int acceptes,
           percentile_cont(.5) within group (order by amount_ht) med,
           percentile_cont(.25) within group (order by amount_ht) p25,
           percentile_cont(.75) within group (order by amount_ht) p75
    from (select *, site = ${r.bon.site} as same from brevane.quotes
          where work_type = any(${types}) and amount_ht > 0 and status <> 'a_envoyer' and requested_on <= ${REFERENCE_DATE}::date) q
    group by grouping sets ((work_type, same), (work_type))`
  for (const t of types) {
    const site = rows.find((x) => x.work_type === t && x.same === true)
    const group = rows.find((x) => x.work_type === t && x.same === null)
    const pick = site && Number(site.n) >= MIN_SITE ? { row: site, perimetre: 'site' as const } : group && Number(group.n) >= MIN_GROUP ? { row: group, perimetre: 'groupe' as const } : null
    if (!pick) continue
    const e = pick.row
    r.devis.estimation = {
      work_type: upperFirst(t), montant_ht: Math.round(Number(e.med)), bas_ht: Math.round(Number(e.p25)), haut_ht: Math.round(Number(e.p75)),
      comparables: Number(e.n), acceptes: Number(e.acceptes), perimetre: pick.perimetre,
    }
    break
  }
  return r
}

// ---------- Score du bon (sans IA) : un bon complet se facture et se défend en garantie ----------
const described = (s: string) => s.trim().length >= 8 && !/^[àa] pr[ée]ciser/i.test(s.trim())
function scoreBon(b: Bon, tempsRenseigne: boolean, photo: PhotoInfo | null, brandWarranty: boolean): Score {
  const piecesOk = b.pieces.every((p) => p.part_ref)
  const criteres = [
    { id: 'machine', label: 'Machine identified', max: 15, ok: Boolean(b.equipment_id) || Boolean(photo?.lue && (photo.numero_serie || photo.modele)),
      detail: b.equipment_id ? b.equipment_id : photo?.lue ? 'Read from the plate' : 'No machine linked' },
    { id: 'panne', label: 'Fault described', max: 15, ok: described(b.panne), detail: described(b.panne) ? 'Precise finding' : 'Fault to specify' },
    { id: 'travail', label: 'Work described', max: 15, ok: described(b.travail), detail: described(b.travail) ? 'Work detailed' : 'Work to specify' },
    { id: 'pieces', label: 'Parts referenced', max: 15, ok: piecesOk, detail: b.pieces.length ? `${b.pieces.length} catalogue ref.` : 'No part fitted' },
    { id: 'temps', label: 'Time recorded', max: 10, ok: tempsRenseigne, detail: tempsRenseigne ? `${b.temps_min} min` : 'Not stated: 1 h by default' },
    { id: 'resultat', label: 'Outcome stated', max: 10, ok: Boolean(b.resultat), detail: b.resultat === 'resolu' ? 'Resolved' : 'Follow-up needed' },
    { id: 'photo', label: 'Photo attached', max: 10, ok: Boolean(photo?.jointe), detail: photo?.lue ? 'Plate or part read' : photo?.jointe ? 'Attached' : 'No photo' },
    { id: 'fluide', label: 'Refrigerant recorded', max: 10, ok: !b.fluide.manipule || b.fluide.kg != null,
      detail: !b.fluide.manipule ? 'Not handled' : b.fluide.kg != null ? `${b.fluide.kg} kg ${b.fluide.gaz ?? ''}`.trim() : 'Quantity missing (F-gas register)' },
  ].map((c) => ({ ...c, points: c.ok ? c.max : 0 }))
  const total = criteres.reduce((s, c) => s + c.points, 0)
  const ADVICE: Record<string, string> = {
    fluide: 'State the kg of refrigerant added: the F-gas register is mandatory.',
    photo: brandWarranty ? 'Add a photo of the rating plate to secure the warranty.' : 'Add a photo of the plate or the part: it is proof for the customer.',
    machine: 'Photograph the rating plate to identify the machine.',
    panne: 'Specify the fault found (temperature, symptom).',
    travail: 'Describe what you did in one sentence.',
    temps: 'Say how long you spent on site: labour is billed on actual time.',
    pieces: 'Name the parts fitted so they get invoiced.',
    resultat: 'Say whether it is fixed or a return visit is needed.',
  }
  const order = ['fluide', 'photo', 'machine', 'panne', 'travail', 'temps', 'pieces', 'resultat']
  const miss = order.find((id) => !criteres.find((c) => c.id === id)!.ok)
  return { total, criteres, conseil: miss ? ADVICE[miss] : null }
}

// ---------- Compte rendu client : court, vouvoiement, sans prix ----------
const RESULT_SENTENCE: Record<Bon['resultat'], string> = {
  resolu: 'The installation is working normally again.',
  piece_a_commander: 'A part has been ordered; we will come back to fit it as soon as it arrives and will contact you to book the visit.',
  non_resolu: 'The repair is not finished: we will get back to you shortly about the next visit.',
  devis_a_faire: 'Replacing the unit is recommended: we will send you a quote shortly.',
}
const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)
const noDot = (s: string) => s.trim().replace(/[.\s]+$/, '')
function clientReport(b: Bon): string {
  const day = b.visit_date.split('-').reverse().join('/')
  const machine = b.equipment_label ? `your ${lowerFirst(b.equipment_label)}` : 'your installation'
  const lines = [
    'Hello,',
    '',
    `Our technician visited on ${day} to work on ${machine}.`,
    described(b.panne) ? `Finding: ${lowerFirst(noDot(b.panne))}.` : null,
    described(b.travail) ? `Work carried out: ${lowerFirst(noDot(b.travail))}.` : null,
    b.pieces.filter((p) => !p.a_commander).length ? `Parts replaced: ${b.pieces.filter((p) => !p.a_commander).map((p) => lowerFirst(p.label)).join(', ')}.` : null,
    RESULT_SENTENCE[b.resultat],
    b.fluide.manipule ? 'The refrigerant handling has been logged in the regulatory register.' : null,
    '',
    'Please do not hesitate to contact us with any questions.',
    'Kind regards,',
    'The Brévane technical team',
  ]
  return lines.filter((l) => l !== null).join('\n')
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
  const client = b.client_name ?? 'customer'
  if (r.facture.a_facturer) {
    await insert({
      agent: 'facturation', kind: 'facture_du_jour', priority: 80, amount: r.facture.montant_ht,
      title: `Invoice ready: ${client}`,
      detail: `Job sheet dictated by the technician${technicianId ? ` (${technicianId})` : ''} on ${b.visit_date.split('-').reverse().join('/')}. ${r.facture.motif}. Invoice prepared the same day instead of waiting for re-entry.`,
      draft: { lignes: r.facture.lignes, montant_ht: r.facture.montant_ht, bon: b },
    })
  }
  if (r.garantie.eligible) {
    await insert({
      agent: 'garanties', kind: 'reclamation_garantie', priority: 90, amount: r.garantie.montant_eur, due_on: r.garantie.date_limite,
      title: `Claim the ${r.garantie.fabricant} warranty: ${r.garantie.pieces.join(', ')}`,
      detail: `Machine under warranty until ${r.garantie.fin_garantie?.split('-').reverse().join('/')}. File before ${r.garantie.date_limite?.split('-').reverse().join('/')} (${r.garantie.procedure}).`,
      draft: { fabricant: r.garantie.fabricant, pieces: r.garantie.pieces, montant_eur: r.garantie.montant_eur, equipment_id: b.equipment_id, procedure: r.garantie.procedure },
    })
  }
  const day = b.visit_date.split('-').reverse().join('/')
  const to = r.contact?.email ?? null
  const e = r.devis.estimation
  const scope = (x: QuoteEstimate) => `${x.comparables} ${x.perimetre === 'site' ? (b.site === 'idf' ? 'Paris' : 'Lyon') : 'group'} quotes`
  if (r.devis.necessaire) {
    await insert({
      agent: 'devis', kind: 'devis_remplacement', priority: 75, amount: e?.montant_ht ?? null,
      title: e ? `Quote prepared: ${client} · ${e.work_type.toLowerCase()}` : `Replacement quote to price: ${client}`,
      detail: `${b.equipment_label ?? 'Unit'}: ${b.panne}. ${r.devis.motif}.` +
        (e ? ` Proposed amount: median of ${scope(e)} "${e.work_type}" (half of quotes between €${e.bas_ht.toLocaleString('en-GB')} and €${e.haut_ht.toLocaleString('en-GB')} excl. VAT). Adjust before sending.` : ' No comparable quote in the database: to be priced at the office.'),
      draft: e ? { lignes: [{ label: `${e.work_type} · ${b.equipment_label ?? 'unit'} (median of ${scope(e)})`, montant: e.montant_ht }], montant_ht: e.montant_ht, estimation: e, bon: b } : { bon: b },
    })
  }
  // Messages au client : préparés ici, envoyés seulement après validation au bureau.
  await insert({
    agent: 'service_client', kind: 'compte_rendu_client', priority: 50, amount: null,
    title: `Report to send: ${client}`,
    detail: `By email${to ? ` to ${to}` : ' (address missing: none on the customer record)'}, written from the job sheet of ${day}. Nothing is sent without approval.`,
    draft: { canal: 'email', to, objet: `Report on our visit of ${day}`, texte: r.compte_rendu_client },
  })
  if (r.devis.necessaire) {
    const due = addDays(b.visit_date, 2)
    const machine = b.equipment_label ? `your ${lowerFirst(b.equipment_label)}` : 'your installation'
    await insert({
      agent: 'devis', kind: 'relance_devis', priority: 60, amount: null, due_on: due, // montant déjà porté par le devis : pas de double compte
      title: `Quote follow-up at D+2: ${client}`,
      detail: `Ready for ${due.split('-').reverse().join('/')}${to ? `, to ${to}` : ''}. Only sent if the quote was sent and approved.`,
      draft: {
        canal: 'email', to, objet: 'Your Brévane replacement quote',
        texte: ['Hello,', '', `Following our technician's visit on ${day} to ${machine}, we sent you a replacement quote` +
          (e ? ` for €${e.montant_ht.toLocaleString('en-GB')} excl. VAT.` : '.'), 'Have you had a chance to review it? We can schedule the installation as soon as you approve.', '',
          'Kind regards,', 'The Brévane technical team'].join('\n'),
      },
    })
  }
  await insert({
    agent: 'bon_vocal', kind: 'bon_intervention', priority: 40, amount: null,
    title: `Job sheet received: ${client}`,
    detail: `${b.panne} · ${b.travail} · ${b.temps_min} min on site.`,
    draft: { bon: b, transcript: r.transcript, mode: r.mode, photo: r.photo, score: r.score, compte_rendu_client: r.compte_rendu_client },
  })
  return ids
}
