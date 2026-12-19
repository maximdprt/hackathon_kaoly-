import { analyseBon } from '../../../../lib/agents/bon'

// Aperçu du bon d'intervention : n'écrit rien en base.
export async function POST(req: Request) {
  let text = '', planned_id: string | null = null, technician_id: string | null = null, hasAudio = false
  const type = req.headers.get('content-type') ?? ''
  if (type.includes('multipart/form-data')) {
    const f = await req.formData()
    text = String(f.get('text') ?? '')
    planned_id = (f.get('planned_id') as string) || null
    technician_id = (f.get('technician_id') as string) || null
    hasAudio = f.get('audio') instanceof Blob
  } else {
    const b = await req.json().catch(() => ({}))
    text = String(b.text ?? ''); planned_id = b.planned_id ?? null; technician_id = b.technician_id ?? null
  }
  if (!text.trim()) {
    return Response.json(
      { error: hasAudio ? "La transcription se fait dans le navigateur : envoie le texte reconnu (ou écris ton bon)." : 'Rien à analyser : dicte ou écris ton bon.' },
      { status: hasAudio ? 422 : 400 },
    )
  }
  try {
    return Response.json(await analyseBon({ text, planned_id, technician_id }))
  } catch (e) {
    return Response.json({ error: "L'analyse du bon a échoué.", detail: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
