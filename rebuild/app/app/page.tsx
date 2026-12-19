import Link from 'next/link'
import Logo from '@/components/Logo'
import DoneMark from '@/components/DoneMark'
import {currentTech} from '@/lib/current'
import {day, weekCounts} from '@/lib/tech'
import {WEEK, VISIT_TYPE, SCHED_STATUS, tco2} from '@/lib/rules'
import {dayLabel, dayShort, hm} from '@/lib/format'
import {Package, RotateCcw, ShieldAlert, Wrench} from 'lucide-react'

export default async function Tournee({searchParams}: {searchParams: Promise<{d?: string}>}) {
  const {d: dParam} = await searchParams
  const t = await currentTech()
  const counts = await weekCounts(t.technician_id)
  const d = dParam && WEEK.includes(dParam) ? dParam : (WEEK.find(x => counts[x]) ?? WEEK[0])
  const visits = await day(t.technician_id, d)
  const first = t.full_name.split(' ')[0]
  const parts = visits.filter(v => v.expected_part_ref).length
  const outOfContract = visits.filter(v => !v.under_contract).length
  const returns = visits.filter(v => v.visit_type === 'revisite').length

  return <div className="scroll">
    <header className="top">
      <div className="top-row"><Logo size={22} halo="var(--night)" mode="draw" site={t.site}/><Link href="/app/profil" className="avatar">{t.initials}</Link></div>
      <h1>Bonjour {first}</h1>
      <p className="sub">{dayLabel(d)} · {t.site === 'idf' ? 'Paris' : 'Lyon'} · {t.job_title}</p>
      <nav className="days" aria-label="Jours de la semaine">
        {WEEK.map(x => {const s = dayShort(x); return <Link key={x} href={`/app?d=${x}`} className={'day' + (x === d ? ' on' : '')}><span>{s.dow}</span><b>{s.d}</b><i>{counts[x] ? `${counts[x]} visite${counts[x] > 1 ? 's' : ''}` : 'libre'}</i></Link>})}
      </nav>
    </header>
    <div className="sum">
      <div><b>{visits.length}</b>visite{visits.length > 1 ? 's' : ''}</div>
      <div><b>{returns}</b>retour{returns > 1 ? 's' : ''} pièce</div>
      <div className="m"><b>{outOfContract}</b>hors contrat</div>
    </div>
    <div className="body fade-in">
      {parts > 0 && <div className="alert brand"><span className="ic"><Package size={16}/></span><div><b>{parts} pièce{parts > 1 ? 's' : ''} à charger avant de partir</b>Vérifiées contre le stock de ton camion.</div></div>}
      {visits.length === 0 && <div className="card"><h3>Pas de visite planifiée</h3><p className="muted">Choisis un autre jour.</p></div>}
      {visits.map((v, i) => {
        const t5 = tco2(v.refrigerant, v.charge_kg)
        return <DoneMark key={v.planned_id} id={v.planned_id}><Link href={`/app/visite/${v.planned_id}`} className="visit fade-in" style={{animationDelay: i * 40 + 'ms'}}>
          <div className="t num">{hm(v.slot_start)}<small>{hm(v.slot_end)}</small></div>
          <div>
            <h3>{v.client_name}</h3>
            <p className="addr">{v.address}{v.city ? ', ' + v.city : ''}</p>
            <div className="tags">
              {v.priority === 'P1' && <span className="tag urgent">Urgent</span>}
              <span className="tag dark">{v.visit_type === 'revisite' ? <RotateCcw size={11}/> : <Wrench size={11}/>}{VISIT_TYPE[v.visit_type] ?? v.visit_type}</span>
              {v.status !== 'planifiee' && <span className="tag brand">{SCHED_STATUS[v.status] ?? v.status}</span>}
              {v.under_contract ? <span className="tag ok">Contrat {v.contract_tier}</span> : <span className="tag money">Hors contrat · facturable</span>}
              {v.expected_part_ref && <span className="tag brand"><Package size={11}/>{v.van_qty ? 'pièce dans le camion' : 'pièce à prendre'}</span>}
              {t5 != null && t5 >= 5 && <span className="tag"><ShieldAlert size={11}/>F-gas {t5.toLocaleString('fr-FR', {maximumFractionDigits: 1})} t</span>}
            </div>
          </div>
        </Link></DoneMark>
      })}
    </div>
  </div>
}
