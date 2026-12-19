import {techs} from '@/lib/tech'
import {currentTech} from '@/lib/current'
import {pickTech} from './actions'

const STATUS: Record<string, string> = {travail: 'au travail', conge: 'en congé', maladie: 'en arrêt', formation: 'en formation'}

export default async function Profil() {
  const [all, me] = await Promise.all([techs(), currentTech()])
  return <div className="scroll">
    <header className="top"><div className="row" style={{gap: 12}}><span className="avatar" style={{width: 48, height: 48, fontSize: 15}}>{me.initials}</span><div><h1 style={{margin: 0, fontSize: 21}}>{me.full_name}</h1><p className="sub">{me.job_title} · {me.site === 'idf' ? 'Paris' : 'Lyon'}{me.tech_level ? ' · ' + me.tech_level : ''} · <span className="mono">{me.technician_id}</span></p></div></div></header>
    <div className="body fade-in">
      <div className="sec-t">DÉMO : VOIR L'APP D'UN AUTRE TECHNICIEN ({all.length} planifiés cette semaine)</div>
      {(['idf', 'lyon'] as const).map(s => <div key={s} className="stack">
        <div className="sec-t">{s === 'idf' ? 'PARIS' : 'LYON'}</div>
        {all.filter(t => t.site === s).map(t => <form key={t.technician_id} action={pickTech}><input type="hidden" name="id" value={t.technician_id}/>
          <button className="card tight row between" style={{width: '100%', textAlign: 'left', borderColor: t.technician_id === me.technician_id ? 'var(--brand)' : undefined}}>
            <span><b>{t.full_name}</b>{t.initials_ambiguous ? <span className="mono muted"> {t.technician_id}</span> : null}<br/><span className="muted" style={{fontSize: 12.5}}>{t.job_title} · {t.roster_status ? STATUS[t.roster_status] ?? t.roster_status : '—'}{t.on_call ? ' · astreinte' : ''}</span></span>
            <span className="tag brand">{t.planned_week} visite{t.planned_week > 1 ? 's' : ''}</span>
          </button></form>)}
      </div>)}
    </div>
  </div>
}
