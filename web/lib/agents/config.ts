// Constantes métier des agents. Sources : documents officiels de Brévane (grille tarifaire 2026,
// mémo garanties fabricants, mémo fluides frigorigènes). Ce ne sont pas des chiffres de démo.

export const REFERENCE_DATE = '2026-12-01'

export const RATES = {
  idf: { travel: 79, labourPerHour: 92, leakCheck: 145, label: 'Paris' },
  lyon: { travel: 69, labourPerHour: 86, leakCheck: 135, label: 'Lyon' },
} as const
export type Site = keyof typeof RATES

// Garantie pièces par fabricant, en mois depuis la mise en service (garanties_fabricants.md).
export const WARRANTY_MONTHS: Record<string, number> = {
  Polarys: 24, Glacéo: 24, Vulcane: 24, Frigonord: 12, Thermaline: 12, Inoxa: 12, Kalda: 12,
}
export const WARRANTY_HOW: Record<string, string> = {
  Polarys: 'Portail en ligne Polarys (5 minutes)',
  Glacéo: 'Formulaire PDF par mail + photo de la plaque signalétique',
  Vulcane: 'Formulaire PDF par mail + retour de la pièce défectueuse',
  Frigonord: 'Mail au distributeur avec le numéro de série',
  Thermaline: 'Mail au distributeur avec le numéro de série',
  Inoxa: 'Portail distributeur',
  Kalda: 'Formulaire PDF par mail',
}
export const WARRANTY_CLAIM_DAYS = 60
export const WARRANTY_LABOUR_ALLOWANCE = 65
// Familles de pièces consommables, jamais couvertes par la garantie fabricant.
export const CONSUMABLE_FAMILIES = ['FLUID', 'FILTR', 'JOINT', 'SONDE', 'THERM', 'CONTA', 'CONDO']

export const GWP: Record<string, number> = { R404A: 3922, R134a: 1430, R452A: 2140, R449A: 1397, R290: 3, R744: 1 }

export const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5'

export const AGENT_LABELS: Record<string, string> = {
  facturation: 'Agent Facturation',
  garanties: 'Agent Garanties',
  relances: 'Agent Relances',
  renouvellements: 'Agent Renouvellements',
  radar: 'Agent Radar',
  fgas: 'Agent F-gas',
  bon_vocal: 'Agent Bon vocal',
  service_client: 'Agent Service client',
  avoirs: 'Agent Avoirs',
  pieces: 'Agent Pièces',
  devis: 'Agent Devis',
  kit_camion: 'Agent Kit camion',
  pannes_repetees: 'Agent Pannes répétées',
}

/** Main d'œuvre facturée : par demi-heure entamée, 1 heure minimum. */
export function labourHours(minutes: number | null | undefined) {
  return Math.max(1, Math.ceil((minutes ?? 60) / 30) / 2)
}

export function addMonths(isoDate: string, months: number) {
  const d = new Date(isoDate + 'T00:00:00Z')
  d.setUTCMonth(d.getUTCMonth() + months)
  return d.toISOString().slice(0, 10)
}

export function addDays(isoDate: string, days: number) {
  const d = new Date(isoDate + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((Date.parse(toIso + 'T00:00:00Z') - Date.parse(fromIso + 'T00:00:00Z')) / 86400000)
}

export function isoDate(v: unknown): string | null {
  if (!v) return null
  // postgres.js renvoie les colonnes date en Date à minuit heure locale : on lit les composantes locales.
  if (v instanceof Date) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`
  return String(v).slice(0, 10)
}
