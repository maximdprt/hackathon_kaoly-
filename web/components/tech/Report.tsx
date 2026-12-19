import { useEffect, useRef, useState } from 'react'
import {
  Camera,
  CheckCircle2,
  Mic,
  Square,
  Sparkles,
  Send,
  ShieldCheck,
  FileText,
  Pencil,
} from 'lucide-react'
import { DEMO_TEXT, DEMO_PLANNED_ID } from '@/lib/demo'
import { post } from '@/lib/service'
import type { BonResult } from '@/lib/agents/bon'
import { euro, date } from '@/lib/format'
import { label, OUTCOME } from '@/lib/labels'
import { Row, hour, machine } from './shared'

async function compress(file: File) {
  const image = await createImageBitmap(file)
  const ratio = Math.min(1, 1280 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * ratio)
  canvas.height = Math.round(image.height * ratio)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b && b.size <= 1.5 * 1024 * 1024 ? resolve(b) : reject()), 'image/jpeg', 0.78),
  )
}
type Props = {
  job: Row
  id: string
  offline: boolean
  text: string
  write: (s: string) => void
  lock: (v: boolean) => void
  onSent: () => void
  done: () => void
}
export default function Report({ job, id, offline, text, write, lock, onSent, done }: Props) {
  const [result, preview] = useState<BonResult>(),
    [sent, confirm] = useState(false),
    [busy, wait] = useState(''),
    [error, warn] = useState('')
  const [photo, attach] = useState<{ blob: Blob; url: string }>(),
    [live, record] = useState(false)
  const file = useRef<HTMLInputElement>(null),
    mic = useRef<any>(null),
    top = useRef<HTMLHeadingElement>(null)
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo],
  )
  useEffect(
    () => () => {
      if (mic.current) {
        mic.current.onresult = null
        mic.current.abort()
      }
    },
    [],
  )
  useEffect(() => {
    top.current?.closest('.scroll')?.scrollTo(0, 0)
  }, [result, sent])
  function dictate() {
    if (live) {
      mic.current.stop()
      return
    }
    const w = window as any,
      Speech = w.SpeechRecognition || w.webkitSpeechRecognition
    try {
      const m = (mic.current = new Speech())
      m.lang = 'fr-FR'
      m.continuous = true
      m.interimResults = true
      m.onresult = (e) =>
        write([text, ...Array.from(e.results, (r: any) => r[0].transcript)].join(' ').trim())
      m.onerror = () => warn('Micro indisponible. Vérifie ton autorisation ou écris ton bon.')
      m.onend = () => record(false)
      warn('')
      m.start()
      record(true)
    } catch {
      warn('La dictée est indisponible. Écris ton bon ou ajoute une photo.')
    }
  }
  async function pick(f?: File) {
    if (!f) return
    wait('Préparation de la photo…')
    warn('')
    try {
      const blob = await compress(f)
      attach({ blob, url: URL.createObjectURL(blob) })
    } catch {
      warn('Photo illisible. Reprends-la ou écris ton bon.')
    } finally {
      wait('')
    }
  }
  async function removePiece(index: number) {
    if (!result || busy || sent) return
    lock(true)
    wait('Recalcul du bon…')
    warn('')
    try {
      const bon = { ...result.bon, pieces: result.bon.pieces.filter((_, i) => i !== index) }
      const response = await fetch('/tech/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...result, bon }),
      })
      if (!response.ok) throw Error()
      preview(await response.json())
    } catch {
      warn('Recalcul impossible. Vérifie ta connexion et réessaie.')
    } finally {
      lock(false)
      wait('')
    }
  }
  async function submit() {
    lock(true)
    warn('')
    wait(result ? 'Envoi au bureau…' : 'Préparation du bon…')
    try {
      if (result) {
        const saved = await post('bon/confirm', { result, technician_id: id })
        preview(saved)
        confirm(true)
        onSent()
      } else {
        const health = await fetch('/api/agents/health')
        if (!health.ok || !(await health.json()).ok)
          throw Error('Service indisponible. Réessaie dans un instant.')
        const data = new FormData()
        data.set('planned_id', job.planned_id)
        data.set('technician_id', id)
        data.set('text', text)
        if (photo) data.set('photo', photo.blob, 'photo.jpg')
        preview(await post('bon', data))
      }
    } catch (e) {
      warn(
        e instanceof Error && !(e instanceof TypeError) && !(e instanceof SyntaxError)
          ? e.message
          : 'Connexion interrompue. Réessaie.',
      )
    } finally {
      lock(false)
      wait('')
    }
  }
  return (
    <>
      <h1 ref={top}>{sent ? 'Bon envoyé au bureau' : result ? 'Vérifie ton bon' : 'Mon bon'}</h1>
      <div className="sheet pad">
        <h2>{job.client_name}</h2>
        <p>
          {date(job.day)} · {hour(job.slot_start)}
        </p>
        <p>{machine(job)}</p>
      </div>
      {sent && (
        <div className="success" role="status">
          <CheckCircle2 />
          Le bureau vérifie les documents avant tout envoi au client.
        </div>
      )}
      {result ? (
        <Preview result={result} remove={sent ? undefined : removePiece} disabled={!!busy || offline} />
      ) : (
        <>
          <button className="record" aria-pressed={live} disabled={!!busy} onClick={dictate}>
            {live ? (
              <>
                <Square />
                Arrêter la dictée
              </>
            ) : (
              <>
                <Mic />
                Dicter mon bon
              </>
            )}
          </button>
          <label>
            Ou écris ici
            <textarea
              rows={5}
              value={text}
              disabled={live || !!busy}
              onChange={(e) => write(e.target.value)}
              placeholder="Décris la panne, la réparation, les pièces, le temps passé et le résultat."
            />
          </label>
          <input
            hidden
            ref={file}
            type="file"
            capture="environment"
            accept="image/*"
            onChange={(e) => {
              pick(e.target.files?.[0])
              e.target.value = ''
            }}
          />
          {photo ? (
            <div className="between">
              <img width={96} src={photo.url} alt="Photo jointe" />
              <button disabled={!!busy} onClick={() => attach(undefined)}>
                Retirer la photo
              </button>
            </div>
          ) : (
            <button disabled={live || !!busy} onClick={() => file.current?.click()}>
              <Camera />
              Ajouter une photo
            </button>
          )}
          {job.planned_id === DEMO_PLANNED_ID && !text && (
            <button disabled={live || !!busy} onClick={() => write(DEMO_TEXT)}>
              Utiliser le texte de Manon
            </button>
          )}
        </>
      )}
      <div className="dock">
        {error && (
          <p role="alert" className="text-loss">
            {error}
          </p>
        )}
        {sent ? (
          <button className="primary" onClick={done}>
            Mes bons envoyés
          </button>
        ) : (
          <>
            {result && (
              <button
                disabled={!!busy}
                onClick={() => {
                  warn('')
                  preview(undefined)
                }}
              >
                <Pencil size={18} />
                Modifier
              </button>
            )}
            <button
              className="primary"
              disabled={!!busy || offline || live || (!result && !text.trim() && !photo)}
              onClick={submit}
              aria-live="polite"
            >
              {busy ||
                (result ? (
                  <>
                    <Send />
                    Envoyer au bureau
                  </>
                ) : (
                  <>
                    <FileText />
                    Préparer mon bon
                  </>
                ))}
            </button>
          </>
        )}
      </div>
    </>
  )
}
function Preview({
  result: r,
  remove,
  disabled,
}: {
  result: BonResult
  remove?: (index: number) => void
  disabled: boolean
}) {
  const { bon: b, score: s, garantie: g, facture: f, devis: d, photo: p } = r
  return (
    <>
      <div className="ai pad">
        <h2>
          <Sparkles />
          {r.mode === 'llm' ? 'Rempli par l’IA' : 'Rempli automatiquement'} · {s.total}/100
        </h2>
        {s.conseil && <p>{s.conseil}</p>}
        <details>
          <summary>Détail du score</summary>
          {s.criteres.map((c) => (
            <p key={c.id}>
              {c.label} · {c.points}/{c.max}
            </p>
          ))}
        </details>
      </div>
      <div className="sheet pad">
        <h2>
          {label(OUTCOME, b.resultat)} · {b.temps_min} min
        </h2>
        <p>
          <b>Panne</b>
          <br />
          {b.panne}
        </p>
        <p>
          <b>Travail réalisé</b>
          <br />
          {b.travail}
        </p>
        <b>Pièces</b>
        {b.pieces.length
          ? b.pieces.map((p, i) => (
              <div key={i}>
                {p.quantity} × {p.label} {p.a_commander ? 'à commander' : ''}
                <small>{p.part_ref}</small>
                {remove && (
                  <button disabled={disabled} onClick={() => remove(i)} aria-label={'Retirer ' + p.label}>
                    Retirer du bon
                  </button>
                )}
              </div>
            ))
          : 'Aucune pièce'}
        <p>
          {b.fluide.manipule
            ? [b.fluide.gaz, b.fluide.kg == null ? 'Quantité à préciser' : b.fluide.kg + ' kg'].join(' · ')
            : 'Pas de manipulation de fluide'}
        </p>
        {p && (
          <p>
            <b>{p.lue ? 'Photo analysée' : 'Photo jointe'}</b>
            <br />
            {[
              p.marque,
              p.modele,
              p.numero_serie,
              p.fluide,
              p.piece_visible,
              p.etat_constate,
              p.message,
              ...p.ecarts,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
      </div>
      {g.eligible && (
        <div className="ai pad">
          <h2>
            <ShieldCheck />
            Garantie {g.fabricant} détectée
          </h2>
          {g.pieces.join(', ')}
          <b>
            {euro(g.montant_eur)} HT à réclamer avant le {date(g.date_limite)}
          </b>
        </div>
      )}
      <div className="sheet pad">
        <h2>{f.a_facturer ? 'Facture prête · ' + euro(f.montant_ht) + ' HT' : 'Rien à facturer'}</h2>
        <p>{f.motif}</p>
        {f.lignes.map((l, i) => (
          <div className="between" key={i}>
            <span>{l.label}</span>
            <b>{euro(l.montant)}</b>
          </div>
        ))}
        {d.necessaire && (
          <>
            <h2>
              {d.estimation
                ? 'Devis préparé · ' + euro(d.estimation.montant_ht) + ' HT'
                : 'Devis à chiffrer au bureau'}
            </h2>
            <p>{d.motif}</p>
          </>
        )}
        <a
          className="source"
          href={'/source/scheduled_interventions/' + b.planned_id}
          target="_blank"
          rel="noreferrer"
        >
          Source · {b.planned_id}
        </a>
      </div>
      <details className="sheet entry">
        <summary>Compte rendu client</summary>
        <p className="whitespace-pre-line">{r.compte_rendu_client}</p>
      </details>
    </>
  )
}
