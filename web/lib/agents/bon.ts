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
    panne: temp ? `${temp[1]} °C au lieu de ${temp[2]} °C` : text.split(/[.]/)[0].slice(0, 120),
    travail: pieces.length ? 'Remplacement : ' + pieces.map((p) => parts.find((x) => x.part_ref === p.part_ref)?.label).join(', ') : 'Diagnostic et réglage',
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
      photo: {
        type: 'object',
        description: "Uniquement si une photo est jointe : ce qui est LISIBLE sur la photo (plaque signalétique, pièce, installation). null pour tout ce qui n'est pas lisible ; n'invente rien.",
        properties: {
          marque: { type: ['string', 'null'] }, modele: { type: ['string', 'null'] }, numero_serie: { type: ['string', 'null'] },
          fluide: { type: ['string', 'null'], description: 'Fluide frigorigène inscrit (ex. R744).' },
          charge_kg: { type: ['number', 'null'], description: 'Charge de fluide inscrite, en kg.' },
          piece_visible: { type: ['string', 'null'], description: 'Pièce visible, en français, courte.' },
          etat_constate: { type: ['string', 'null'], description: "État visible (usure, givre, fuite, corrosion…), une phrase courte, ou null." },
        },
      },
    },
    required: ['panne', 'travail', 'pieces', 'temps_min', 'resultat', 'fluide_manipule'],
  },
}

type LlmPhoto = { marque?: string | null; modele?: string | null; numero_serie?: string | null; fluide?: string | null; charge_kg?: number | null; piece_visible?: string | null; etat_constate?: string | null }
type LlmBon = { panne: string; travail: string; pieces: { part_ref: string; quantity: number; a_commander: boolean }[]; temps_min: number; resultat: Bon['resultat']; fluide_manipule: boolean; fluide_kg?: number | null; photo?: LlmPhoto | null }

async function llmExtract(text: string, ctx: Context | null, parts: Awaited<ReturnType<typeof candidateParts>>, photo: ImageInput | null) {
  const machine = ctx ? `${ctx.equipment_type ?? 'machine'} ${ctx.brand ?? ''} ${ctx.model ?? ''}, fluide ${ctx.refrigerant ?? 'inconnu'}` : 'inconnue'
  const catalogue = parts.map((p) => `${p.part_ref} | ${p.label} | ${p.family}`).join('\n')
  return extract<LlmBon>(
    "Tu remplis le bon d'intervention d'un technicien frigoriste français à partir de ce qu'il a dicté dans son camion. " +
      "N'invente rien : seulement ce qui est dit. Un technicien ne dit jamais les références : pour chaque pièce qu'il cite " +
      "(« le ventilateur », « le joint »…), choisis TOI-MÊME la référence la plus proche dans le catalogue fourni (bonne famille ; " +
      "si la pièce appartient à la machine, la marque de la machine, sinon une référence universelle UNI). C'est attendu, ne demande pas de confirmation. " +
      "N'ajoute aucune pièce qui n'est pas citée. Texte court, sans commentaire." +
      (photo ? " Une photo prise sur place est jointe (plaque signalétique, pièce ou installation) : remplis le champ photo avec ce qui est LISIBLE " +
        "(marque, modèle, numéro de série, fluide, charge, pièce visible, état constaté), recopié exactement, null si illisible. " +
        "Tu peux t'en servir pour compléter panne et travail, sans contredire le technicien." : ''),
    `Machine : ${machine}\nCatalogue des pièces possibles :\n${catalogue}\n\n` +
      (text ? `Ce que le technicien a dicté :\n« ${text} »` : "Le technicien n'a rien dicté : il a seulement envoyé la photo. Déduis panne et travail de ce qui est visible, sans inventer (« À préciser » sinon). temps_min = 0 si inconnu."),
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
  let photoInfo: PhotoInfo | null = photo ? emptyPhoto("Photo reçue mais non lue : la lecture des photos demande le modèle IA, indisponible ici. Le bon est rempli à partir du texte.") : null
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
      if (photo) photoInfo = emptyPhoto("Photo reçue mais la lecture a échoué (modèle IA indisponible). Le bon est rempli à partir du texte.")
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
  if (!p) return { ...info, message: "Rien de lisible sur la photo." }
  info.marque = clean(p.marque); info.modele = clean(p.modele); info.numero_serie = clean(p.numero_serie); info.fluide = clean(p.fluide, 20)
  info.charge_kg = p.charge_kg == null || isNaN(Number(p.charge_kg)) ? null : Number(p.charge_kg)
  info.piece_visible = clean(p.piece_visible); info.etat_constate = clean(p.etat_constate, 200)
  info.lue = Boolean(info.marque || info.modele || info.numero_serie || info.fluide || info.piece_visible || info.etat_constate)
  if (!info.lue) return { ...info, message: "Rien de lisible sur la photo." }
  const compared: [string, string | null, string | null | undefined][] = [
    ['Marque', info.marque, ctx?.brand], ['Modèle', info.modele, ctx?.model], ['N° de série', info.numero_serie, ctx?.serial_number], ['Fluide', info.fluide, ctx?.refrigerant],
  ]
  let n = 0
  for (const [label, read, expected] of compared) {
    if (!read || !expected) continue
    n++
    if (norm(read) !== norm(expected)) info.ecarts.push(`${label} : photo « ${read} », fiche « ${expected} »`)
  }
  if (ctx?.charge_kg && info.charge_kg != null) {
    n++
    if (Math.abs(ctx.charge_kg - info.charge_kg) > 0.01) info.ecarts.push(`Charge : photo ${String(info.charge_kg).replace('.', ',')} kg, fiche ${String(ctx.charge_kg).replace('.', ',')} kg`)
  }
  info.correspond = n ? info.ecarts.length === 0 : null
  info.message = info.correspond === false ? "La plaque ne correspond pas à la machine prévue : vérifie que tu es sur le bon appareil, sinon le bureau corrigera la fiche."
    : info.correspond ? 'Plaque conforme à la fiche de la machine.' : null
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
  // Devis : le technicien conclut « devis à faire » ou conseille de remplacer l'appareil.
  const replace = REPLACE.test([text, bon.travail, bon.panne].join(' '))
  const necessaire = bon.resultat === 'devis_a_faire' || replace
  const devis = { necessaire, motif: necessaire ? (bon.resultat === 'devis_a_faire' ? 'Devis à faire selon le technicien' : 'Remplacement conseillé par le technicien') : null, estimation: null }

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
    { id: 'machine', label: 'Machine identifiée', max: 15, ok: Boolean(b.equipment_id) || Boolean(photo?.lue && (photo.numero_serie || photo.modele)),
      detail: b.equipment_id ? b.equipment_id : photo?.lue ? 'Lue sur la plaque' : 'Aucune machine rattachée' },
    { id: 'panne', label: 'Panne décrite', max: 15, ok: described(b.panne), detail: described(b.panne) ? 'Constat précis' : 'Panne à préciser' },
    { id: 'travail', label: 'Travail décrit', max: 15, ok: described(b.travail), detail: described(b.travail) ? 'Travail détaillé' : 'Travail à préciser' },
    { id: 'pieces', label: 'Pièces référencées', max: 15, ok: piecesOk, detail: b.pieces.length ? `${b.pieces.length} réf. catalogue` : 'Aucune pièce posée' },
    { id: 'temps', label: 'Temps renseigné', max: 10, ok: tempsRenseigne, detail: tempsRenseigne ? `${b.temps_min} min` : 'Non dit : 1 h par défaut' },
    { id: 'resultat', label: 'Résultat indiqué', max: 10, ok: Boolean(b.resultat), detail: b.resultat === 'resolu' ? 'Résolu' : 'Suite à donner' },
    { id: 'photo', label: 'Photo jointe', max: 10, ok: Boolean(photo?.jointe), detail: photo?.lue ? 'Plaque ou pièce lue' : photo?.jointe ? 'Jointe' : 'Aucune photo' },
    { id: 'fluide', label: 'Fluide renseigné', max: 10, ok: !b.fluide.manipule || b.fluide.kg != null,
      detail: !b.fluide.manipule ? 'Pas de manipulation' : b.fluide.kg != null ? `${String(b.fluide.kg).replace('.', ',')} kg ${b.fluide.gaz ?? ''}`.trim() : 'Quantité manquante (registre F-gas)' },
  ].map((c) => ({ ...c, points: c.ok ? c.max : 0 }))
  const total = criteres.reduce((s, c) => s + c.points, 0)
  const ADVICE: Record<string, string> = {
    fluide: 'Indique les kg de fluide ajoutés : le registre F-gas est obligatoire.',
    photo: brandWarranty ? 'Ajoute une photo de la plaque pour sécuriser la garantie.' : 'Ajoute une photo de la plaque ou de la pièce : elle sert de preuve au client.',
    machine: 'Prends la plaque signalétique en photo pour identifier la machine.',
    panne: 'Précise la panne constatée (température, symptôme).',
    travail: 'Décris ce que tu as fait en une phrase.',
    temps: 'Dis le temps passé sur place : la main d’œuvre est facturée au temps réel.',
    pieces: 'Cite les pièces posées pour qu’elles soient facturées.',
    resultat: 'Dis si c’est réglé ou s’il faut revenir.',
  }
  const order = ['fluide', 'photo', 'machine', 'panne', 'travail', 'temps', 'pieces', 'resultat']
  const miss = order.find((id) => !criteres.find((c) => c.id === id)!.ok)
  return { total, criteres, conseil: miss ? ADVICE[miss] : null }
}

// ---------- Compte rendu client : court, vouvoiement, sans prix ----------
const RESULT_SENTENCE: Record<Bon['resultat'], string> = {
  resolu: "L'installation fonctionne de nouveau normalement.",
  piece_a_commander: 'Une pièce a été commandée ; nous reviendrons la poser dès réception et vous recontacterons pour fixer le rendez-vous.',
  non_resolu: 'Le dépannage n’est pas terminé : nous revenons vers vous rapidement pour la suite de l’intervention.',
  devis_a_faire: 'Le remplacement de l’appareil est recommandé : nous vous adressons un devis sous peu.',
}
const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)
const noDot = (s: string) => s.trim().replace(/[.\s]+$/, '')
function clientReport(b: Bon): string {
  const day = b.visit_date.split('-').reverse().join('/')
  const machine = b.equipment_label ? `votre ${lowerFirst(b.equipment_label)}` : 'votre installation'
  const lines = [
    'Bonjour,',
    '',
    `Notre technicien est intervenu le ${day} sur ${machine}.`,
    described(b.panne) ? `Constat : ${lowerFirst(noDot(b.panne))}.` : null,
    described(b.travail) ? `Intervention réalisée : ${lowerFirst(noDot(b.travail))}.` : null,
    b.pieces.filter((p) => !p.a_commander).length ? `Pièces remplacées : ${b.pieces.filter((p) => !p.a_commander).map((p) => lowerFirst(p.label)).join(', ')}.` : null,
    RESULT_SENTENCE[b.resultat],
    b.fluide.manipule ? 'La manipulation de fluide frigorigène a été consignée au registre réglementaire.' : null,
    '',
    'Nous restons à votre disposition pour toute question.',
    'Bien cordialement,',
    "L'équipe technique Brévane",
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
  const day = b.visit_date.split('-').reverse().join('/')
  const to = r.contact?.email ?? null
  const e = r.devis.estimation
  const scope = (x: QuoteEstimate) => `${x.comparables} devis ${x.perimetre === 'site' ? (b.site === 'idf' ? 'de Paris' : 'de Lyon') : 'du groupe'}`
  if (r.devis.necessaire) {
    await insert({
      agent: 'devis', kind: 'devis_remplacement', priority: 75, amount: e?.montant_ht ?? null,
      title: e ? `Devis préparé : ${client} · ${e.work_type.toLowerCase()}` : `Devis de remplacement à chiffrer : ${client}`,
      detail: `${b.equipment_label ?? 'Appareil'} : ${b.panne}. ${r.devis.motif}.` +
        (e ? ` Montant proposé : médiane des ${scope(e)} « ${e.work_type} » (moitié des devis entre ${e.bas_ht.toLocaleString('fr-FR')} et ${e.haut_ht.toLocaleString('fr-FR')} € HT). À ajuster avant envoi.` : ' Aucun devis comparable en base : à chiffrer au bureau.'),
      draft: e ? { lignes: [{ label: `${e.work_type} · ${b.equipment_label ?? 'appareil'} (médiane de ${scope(e)})`, montant: e.montant_ht }], montant_ht: e.montant_ht, estimation: e, bon: b } : { bon: b },
    })
  }
  // Messages au client : préparés ici, envoyés seulement après validation au bureau.
  await insert({
    agent: 'service_client', kind: 'compte_rendu_client', priority: 50, amount: null,
    title: `Compte rendu à envoyer : ${client}`,
    detail: `Par e-mail${to ? ` à ${to}` : ' (adresse à compléter : aucune sur la fiche client)'}, rédigé à partir du bon du ${day}. Rien ne part sans validation.`,
    draft: { canal: 'email', to, objet: `Compte rendu de notre intervention du ${day}`, texte: r.compte_rendu_client },
  })
  if (r.devis.necessaire) {
    const due = addDays(b.visit_date, 2)
    const machine = b.equipment_label ? `votre ${lowerFirst(b.equipment_label)}` : 'votre installation'
    await insert({
      agent: 'devis', kind: 'relance_devis', priority: 60, amount: null, due_on: due, // montant déjà porté par le devis : pas de double compte
      title: `Relance du devis à J+2 : ${client}`,
      detail: `Prête pour le ${due.split('-').reverse().join('/')}${to ? `, à ${to}` : ''}. Partira seulement si le devis a été envoyé et validé.`,
      draft: {
        canal: 'email', to, objet: 'Votre devis de remplacement Brévane',
        texte: ['Bonjour,', '', `Suite au passage de notre technicien le ${day} sur ${machine}, nous vous avons adressé un devis de remplacement` +
          (e ? ` de ${e.montant_ht.toLocaleString('fr-FR')} € HT.` : '.'), 'Avez-vous pu en prendre connaissance ? Nous pouvons planifier la pose dès votre accord.', '',
          'Bien cordialement,', "L'équipe technique Brévane"].join('\n'),
      },
    })
  }
  await insert({
    agent: 'bon_vocal', kind: 'bon_intervention', priority: 40, amount: null,
    title: `Bon d'intervention reçu : ${client}`,
    detail: `${b.panne} · ${b.travail} · ${b.temps_min} min sur place.`,
    draft: { bon: b, transcript: r.transcript, mode: r.mode, photo: r.photo, score: r.score, compte_rendu_client: r.compte_rendu_client },
  })
  return ids
}
