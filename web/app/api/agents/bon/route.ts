import { analyseBon } from '../../../../lib/agents/bon'
import { hasLlm, type ImageInput } from '../../../../lib/agents/llm'

const MAX_PHOTO = 2 * 1024 * 1024 // le client compresse à ≤ 1,5 Mo ; marge pour l'encodage

/** Type réel de l'image d'après ses premiers octets (on ne croit pas l'extension). */
function sniff(buf: Buffer): ImageInput['media_type'] | null {
  if (buf[0] === 0xff && buf[1] === 0xd8) return 'image/jpeg'
  if (buf.subarray(0, 4).toString('hex') === '89504e47') return 'image/png'
  if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp'
  return null
}

function toPhoto(buf: Buffer | null): ImageInput | { error: string } | null {
  if (!buf || !buf.length) return null
  if (buf.length > MAX_PHOTO) return { error: 'Photo trop lourde (1,5 Mo maximum).' }
  const media_type = sniff(buf)
  if (!media_type) return { error: 'Format de photo non pris en charge (JPEG, PNG ou WebP).' }
  return { media_type, data: buf.toString('base64') }
}

// Aperçu du bon d'intervention : n'écrit rien en base.
export async function POST(req: Request) {
  let text = '', planned_id: string | null = null, technician_id: string | null = null, hasAudio = false
  let raw: Buffer | null = null
  const type = req.headers.get('content-type') ?? ''
  if (type.includes('multipart/form-data')) {
    const f = await req.formData()
    text = String(f.get('text') ?? '')
    planned_id = (f.get('planned_id') as string) || null
    technician_id = (f.get('technician_id') as string) || null
    hasAudio = f.get('audio') instanceof Blob
    const p = f.get('photo')
    if (p instanceof Blob && p.size) raw = Buffer.from(await p.arrayBuffer())
  } else {
    const b = await req.json().catch(() => ({}))
    text = String(b.text ?? ''); planned_id = b.planned_id ?? null; technician_id = b.technician_id ?? null
    if (typeof b.photo_base64 === 'string' && b.photo_base64) raw = Buffer.from(b.photo_base64.replace(/^data:[^,]*,/, ''), 'base64')
  }
  const parsed = toPhoto(raw)
  if (parsed && 'error' in parsed) return Response.json({ error: parsed.error }, { status: 400 })
  const photo = parsed as ImageInput | null
  if (!text.trim() && !(photo && hasLlm())) {
    return Response.json(
      {
        error: hasAudio ? "La transcription se fait dans le navigateur : envoie le texte reconnu (ou écris ton bon)."
          : photo ? "La photo seule ne suffit pas sans le modèle IA : ajoute quelques mots sur la panne et le travail."
          : 'Rien à analyser : dicte, écris ton bon ou ajoute une photo.',
      },
      { status: hasAudio ? 422 : 400 },
    )
  }
  try {
    return Response.json(await analyseBon({ text, planned_id, technician_id, photo }))
  } catch (e) {
    return Response.json({ error: "L'analyse du bon a échoué.", detail: e instanceof Error ? e.message : String(e) }, { status: 500 })
  }
}
