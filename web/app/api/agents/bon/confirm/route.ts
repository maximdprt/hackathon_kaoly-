import { analyseBon, confirmBon, recomputeBon, type BonResult } from '../../../../../lib/agents/bon'

// Le technicien valide son bon : création des actions à valider au bureau.
// Corps : { result: BonResult, technician_id } (aperçu éventuellement modifié) ou { text, planned_id, technician_id }.
export async function POST(req: Request) {
  const b = await req.json().catch(() => null)
  if (!b) return Response.json({ error: 'Corps de requête invalide.' }, { status: 400 })
  try {
    // Les montants envoyés par le navigateur ne sont jamais crus : tout est recalculé ici depuis la base.
    const result: BonResult = b.result ? await recomputeBon(b.result) : await analyseBon({ text: String(b.text ?? ''), planned_id: b.planned_id ?? null })
    const ids = await confirmBon(result, b.technician_id ?? null)
    return Response.json({ ...result, actions_creees: ids })
  } catch (e) {
    return Response.json({ error: "Impossible d'enregistrer le bon.", detail: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
