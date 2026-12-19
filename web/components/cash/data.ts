import 'server-only'
import {sql} from '@/lib/db'
import {queries} from '@/lib/queries'
import type {Row} from './ui'

// Mêmes sources que lib/queries/cash.ts (v_unbilled_priced, § 5.2 late), sans la limite de 50 : le filtrage et les « Voir plus » se font sur la liste complète.
const plain=(rows:Iterable<Row>)=>Array.from(rows,r=>({...r}) as Row)

/** Onglet Non facturé : toutes les interventions de v_unbilled_priced, avec l'état de l'action éventuelle. */
export async function unbilledAll(site:string|null){
return plain(await sql.unsafe(`select u.intervention_id ref,u.client_id,u.site,u.estimated_amount_ht amount,u.visit_date as day,u.days_since_visit days,u.visit_type category,u.outcome,
coalesce(t.full_name,u.technician_raw) tech,c.name,a.status
from brevane.v_unbilled_priced u left join brevane.technicians t on t.technician_id=u.technician_id and t.site=u.site
left join brevane.clients c on c.client_id=u.client_id
left join brevane.agent_actions a on a.agent='facturation' and a.source_id=u.intervention_id
where ($1::text is null or u.site=$1) order by u.estimated_amount_ht desc,u.intervention_id`,[site]))}

/** Onglet Impayés : toutes les factures échues (§ 5.2) + état de la relance, et la balance âgée (§ 5.3). */
export async function overdueAll(site:string|null){
const [rows,aging]=await Promise.all([sql.unsafe(`select l.*,a.status from (${queries.late}) l left join brevane.agent_actions a on a.agent='relances' and a.source_id=l.invoice_id
order by l.days_overdue*l.amount_ttc desc,l.invoice_id`,[site,100000,0]),sql.unsafe(queries.aging,[site])])
return {rows:plain(rows),aging:plain(aging)}}
