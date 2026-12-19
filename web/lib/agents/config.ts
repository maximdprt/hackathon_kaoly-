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
  Polarys: 'Polarys online portal (5 minutes)',
  Glacéo: 'PDF form by email + photo of the rating plate',
  Vulcane: 'PDF form by email + return of the faulty part',
  Frigonord: 'Email to the distributor with the serial number',
  Thermaline: 'Email to the distributor with the serial number',
  Inoxa: 'Distributor portal',
  Kalda: 'PDF form by email',
}
export const WARRANTY_CLAIM_DAYS = 60
export const WARRANTY_LABOUR_ALLOWANCE = 65
// Familles de pièces consommables, jamais couvertes par la garantie fabricant.
export const CONSUMABLE_FAMILIES = ['FLUID', 'FILTR', 'JOINT', 'SONDE', 'THERM', 'CONTA', 'CONDO']

export const GWP: Record<string, number> = { R404A: 3922, R134a: 1430, R452A: 2140, R449A: 1397, R290: 3, R744: 1 }

export const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5'

export const AGENT_LABELS: Record<string, string> = {
  facturation: 'Billing agent',
  garanties: 'Warranty agent',
  relances: 'Collections agent',
  renouvellements: 'Renewals agent',
  radar: 'Sales radar agent',
  fgas: 'F-gas agent',
  bon_vocal: 'Voice report agent',
  service_client: 'Customer service agent',
  avoirs: 'Credit notes agent',
  pieces: 'Parts agent',
  devis: 'Quotes agent',
  kit_camion: 'Van kit agent',
  pannes_repetees: 'Repeat failures agent',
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
