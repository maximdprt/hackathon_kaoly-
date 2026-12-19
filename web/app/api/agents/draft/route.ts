import { draftAction } from '../../../../lib/agents/draft'

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const id = Number(b.action_id)
  if (!id) return Response.json({ error: 'Missing action_id.' }, { status: 400 })
  try {
    const draft = await draftAction(id)
    return draft ? Response.json({ action_id: id, draft }) : Response.json({ error: 'Action not found.' }, { status: 404 })
  } catch (e) {
    return Response.json({ error: 'Could not draft the message.', detail: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
