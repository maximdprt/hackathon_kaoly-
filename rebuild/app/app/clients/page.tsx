import Link from 'next/link'
import {currentTech} from '@/lib/current'
import {weekClients, machine} from '@/lib/tech'
import {dayLabel, dmy, eur, num} from '@/lib/format'
import {VISIT_TYPE, OUTCOME, tco2} from '@/lib/rules'
import {Search, Phone} from 'lucide-react'

export default async function Clients({searchParams}: {searchParams: Promise<{q?: string}>}) {
  const {q} = await searchParams
  const t = await currentTech()
  const [clients, m] = await Promise.all([weekClients(t.technician_id), q ? machine(q.trim()) : Promise.resolve(null)])
  return <div className="scroll">
    <header className="top"><h1>Clients</h1><p className="sub">Tes {clients.length} clients de la semaine, et n'importe quelle machine du parc.</p>
      <form action="/app/clients" style={{position: 'relative', marginTop: 14}}><Search size={16} style={{position: 'absolute', left: 12, top: 15}} color="var(--muted)"/>
        <input name="q" defaultValue={q} className="input" style={{paddingLeft: 36}} placeholder="Plaque machine : EQ-… ou n° de série"/></form>
    </header>
    <div className="body fade-in">
      {q && !m && <div className="alert urgent"><span className="ic"><Search size={16}/></span><div><b>Machine introuvable</b>Vérifie l'identifiant sur la plaque (EQ-xxxxxx) ou le n° de série.</div></div>}
      {m && <div className="card stack">
        <div className="row between"><h3>{m.equipment_type}</h3>{m.under_contract ? <span className="tag ok">Contrat {m.contract_tier}</span> : <span className="tag money">Hors contrat</span>}</div>
        <p className="muted" style={{fontSize: 13.5}}>{m.brand} {m.model} · <span className="mono">{m.equipment_id}</span> · {m.client_name}</p>
        <dl className="kv"><dt>Fluide</dt><dd>{m.refrigerant ?? '—'} {m.charge_kg ? `· ${num(m.charge_kg, 2)} kg · ${num(tco2(m.refrigerant, m.charge_kg) ?? 0, 1)} t CO2eq` : ''}</dd><dt>Mise en service</dt><dd>{dmy(m.commissioned_on)}</dd><dt>Dernier contrôle F-gas</dt><dd>{dmy(m.last_leak_check_on)}</dd></dl>
        <ul className="hist" style={{margin: '6px 0 0'}}>{m.history.map(h => <li key={h.intervention_id}><b>{dmy(h.visit_date)}</b> · {VISIT_TYPE[h.visit_type] ?? h.visit_type}{h.outcome ? ' · ' + (OUTCOME[h.outcome] ?? h.outcome) : ''}{h.notes && <p>{h.notes}</p>}</li>)}</ul>
      </div>}
      <div className="sec-t">CETTE SEMAINE</div>
      {clients.map(c => <div key={c.client_id} className="card tight row between">
        <div><b>{c.name}</b><p className="muted" style={{fontSize: 13}}>{c.city} · {dayLabel(c.next_date)}{c.visits > 1 ? ` · ${c.visits} visites` : ''}</p>
          <div className="row" style={{gap: 5, marginTop: 6}}>{c.under_contract ? <span className="tag ok">Sous contrat</span> : <span className="tag">Sans contrat</span>}{c.overdue_ttc > 0 && <span className="tag money">{eur(c.overdue_ttc)} impayés</span>}</div></div>
        {c.phone && <a className="btn sm" href={'tel:' + c.phone.replace(/\s/g, '')} aria-label={'Appeler ' + c.name}><Phone size={16}/></a>}
      </div>)}
      <Link href="/app" className="btn ghost">Retour à la tournée</Link>
    </div>
  </div>
}
