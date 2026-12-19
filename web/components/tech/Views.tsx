import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ChevronRight,
  TriangleAlert,
  Package,
  Headphones,
  Share2,
  Snowflake,
  CheckCheck,
  Truck,
  Mail,
  Square,
  Clock3,
} from 'lucide-react'
import { date, n, siteName } from '@/lib/format'
import { label, PRIORITY, VISIT_TYPE, OUTCOME, AGENT_STATUS } from '@/lib/labels'
import { Contact, Row, hour, machine, coverage, useData, fold } from './shared'

function sources(p: Row): string[] {
  if (!p) return []
  const list: string[] = []
  if (p.mine) list.push(p.mine + ' dans ton camion')
  if (p.magasin) list.push(p.magasin + ' au magasin de ' + p.depot)
  for (const c of p.camions) list.push(c.qte + ' chez ' + c.tech)
  return list.length ? list : ['Indisponible. Contacte le bureau.']
}
function History({ visits }: { visits: Row[] }) {
  return visits?.length ? (
    <>
      {visits.map((v) => (
        <div key={v.intervention_id} className="entry">
          <b>
            {date(v.visit_date)} · {label(VISIT_TYPE, v.visit_type)}
          </b>
          <p>{v.notes || v.reported_symptom || label(OUTCOME, v.outcome)}</p>
        </div>
      ))}
    </>
  ) : (
    <p>Aucune visite enregistrée.</p>
  )
}
export function Visit({
  job: j,
  done,
  next,
  client,
}: {
  job: Row
  done: boolean
  next: boolean
  client: () => void
}) {
  const [shared, set] = useState(''),
    [audio, speak] = useState<'idle' | 'playing' | 'read'>('idle')
  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  const path = '/suivi/' + encodeURIComponent(j.planned_id)
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch(path, { method: 'HEAD', signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setFallback(response.status === 404)
      })
      .catch(() => {})
    return () => controller.abort()
  }, [path])
  const url = () => location.origin + (fallback ? '/tech' : '') + path
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Suivi de votre intervention Brévane', url: url() })
        return
      }
      await navigator.clipboard.writeText(url())
      set('Lien copié')
    } catch (e) {
      if (e.name !== 'AbortError') set(url())
    }
  }
  const warning = j.repeat >= 3 ? 'Panne répétée · ' + j.repeat + ' dépannages en six mois' : ''
  const part = j.part
  const brief = [
    hour(j.slot_start),
    label(VISIT_TYPE, j.visit_type),
    j.client_name,
    j.address,
    j.city,
    machine(j),
    coverage(j),
    warning,
    part?.label,
    ...sources(part),
    j.dispatch_notes,
  ]
    .filter(Boolean)
    .join('. ')
  function play() {
    const synth = window.speechSynthesis
    if (!synth) {
      speak('read')
      return
    }
    if (audio === 'playing') {
      synth.cancel()
      speak('idle')
      return
    }
    const line = new SpeechSynthesisUtterance(brief)
    line.lang = 'fr-FR'
    line.onend = () => speak('idle')
    line.onerror = () => speak('read')
    speak('playing')
    synth.speak(line)
  }
  return (
    <article className="sheet">
      <div className="slot">
        <span>
          {hour(j.slot_start)} – {hour(j.slot_end)}
        </span>
        {done ? 'Bon envoyé' : next ? 'Prochaine visite' : 'Visite sélectionnée'}
      </div>
      <div className="pad">
        <div className="between">
          <b>{label(VISIT_TYPE, j.visit_type)}</b>
          <strong className={j.priority === 'P1' ? 'text-loss' : ''}>{label(PRIORITY, j.priority)}</strong>
        </div>
        <h2 className="customer">{j.client_name}</h2>
        <Contact job={j} />
        {warning && (
          <div className="warning">
            <TriangleAlert size={20} />
            {warning}
          </div>
        )}
        <div className="fact">
          <Snowflake />
          <div>
            <b>{j.equipment_type || 'Machine à identifier'}</b>
            <p>{[j.brand, j.model, j.age].filter(Boolean).join(' · ')}</p>
            <p>{[coverage(j), j.refrigerant].filter(Boolean).join(' · ')}</p>
          </div>
        </div>
        {part && (
          <div className="fact">
            <Package />
            <div>
              <b>{part.label || part.part_ref}</b>
              <p>{sources(part)[0]}</p>
              {sources(part).length > 1 && (
                <details>
                  <summary>Autres stocks</summary>
                  {sources(part)
                    .slice(1)
                    .map((s) => (
                      <p key={s}>{s}</p>
                    ))}
                </details>
              )}
            </div>
          </div>
        )}
        <button onClick={play} aria-pressed={audio === 'playing'}>
          {audio === 'playing' ? (
            <>
              <Square />
              Arrêter la lecture
            </>
          ) : (
            <>
              <Headphones />
              Écouter mon brief
            </>
          )}
        </button>
        {audio === 'read' && <p role="status">Lecture audio indisponible. {brief}</p>}
        <button onClick={share}>
          <Share2 />
          Partager le suivi
        </button>
        {shared && <p role="status">{shared}</p>}
        <details>
          <summary>Consignes et dernières visites</summary>
          <p>{j.dispatch_notes}</p>
          <p>{[j.location, j.serial_number, part?.part_ref].filter(Boolean).join(' · ')}</p>
          <History visits={j.last_visits} />
        </details>
        {j.client_id && (
          <button onClick={client}>
            Fiche client
            <ChevronRight />
          </button>
        )}
        <a
          className="source"
          href={'/source/scheduled_interventions/' + j.planned_id}
          target="_blank"
          rel="noreferrer"
        >
          Source · {j.planned_id}
        </a>
      </div>
    </article>
  )
}
export function Parts({ jobs, stock, show }: { jobs: Row[]; stock: Row[]; show: (j: Row) => void }) {
  const [q, set] = useState('')
  const parts = jobs.filter((j) => j.part).sort((a, b) => a.part.mine - b.part.mine)
  const list = stock.filter((p) => fold(p.label + ' ' + p.part_ref).includes(fold(q)))
  return (
    <>
      <h2>À prévoir pour la tournée</h2>
      <div className="sheet">
        {parts.length ? (
          parts.map((j) => (
            <button key={j.planned_id} className="item" onClick={() => show(j)}>
              <span>
                <small>
                  {hour(j.slot_start)} · {j.client_name}
                </small>
                <b>{j.part.label || j.part.part_ref}</b>
                <small>{j.part.part_ref}</small>
                {!j.part.mine && <strong className="text-pending">À récupérer</strong>}
                {sources(j.part).map((s) => (
                  <p key={s}>{s}</p>
                ))}
              </span>
              <ChevronRight />
            </button>
          ))
        ) : (
          <p className="pad">Aucune pièce prévue pour ce jour.</p>
        )}
      </div>
      <h2>
        <Truck />
        Mon camion
      </h2>
      <input
        type="search"
        aria-label="Chercher une pièce"
        placeholder="Nom ou référence"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div className="sheet">
        {list.map((p) => (
          <div className="item" key={p.part_ref}>
            <span>
              {p.label}
              <small>{p.part_ref}</small>
            </span>
            <b>× {p.qte}</b>
          </div>
        ))}
      </div>
      {!list.length && <p>{q ? 'Aucun résultat. Essaie une autre référence.' : 'Aucun stock renseigné.'}</p>}
    </>
  )
}
export function Clients({
  id,
  site,
  jobs,
  client,
  open,
}: {
  id: string
  site: string
  jobs: Row[]
  client: string
  open: (id: string) => void
}) {
  const [q, set] = useState(''),
    [query, run] = useState('')
  useEffect(() => {
    const t = setTimeout(() => run(q.trim()), 250)
    return () => clearTimeout(t)
  }, [q])
  const base = 'id=' + encodeURIComponent(id)
  const [found, loading] = useData<Row[]>(query ? base + '&q=' + encodeURIComponent(query) : '')
  const [card, waiting] = useData<Row>(client ? base + '&client=' + encodeURIComponent(client) : '')
  if (client)
    return (
      <>
        <button onClick={() => open('')}>
          <ArrowLeft />
          Mes clients
        </button>
        {!card ? (
          waiting
        ) : (
          <>
            <div className="sheet pad">
              <h1>{card.client.name}</h1>
              <Contact job={card.client} />
              <p>
                {card.client.contact_name} {card.client.phone}
              </p>
              {card.client.email && (
                <a href={'mailto:' + card.client.email}>
                  <Mail />
                  {card.client.email}
                </a>
              )}
              <b>
                {card.contracts
                  .filter((c) => c.status === 'actif')
                  .map((c) => 'Contrat ' + c.tier)
                  .join(', ') || 'Aucun contrat actif'}
              </b>
            </div>
            <h2>Machines ({card.machines.length})</h2>
            <div className="sheet">
              {card.machines.map((m) => (
                <div className="entry" key={m.equipment_id}>
                  <b>{machine(m)}</b>
                  <small>{[m.location, m.refrigerant, coverage(m)].filter(Boolean).join(' · ')}</small>
                </div>
              ))}
            </div>
            <h2>Dernières visites</h2>
            <div className="sheet">
              <History visits={card.visits} />
            </div>
          </>
        )}
      </>
    )
  const list = q.trim()
    ? query === q.trim()
      ? found
      : null
    : jobs.filter((j, i) => j.client_id && jobs.findIndex((k) => k.client_id === j.client_id) === i)
  return (
    <>
      <h1>Mes clients</h1>
      <input
        type="search"
        aria-label="Rechercher un client"
        placeholder={'Chercher dans l’agence de ' + siteName(site)}
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <h2>{q.trim() ? 'Résultats · ' + siteName(site) : 'Ma semaine'}</h2>
      {!list ? (
        loading
      ) : !list.length ? (
        <p>Aucun client trouvé. Essaie un autre nom.</p>
      ) : (
        <div className="sheet">
          {list.map((c) => (
            <button className="item" key={c.client_id} onClick={() => open(c.client_id)}>
              <span>
                <b>{c.name || c.client_name}</b>
                <small>{c.city}</small>
              </span>
              <ChevronRight />
            </button>
          ))}
        </div>
      )}
      {list?.[0]?.total_count > list?.length && <p>Précise le nom pour affiner les résultats.</p>}
    </>
  )
}
export function Profile({
  tech,
  actions,
  minutes,
  change,
}: {
  tech: Row
  actions: Row[]
  minutes: number
  change: () => void
}) {
  const reports = actions.filter((a) => a.kind === 'bon_intervention'),
    messages = actions.filter((a) => a.message)
  const scores = reports.filter((r) => r.score != null)
  return (
    <>
      <h1>{tech.full_name}</h1>
      <p>
        {siteName(tech.site)} · {tech.technician_id}
      </p>
      <div className="sheet pad">
        <h2>
          <Clock3 />
          Temps économisé estimé
        </h2>
        <strong className="customer">{minutes} min</strong>
        <p>Pour l’équipe, sur les tâches préparées par Sentinel cette semaine.</p>
        <b>
          Score moyen des bons ·{' '}
          {scores.length
            ? n(scores.reduce((s, a) => s + Number(a.score), 0) / scores.length) + '/100'
            : 'En attente'}
        </b>
      </div>
      <h2>
        <CheckCheck />
        Mes bons envoyés ({reports.length})
      </h2>
      {!reports.length ? (
        <p>Après ta visite, ouvre « Bon » pour préparer ton premier envoi.</p>
      ) : (
        <div className="sheet">
          {reports.map((a) => (
            <details className="entry" key={a.id}>
              <summary>
                {a.client} · {date(a.day)}
              </summary>
              {a.work}
              <small>
                {a.score}/100 · {label(AGENT_STATUS, a.status)}
              </small>
            </details>
          ))}
        </div>
      )}
      <h2>
        <Mail />
        Messages préparés ({messages.length})
      </h2>
      {messages.length ? (
        <div className="sheet">
          {messages.map((a) => (
            <details key={a.id} className="entry">
              <summary>
                {a.client} · {a.subject}
              </summary>
              <small>{label(AGENT_STATUS, a.status)}</small>
              <p className="whitespace-pre-line">{a.message}</p>
            </details>
          ))}
        </div>
      ) : (
        <p>Aucun message pour le moment.</p>
      )}
      <button onClick={change}>Changer de technicien</button>
    </>
  )
}
