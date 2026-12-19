// Règles métier publiées par Brévane (data room : conditions_contrats_2026, grille tarifaire 2026, règlement F-gas).
// Ce sont des constantes de référence, pas des résultats : tous les chiffres affichés sont recalculés depuis la base.
export const TODAY = '2026-12-01' // date d'export de la data room = « aujourd'hui » pour tous les calculs
export const WEEK = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'] // planning disponible
export const RATES = {
  idf: {label: 'Paris', travel: 79, labourH: 92, fgasCheck: 145},
  lyon: {label: 'Lyon', travel: 69, labourH: 86, fgasCheck: 135},
} as const
export type Site = keyof typeof RATES
export const GWP: Record<string, number> = {R404A: 3922, R134a: 1430, R452A: 2140, R449A: 1397, R290: 3, R744: 1}
export const WARRANTY_MONTHS: Record<string, number> = {Polarys: 24, 'Glacéo': 24, Vulcane: 24, Frigonord: 12, Thermaline: 12, Inoxa: 12, Kalda: 12}
export const WARRANTY_DELAY_DAYS = 60
export const CONTRACT_ESSENTIEL = {base: 480, perMachine: 60}

export const tco2 = (refrigerant: string | null, chargeKg: number | null) =>
  refrigerant && chargeKg && GWP[refrigerant] != null ? (chargeKg * GWP[refrigerant]) / 1000 : null

// Main d'œuvre par demi-heure entamée, 1 h minimum.
export const labour = (site: Site, minutes: number) => RATES[site].labourH * Math.max(1, Math.ceil(minutes / 30) / 2)

// Ce qui est facturable selon la couverture (conditions 2026) — même règle que la vue v_unbilled_priced.
export function billable(site: Site, visitType: string, tier: string | null, minutes: number, partsEur: number, clientAbsent = false) {
  const r = RATES[site], mo = labour(site, minutes)
  const lines: {label: string; eur: number}[] = []
  if (clientAbsent) { if (!tier && visitType === 'depannage') lines.push({label: 'Déplacement (client absent)', eur: r.travel}); return lines }
  if (visitType === 'controle_etancheite') { if (!tier) lines.push({label: "Contrôle d'étanchéité F-gas", eur: r.fgasCheck}); return lines }
  if (tier === 'Premium') return lines
  const travel = visitType === 'depannage' && !tier
  const mainOeuvre = (visitType === 'depannage' && (!tier || tier === 'Essentiel')) || (visitType === 'revisite' && !tier)
  if (travel) lines.push({label: 'Déplacement', eur: r.travel})
  if (mainOeuvre) lines.push({label: `Main d'œuvre (${minutes} min, ${r.labourH} €/h)`, eur: mo})
  if (partsEur > 0 && visitType !== 'preventive') lines.push({label: 'Pièces', eur: partsEur})
  return lines
}

export const VISIT_TYPE: Record<string, string> = {depannage: 'Dépannage', revisite: 'Retour', preventive: 'Préventive', controle_etancheite: 'Contrôle F-gas', installation: 'Installation'}
export const OUTCOME: Record<string, string> = {resolu: 'Résolu', piece_a_commander: 'Pièce à commander', a_revoir: 'À revoir', non_resolu: 'Non résolu', devis_a_faire: 'Devis à faire'}
export const SCHED_STATUS: Record<string, string> = {planifiee: 'Planifiée', en_cours: 'En cours', en_attente_piece: 'Pièce attendue'}

// Objectif de la data room (documents/procedure_sauvegarde_2026-10.md : « roughly €1M per year better on the bottom line ») : +1 M€ de résultat par an, sans embauche ni licenciement.
export const TARGET_RESULT_EUR = 1_000_000
