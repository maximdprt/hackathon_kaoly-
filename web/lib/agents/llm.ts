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
  if (!res.ok) throw new Error(`AI model unavailable (${res.status})`)
  return (await res.json()) as { content: Array<{ type: string; text?: string; input?: unknown }> }
}

export type ImageInput = { media_type: 'image/jpeg' | 'image/png' | 'image/webp'; data: string }

/** Appel forcé d'un outil : le modèle doit répondre avec un objet conforme au schéma.
 *  `images` : photos jointes (base64), envoyées au modèle avant le texte. */
export async function extract<T>(system: string, user: string, tool: Tool, timeoutMs = 20000, images: ImageInput[] = []): Promise<T> {
  const content = images.length
    ? [...images.map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.media_type, data: i.data } })), { type: 'text', text: user }]
    : user
  const out = await call(
    {
      max_tokens: 1500,
      // Ce modèle n'accepte pas l'appel d'outil forcé : on demande l'outil dans le prompt système.
      system: `${system}\nReply only by calling the ${tool.name} tool, with no text. Write every free-text field in English, even when the input is in French.`,
      tools: [tool],
      tool_choice: { type: 'auto' },
      messages: [{ role: 'user', content }],
    },
    timeoutMs,
  )
  const block = out.content.find((b) => b.type === 'tool_use')
  if (!block) throw new Error('Model reply has no structured result')
  return block.input as T
}

/** Rédaction libre (relance, courrier, réclamation). */
export async function write(system: string, user: string, timeoutMs = 20000): Promise<string> {
  const out = await call({ max_tokens: 900, system: `${system}\nAlways write in English.`, messages: [{ role: 'user', content: user }] }, timeoutMs)
  return out.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim()
}
