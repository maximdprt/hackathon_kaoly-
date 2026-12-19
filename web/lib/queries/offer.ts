import {sql} from '../db'
export const volumes=(s:string|null)=>sql`
select (select count(distinct r.technician_id)::int from brevane.technician_roster r join brevane.technicians t using(technician_id) where r.roster_date between date '2026-12-01' and date '2026-12-05' and (${s}::text is null or t.site=${s})) team,
(select count(*)::int from brevane.interventions where visit_date>date '2026-12-01'-366 and visit_date<=date '2026-12-01' and status='terminee' and (${s}::text is null or site=${s})) visits,
(select coalesce(sum(reminder_count),0)::int from brevane.invoices where invoice_date>date '2026-12-01'-366 and invoice_date<=date '2026-12-01' and (${s}::text is null or site=${s})) reminders`