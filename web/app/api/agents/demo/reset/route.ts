import { sql } from '../../../../../lib/db'

// Remet la démo à zéro : supprime les actions issues des bons dictés et remet en attente
// les décisions prises pendant la démo (decided_by commence par « demo: »).
export async function POST() {
  const removed = await sql`delete from brevane.agent_actions where source_table = 'bon_vocal' returning id`
  const reset = await sql`
    update brevane.agent_actions set status = 'en_attente', decided_by = null, decided_at = null
    where status <> 'en_attente' and decided_by like 'demo:%' returning id`
  return Response.json({ removed: removed.length, reset: reset.length })
}
