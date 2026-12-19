import { AGENTS, runAgents, type AgentName } from '../../../../lib/agents/run'

export const maxDuration = 60

export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}))
  const agents = (Array.isArray(b.agents) ? b.agents : ['bon_vocal','facturation','garanties','devis','pieces','service_client']).filter((a: string): a is AgentName => (AGENTS as readonly string[]).includes(a))
  const site = b.site === 'idf' || b.site === 'lyon' ? b.site : null
  const limit = Math.min(Math.max(Number(b.limit) || 12, 1), 50)
  try {
    return Response.json(await runAgents(agents, site, limit))
  } catch (e) {
    return Response.json({ error: "L'analyse a échoué.", detail: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
