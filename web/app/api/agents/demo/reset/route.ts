import { sql } from '../../../../../lib/db'

// Remet la démo à zéro : supprime les actions issues des bons dictés et remet en attente
// toutes les décisions prises aujourd'hui (validations et refus de la démo).
export async function POST() {
  const removed = await sql`delete from brevane.agent_actions where source_table = 'bon_vocal' returning id`
  const reset = await sql`
    update brevane.agent_actions set status = 'en_attente', decided_by = null, decided_at = null
    where status <> 'en_attente' and decided_at::date = (now() at time zone 'Europe/Paris')::date returning id`
  return Response.json({ removed: removed.length, reset: reset.length })
}
