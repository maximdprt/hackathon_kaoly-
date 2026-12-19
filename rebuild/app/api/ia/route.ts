import Anthropic from '@anthropic-ai/sdk'

// Agent « rédaction » : notes en vrac du technicien → compte-rendu propre + mail client (ou mail de relance).
// Claude (claude-sonnet-5-5) si la clé est là ; sinon un modèle de texte déterministe, pour que la démo ne casse jamais.
export const runtime = 'nodejs'
export const maxDuration = 30

type Body = Record<string, unknown> & {kind: 'report' | 'followup'}

function fallback(b: Body) {
  if (b.kind === 'followup') {
    return {
      email: `Bonjour ${b.contact ?? ''},\n\n${b.what}\n\nJe passe chez vous ${b.when ?? 'prochainement'} et je peux en parler avec vous sur place. Vous pouvez aussi répondre directement à ce message.\n\nBien cordialement,\n${b.tech}\nTechnicien Brévane`,
      source: 'Modèle de texte (IA indisponible)',
    }
  }
  const parts = Array.isArray(b.parts) && b.parts.length ? `Pièces posées : ${(b.parts as string[]).join(', ')}.` : 'Aucune pièce posée.'
  return {
    report: `${b.equipment} — ${b.outcome}. Temps sur place : ${b.minutes} min.\n${b.notes || 'Intervention réalisée.'}\n${parts}${b.quote ? `\nDevis demandé : ${b.quote}.` : ''}`,
    email: `Bonjour ${b.contact ?? ''},\n\nNous sommes intervenus aujourd'hui sur votre ${String(b.equipment).toLowerCase()}. Résultat : ${String(b.outcome).toLowerCase()}.\n${parts}${b.quote ? `\nVotre devis (${b.quote}) vous parvient aujourd'hui.` : ''}\n\nBien cordialement,\n${b.tech}\nBrévane Froid Commercial`,
    source: 'Modèle de texte (IA indisponible)',
  }
}

export async function POST(req: Request) {
  const b = (await req.json()) as Body
  const key = process.env.ANTHROPIC_API_KEY
  if (!key) return Response.json(fallback(b))
  const ask = b.kind === 'followup'
    ? `Rédige un mail court et poli (5 lignes max) du technicien ${b.tech} au client ${b.client} (contact : ${b.contact ?? 'inconnu'}). Objet de la relance : ${b.what}. Le technicien passe chez le client ${b.when ?? 'bientôt'}. Ton : direct, humain, pas commercial. Réponds en JSON {"email": "..."} sans rien d'autre.`
    : `Tu aides un technicien frigoriste de Brévane à clôturer une intervention depuis son téléphone.
Client : ${b.client} (contact : ${b.contact ?? 'inconnu'}). Machine : ${b.equipment}. Type : ${b.visitType}. Résultat : ${b.outcome}. Temps sur place : ${b.minutes} min.
Pièces : ${Array.isArray(b.parts) && b.parts.length ? (b.parts as string[]).join(', ') : 'aucune'}. Devis demandé : ${b.quote ?? 'non'}.
Notes du technicien (en vrac) : « ${b.notes || '(aucune)'} »
1) "report" : compte-rendu technique factuel, 3 à 5 lignes, sans rien inventer au-delà des notes.
2) "email" : mail court au client (6 lignes max), clair, sans jargon, signé ${b.tech}, Brévane.
Réponds uniquement en JSON {"report": "...", "email": "..."}.`
  try {
    const client = new Anthropic({apiKey: key})
    const msg = await client.messages.create({model: 'claude-sonnet-5-5', max_tokens: 700, messages: [{role: 'user', content: ask}]})
    const text = msg.content.map(c => (c.type === 'text' ? c.text : '')).join('')
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1))
    return Response.json({...fallback(b), ...json, source: 'Rédigé par Claude (claude-sonnet-5-5) · à relire avant envoi'})
  } catch (e) {
    console.error('[ia]', (e as Error).message)
    return Response.json(fallback(b))
  }
}
