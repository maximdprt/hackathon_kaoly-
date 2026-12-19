import { sql } from '../../../../lib/db'
import { MODEL } from '../../../../lib/agents/config'
import { hasLlm } from '../../../../lib/agents/llm'
import { AGENTS } from '../../../../lib/agents/run'

export async function GET() {
  try {
    const [r] = await sql`select count(*)::int as n, count(*) filter (where status = 'en_attente')::int as pending from brevane.agent_actions`
    return Response.json({ ok: true, agents: [...AGENTS, 'bon_vocal'], model: hasLlm() ? MODEL : null, mode: hasLlm() ? 'llm' : 'regles', actions: r.n, pending: r.pending })
  } catch {
    return Response.json({ ok: false, error: 'Base de données injoignable' }, { status: 503 })
  }
}
