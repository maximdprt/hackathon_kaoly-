import 'server-only'
import { MODEL } from './config'

export const hasLlm = () => Boolean(process.env.ANTHROPIC_API_KEY)

type Tool = { name: string; description: string; input_schema: Record<string, unknown> }

async function call(body: Record<string, unknown>, timeoutMs: number) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: MODEL, ...body }),
    signal: AbortSignal.timeout(timeoutMs),
  })
  if (!res.ok) throw new Error(`Modèle IA indisponible (${res.status})`)
  return (await res.json()) as { content: Array<{ type: string; text?: string; input?: unknown }> }
}

/** Appel forcé d'un outil : le modèle doit répondre avec un objet conforme au schéma. */
export async function extract<T>(system: string, user: string, tool: Tool, timeoutMs = 20000): Promise<T> {
  const out = await call(
    {
      max_tokens: 1500,
      // Ce modèle n'accepte pas l'appel d'outil forcé : on demande l'outil dans le prompt système.
      system: `${system}\nRéponds uniquement en appelant l'outil ${tool.name}, sans aucun texte.`,
      tools: [tool],
      tool_choice: { type: 'auto' },
      messages: [{ role: 'user', content: user }],
    },
    timeoutMs,
  )
  const block = out.content.find((b) => b.type === 'tool_use')
  if (!block) throw new Error('Réponse du modèle sans résultat structuré')
  return block.input as T
}

/** Rédaction libre (relance, courrier, réclamation). */
export async function write(system: string, user: string, timeoutMs = 20000): Promise<string> {
  const out = await call({ max_tokens: 900, system, messages: [{ role: 'user', content: user }] }, timeoutMs)
  return out.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
}
