import { draftAction } from '../../../../lib/agents/draft'

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const id = Number(b.action_id)
  if (!id) return Response.json({ error: 'action_id manquant.' }, { status: 400 })
  try {
    const draft = await draftAction(id)
    return draft ? Response.json({ action_id: id, draft }) : Response.json({ error: 'Action introuvable.' }, { status: 404 })
  } catch (e) {
    return Response.json({ error: 'Rédaction impossible.', detail: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
