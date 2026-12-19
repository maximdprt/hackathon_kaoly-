import {notFound} from 'next/navigation'
import Closure from '@/components/Closure'
import {visit, clientSignals, partsFor} from '@/lib/tech'
import {currentTech} from '@/lib/current'
import {RATES, WARRANTY_MONTHS, TODAY, type Site} from '@/lib/rules'

export default async function Page({params}: {params: Promise<{id: string}>}) {
  const {id} = await params
  const v = await visit(id)
  if (!v) notFound()
  const [t, s, parts] = await Promise.all([currentTech(), clientSignals(v.client_id), partsFor(v.technician_id, v.brand)])
  const m = v.brand ? WARRANTY_MONTHS[v.brand] : undefined
  let warrantyEnd: string | null = null
  if (m && v.commissioned_on) {const d = new Date(v.commissioned_on + 'T12:00:00Z'); d.setUTCMonth(d.getUTCMonth() + m); warrantyEnd = d.toISOString().slice(0, 10)}
  return <Closure
    visit={{planned_id: v.planned_id, date: v.scheduled_date, site: v.site as Site, client: v.client_name, contact: v.contact_name, email: v.email, visit_type: v.visit_type,
      tier: v.under_contract ? v.contract_tier : null, equipment: [v.equipment_type, v.brand, v.model].filter(Boolean).join(' '), brand: v.brand,
      expected_part_ref: v.expected_part_ref, dispatch_notes: v.dispatch_notes, under_warranty: !!warrantyEnd && warrantyEnd >= TODAY}}
    tech={{name: t.full_name, id: t.technician_id}}
    rates={RATES[v.site as Site]}
    overdue={{count: s.overdue_count, ttc: s.overdue_ttc}}
    fgas={{machines: s.fgas_machines, eur: s.fgas_eur}}
    parts={parts}/>
}
