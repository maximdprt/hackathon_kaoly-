import 'server-only'
import {sql} from '@/lib/db'

// Même requête que quoteList (lib/queries/devis.ts), sans la limite de 50 : le filtrage et « Voir plus » portent sur tous les devis ouverts.
export async function allQuotes(site:string|null){
const rows=await sql`select q.quote_id,q.site,q.client_id,c.name client_name,q.requested_on::text requested_on,q.sent_on::text sent_on,q.lead_source,q.work_type,q.amount_ht,q.status,q.linked_intervention_id,
 (date '2026-12-01'-coalesce(q.sent_on,q.requested_on))::int age
from brevane.quotes q left join brevane.clients c on c.client_id=q.client_id
where (q.status in ('a_envoyer','en_attente') or (q.status='sans_reponse' and q.sent_on>date '2026-12-01'-182)) and (${site}::text is null or q.site=${site})
order by case q.status when 'a_envoyer' then 0 when 'en_attente' then 1 else 2 end,q.amount_ht desc,q.quote_id`
return Array.from(rows,r=>({...r}) as Record<string,any>)
}
