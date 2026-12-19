import type {AgentsData} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, money, plural} from './ChartFrame'
import s from './charts.module.css'

const PENDING = 'var(--ai)', DONE = 'var(--gain)'

/** Potentiel par agent : montant en attente de validation et montant validé (récupéré), empilés. */
export default function AgentsChart({data, title = 'Potentiel par agent', level, source}: ChartBase & {data: AgentsData}) {
  const max = Math.max(1, ...data.rows.map(r => r.pending + r.validated))
  const empty = data.pendingCount + data.validatedCount === 0
  return <ChartFrame title={title} level={level} source={source}
    label={`${title} : ${money(data.pending)} en attente, ${money(data.validated)} validés`}
    sub="Montants proposés par les agents · HT, sauf relances en TTC"
    headline={<><b>{money(data.pending)}</b><span>à valider · {plural(data.pendingCount, 'action', 'actions')}</span>
      <span>· {money(data.validated)} validés</span></>}
    legend={[{label: 'En attente de validation', color: PENDING}, {label: 'Validé', color: DONE}]}>
    {empty ? <p className={s.empty}>Aucune action proposée pour l’instant.</p> : <>
      <div className={s.bars} aria-hidden="true">
        {data.rows.map(r => {
          const total = r.pending + r.validated, unit = r.ttc ? ' TTC' : ' HT'
          return <div className={s.bar} key={r.agent}
            title={`${r.label} : ${money(r.pending)}${unit} en attente (${plural(r.pendingCount, 'action', 'actions')}) · ${money(r.validated)}${unit} validés (${plural(r.validatedCount, 'action', 'actions')})`}>
            <span className={s.label}>{r.label}</span>
            <span className={s.track}>
              {r.pending > 0 && <i className={s.seg} style={{width: `${(r.pending / max) * 100}%`, background: PENDING}}/>}
              {r.validated > 0 && <i className={s.seg} style={{width: `${(r.validated / max) * 100}%`, background: DONE}}/>}
            </span>
            <span className={s.value}><b>{total > 0 ? money(total) + unit : '—'}</b><small>{plural(r.pendingCount + r.validatedCount, 'action', 'actions')}</small></span>
          </div>
        })}
      </div>
      <table className={s.sr}>
        <caption>{title}</caption>
        <thead><tr><th scope="col">Agent</th><th scope="col">En attente</th><th scope="col">Validé</th></tr></thead>
        <tbody>{data.rows.map(r => <tr key={r.agent}><th scope="row">{r.label}</th>
          <td>{money(r.pending)}{r.ttc ? ' TTC' : ' HT'}, {plural(r.pendingCount, 'action', 'actions')}</td>
          <td>{money(r.validated)}{r.ttc ? ' TTC' : ' HT'}, {plural(r.validatedCount, 'action', 'actions')}</td></tr>)}</tbody>
      </table>
    </>}
  </ChartFrame>
}
