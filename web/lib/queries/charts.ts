import 'server-only'
import {unstable_cache} from 'next/cache'
import {sql} from '../db'
import {read} from './index'
import {AGENT} from '../labels'

// Données des graphiques du cockpit. Chaque fonction reçoit le périmètre `site`
// (null = Groupe, 'idf' = Paris, 'lyon' = Lyon) et renvoie des nombres déjà convertis.
// Les requêtes SQL viennent du registre `queries` (02-data-contract § 5.3, 2.1, 2.5, 2.4, 2.6),
// sauf celle des agents, exportée ci-dessous pour le lien source.

export type Site = 'idf' | 'lyon' | null

/* 1. Balance âgée (§ 5.3) */
export const AGING_LABEL: Record<string, string> = {
  not_due: 'Not due', '1-30': '1–30 days', '31-60': '31–60 days', '61-90': '61–90 days', '91-365': '91 days–1 year', '>365': 'Over a year',
}
const AGING_ORDER = Object.keys(AGING_LABEL)
export type AgingRow = {bucket: string; label: string; overdue: boolean; invoices: number; amount: number}
export type AgingData = {site: Site; rows: AgingRow[]; invoices: number; amount: number; overdueAmount: number; overdueInvoices: number}

const agingCached = unstable_cache(async (site: Site) => Array.from(await read('aging', site)), ['chart-aging'], {revalidate: 3600})

export async function agingChart(site: Site): Promise<AgingData> {
  const raw = await agingCached(site)
  const rows = AGING_ORDER.map(bucket => {
    const r = raw.find(x => x.aging_bucket === bucket)
    return {bucket, label: AGING_LABEL[bucket], overdue: bucket !== 'not_due', invoices: Number(r?.invoices ?? 0), amount: Number(r?.amount_ttc ?? 0)}
  })
  const late = rows.filter(r => r.overdue)
  return {
    site, rows,
    invoices: rows.reduce((a, r) => a + r.invoices, 0), amount: rows.reduce((a, r) => a + r.amount, 0),
    overdueInvoices: late.reduce((a, r) => a + r.invoices, 0), overdueAmount: late.reduce((a, r) => a + r.amount, 0),
  }
}

/* 2. Paris contre Lyon (§ 2.1 via v_unbilled_priced, § 2.5, § 2.4) */
export type SiteFigures = {
  unbilled12m: number      // € HT estimés non facturés, visites des 12 derniers mois
  unbilledStock: number    // € HT, stock total (~23 mois)
  unbilledCount: number
  repair12m: number        // % dépannages réparés dès la 1re visite, 12 mois
  renewal12m: number       // % contrats exprès renouvelés, 12 mois
  renewed12m: number
  expired12m: number
}
export type SitesData = {focus: Site; paris: SiteFigures; lyon: SiteFigures}

const sitesCached = unstable_cache(async () => {
  const [u, r, k] = await Promise.all([read('unbilled'), read('repair'), read('renewal')])
  return {u: Array.from(u), r: Array.from(r), k: Array.from(k)}
}, ['chart-sites'], {revalidate: 3600})

export async function sitesChart(site: Site): Promise<SitesData> {
  const {u, r, k} = await sitesCached()
  const figures = (s: 'idf' | 'lyon'): SiteFigures => {
    const a = u.find(x => x.scope === s), b = r.find(x => x.scope === s), c = k.find(x => x.scope === s)
    return {
      unbilled12m: Number(a?.annual_unbilled ?? 0), unbilledStock: Number(a?.unbilled_estimated_eur ?? 0), unbilledCount: Number(a?.unbilled_count ?? 0),
      repair12m: Number(b?.ftfr_12m_pct ?? 0),
      renewal12m: Number(c?.renewal_rate_12m_pct ?? 0), renewed12m: Number(c?.renewed_12m ?? 0), expired12m: Number(c?.expired_12m ?? 0),
    }
  }
  return {focus: site, paris: figures('idf'), lyon: figures('lyon')}
}

/* 3. Potentiel par agent (agent_actions) */
export const AGENTS_SQL = `select agent,
       count(*) filter (where status = 'en_attente')::int as pending_count,
       coalesce(sum(amount_eur) filter (where status = 'en_attente'), 0) as pending_eur,
       count(*) filter (where status = 'validee')::int as validated_count,
       coalesce(sum(amount_eur) filter (where status = 'validee'), 0) as validated_eur
from brevane.agent_actions
where ($1::text is null or site = $1::text)
group by agent`
export type AgentRow = {agent: string; label: string; pending: number; validated: number; pendingCount: number; validatedCount: number; ttc: boolean}
export type AgentsData = {site: Site; rows: AgentRow[]; pending: number; validated: number; pendingCount: number; validatedCount: number}

export async function agentsChart(site: Site): Promise<AgentsData> {
  const raw = await sql.unsafe(AGENTS_SQL, [site])
  const rows = Object.entries(AGENT).map(([agent, label]) => {
    const r = raw.find(x => x.agent === agent)
    return {
      agent, label, ttc: agent === 'relances',
      pending: Number(r?.pending_eur ?? 0), validated: Number(r?.validated_eur ?? 0),
      pendingCount: Number(r?.pending_count ?? 0), validatedCount: Number(r?.validated_count ?? 0),
    }
  }).sort((a, b) => (b.pending + b.validated) - (a.pending + a.validated) || a.label.localeCompare(b.label, 'fr'))
  const sum = (f: (r: AgentRow) => number) => rows.reduce((a, r) => a + f(r), 0)
  return {site, rows, pending: sum(r => r.pending), validated: sum(r => r.validated), pendingCount: sum(r => r.pendingCount), validatedCount: sum(r => r.validatedCount)}
}

/* 4. Appels perdus, lundi 8h-10h contre le reste (§ 2.6) */
export type CallsData = {site: Site; calls: number; missed: number; monday: number; other: number}

const callsCached = unstable_cache(async () => Array.from(await read('calls')), ['chart-calls'], {revalidate: 3600})

export async function callsChart(site: Site): Promise<CallsData> {
  const r = (await callsCached()).find(x => x.scope === (site ?? 'groupe'))
  return {site, calls: Number(r?.calls ?? 0), missed: Number(r?.missed_pct ?? 0), monday: Number(r?.missed_monday_8_10_pct ?? 0), other: Number(r?.missed_other_pct ?? 0)}
}
