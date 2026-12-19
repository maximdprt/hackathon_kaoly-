'use client'
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  Package,
  ClipboardPen,
  Users,
  UserRound,
  ChevronRight,
  WifiOff,
  Search,
} from 'lucide-react'
import Logo from '@/components/Logo'
import { siteName } from '@/lib/format'
import { DEMO_PLANNED_ID } from '@/lib/demo'
import { Row, fold, useData, hour } from './shared'
import { Visit, Parts, Clients, Profile } from './Views'
import Report from './Report'

const tabs = [
  ['Journée', CalendarDays],
  ['Pièces', Package],
  ['Bon', ClipboardPen],
  ['Clients', Users],
  ['Moi', UserRound],
] as const
const storage = 'sentinel.tech'
type Tour = { jobs: Row[]; days: string[]; stock: Row[]; actions: Row[]; minutes: number }
function remember(id: string) {
  try {
    localStorage.setItem(storage, id)
  } catch {}
}
export default function Field() {
  const [team, waiting] = useData<Row[]>('team')
  const [id, pick] = useState(''),
    [q, search] = useState(''),
    [offline, setOffline] = useState(false)
  useEffect(() => {
    try {
      pick(localStorage.getItem(storage) || '')
    } catch {}
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  const tech = team?.find((t) => t.technician_id === id)
  const results = team?.filter((t) =>
    fold([t.full_name, t.technician_id, siteName(t.site)].join(' ')).includes(fold(q)),
  )
  return (
    <>
      {offline && (
        <div role="alert" className="warning">
          <WifiOff />
          Hors ligne. Reconnecte-toi pour charger ou envoyer un bon.
        </div>
      )}
      {tech ? (
        <Workspace
          key={id}
          tech={tech}
          offline={offline}
          change={() => {
            remember('')
            pick('')
            search('')
          }}
        />
      ) : (
        <div className="scroll">
          <div className="field-intro">
            <div>
              <div className="word">
                <Logo size={34} />
                Sentinel
              </div>
              <h1>Qui es-tu ?</h1>
            </div>
            <img src="/illustrations/camion-frigorifique.webp" alt="" />
          </div>
          <p>Choisis ton nom pour ouvrir ta tournée.</p>
          <label className="field-search">
            <Search />
            <input
              type="search"
              aria-label="Trouver mon nom"
              placeholder="Nom, agence ou matricule"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          {!team ? (
            waiting
          ) : !results.length ? (
            <p>Aucun résultat. Essaie ton matricule.</p>
          ) : (
            <div className="sheet">
              {results.map((t) => (
                <button
                  className="item"
                  key={t.technician_id}
                  onClick={() => {
                    remember(t.technician_id)
                    pick(t.technician_id)
                  }}
                >
                  <span className="avatar">{initials(t)}</span>
                  <span>
                    <b>{t.full_name}</b>
                    <small>
                      {siteName(t.site)} · {t.technician_id}
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
const initials = (t: Row) =>
  t.full_name
    .split(' ')
    .map((s: string) => s[0])
    .slice(0, 2)
    .join('')
function Workspace({ tech, change, offline }: { tech: Row; change: () => void; offline: boolean }) {
  const id = tech.technician_id
  const [version, refresh] = useState(0),
    [data, waiting] = useData<Tour>('id=' + encodeURIComponent(id), version)
  const [tab, go] = useState(0),
    [chosen, choose] = useState(''),
    [plan, select] = useState(''),
    [client, open] = useState('')
  const [submitted, mark] = useState(false),
    [sending, lock] = useState(false)
  const [drafts, save] = useState<Record<string, string>>({})
  if (!data)
    return (
      <div className="scroll">
        {waiting}
        <button onClick={change}>Changer de technicien</button>
      </div>
    )
  const { jobs, days, actions } = data
  const sent = (j: Row) => actions.some((a) => a.kind === 'bon_intervention' && a.plan === j.planned_id)
  // Ouvrir la visite de démonstration ou le premier jour avec une panne répétée.
  const start =
    jobs.find((j) => j.planned_id === DEMO_PLANNED_ID) || jobs.find((j) => j.repeat >= 3) || jobs[0]
  const day = chosen || start?.day || days[0]
  const today = jobs.filter((j) => j.day === day)
  const next = today.find((j) => !sent(j))
  const job = today.find((j) => j.planned_id === plan) || next || today[0]
  const others = today.filter((j) => j !== job)
  const dayLabel = (d: string) =>
    new Date(d + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric' }).replace('.', '')
  function navigate(i: number) {
    if (sending) return
    if (submitted) {
      mark(false)
      select('')
      refresh((v) => v + 1)
    }
    go(i)
    open('')
  }
  function show(j: Row) {
    choose(j.day)
    select(j.planned_id)
    navigate(0)
  }
  const calendar = (
    <div className="week" role="group" aria-label="Décembre">
      {days.map((d) => (
        <button
          key={d}
          aria-pressed={day === d}
          onClick={() => {
            choose(d)
            select('')
          }}
        >
          {dayLabel(d)}
          <i data-work={jobs.some((j) => j.day === d)} />
        </button>
      ))}
    </div>
  )
  const noJob = (
    <div className="sheet pad">
      <h2>Aucune intervention prévue</h2>Choisis un jour marqué d’un point.
    </div>
  )
  const report = tab === 2 && job && !sent(job)
  return (
    <>
      <div className="top">
        <div className="word">
          <Logo size={28} />
          Sentinel
        </div>
        <button disabled={sending} onClick={() => navigate(4)} aria-label={'Profil de ' + tech.full_name}>
          {tech.full_name.split(' ')[0]}
          <span className="avatar">{initials(tech)}</span>
        </button>
      </div>
      <div className="scroll" key={[tab, day, plan].join('/')}>
        {(tab === 0 || tab === 1 || (tab === 2 && !job)) && (
          <>
            <div className="between">
              <h1>{['Ma journée', 'Mes pièces', 'Mon bon'][tab]}</h1>
              <span>
                {new Date(day + 'T12:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
              </span>
            </div>
            {calendar}
          </>
        )}
        {tab === 0 &&
          (job ? (
            <>
              <Visit
                job={job}
                done={sent(job)}
                next={next === job}
                client={() => {
                  open(job.client_id)
                  go(3)
                }}
              />
              {!!others.length && (
                <>
                  <h2>Autres interventions</h2>
                  <div className="sheet">
                    {others.map((j) => (
                      <button className="item" key={j.planned_id} onClick={() => show(j)}>
                        <b>{hour(j.slot_start)}</b>
                        <span>
                          {j.client_name}
                          <small>{sent(j) ? 'Bon envoyé' : j.city}</small>
                        </span>
                        <ChevronRight />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            noJob
          ))}
        {tab === 1 && <Parts jobs={today.filter((j) => !sent(j))} stock={data.stock} show={show} />}
        {tab === 2 &&
          (!job ? (
            noJob
          ) : sent(job) ? (
            <div className="sheet pad">
              <h2>Bon envoyé</h2>
              {job.client_name}
              <button onClick={() => navigate(4)}>Mes bons envoyés</button>
              {next && <button onClick={() => show(next)}>Prochaine intervention</button>}
            </div>
          ) : (
            <Report
              job={job}
              id={id}
              offline={offline}
              text={drafts[job.planned_id] || ''}
              write={(text) => save({ ...drafts, [job.planned_id]: text })}
              lock={lock}
              onSent={() => mark(true)}
              done={() => navigate(4)}
            />
          ))}
        {tab === 3 && <Clients id={id} site={tech.site} jobs={jobs} client={client} open={open} />}
        {tab === 4 && <Profile tech={tech} {...data} change={change} />}
      </div>
      <nav aria-label="Mon espace">
        {tabs.map(([name, Icon], i) => (
          <button
            disabled={sending}
            key={name}
            onClick={() => navigate(i)}
            aria-current={tab === i ? 'page' : undefined}
            data-main={i === 2 && !report}
            aria-label={i === 2 ? 'Mon bon' : name}
          >
            <Icon />
            {name}
          </button>
        ))}
      </nav>
    </>
  )
}
