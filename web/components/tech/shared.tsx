import { useEffect, useState } from 'react'
import { Navigation, Phone } from 'lucide-react'
export type Row = Record<string, any>
export function useData<T>(path: string, version = 0) {
  const [result, set] = useState<{ key: string; value?: T; error?: boolean }>()
  const [retry, again] = useState(0)
  const key = path + ':' + version + ':' + retry
  useEffect(() => {
    if (!path) return
    const control = new AbortController()
    fetch('/tech/data?' + path, { signal: control.signal })
      .then((r) => {
        if (!r.ok) throw Error()
        return r.json()
      })
      .then((value) => set({ key, value }))
      .catch(() => {
        if (!control.signal.aborted) set({ key, error: true })
      })
    return () => control.abort()
  }, [key, path])
  const current = result?.key === key ? result : null
  const loading = current?.error ? (
    <div role="alert">
      Impossible de charger les données.<button onClick={() => again(retry + 1)}>Réessayer</button>
    </div>
  ) : (
    <div role="status" aria-label="Chargement" className="skeleton">
      <i />
      <i />
      <i />
    </div>
  )
  return [current?.value, loading] as const
}
export function Contact({ job: j }: { job: Row }) {
  const address = [j.address, j.postal_code, j.city].filter(Boolean).join(' ')
  return (
    <>
      <p>{address || 'Adresse à confirmer avec le bureau'}</p>
      <div className="tools">
        {address && (
          <a
            className="btn"
            target="_blank"
            rel="noreferrer"
            href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(address)}
          >
            <Navigation size={20} />
            Itinéraire
          </a>
        )}
        {j.phone ? (
          <a
            className="btn"
            href={'tel:' + j.phone.replace(/\s/g, '')}
            aria-label={'Appeler ' + (j.contact_name || j.phone)}
          >
            <Phone size={20} />
            Appeler
          </a>
        ) : (
          <span>Téléphone inconnu</span>
        )}
      </div>
    </>
  )
}
export const hour = (s: string) => s?.slice(0, 5)
export const machine = (j: Row) =>
  [j.equipment_type, j.brand, j.model].filter(Boolean).join(' ') || 'Machine à identifier'
export const coverage = (j: Row) =>
  j.under_contract ? 'Contrat ' + j.contract_tier : j.equipment_id ? 'Hors contrat' : 'Contrat à vérifier'
export const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
