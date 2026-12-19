import type {AgentsData} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, money, plural} from './ChartFrame'
import s from './charts.module.css'

const PENDING = 'var(--ai)', DONE = 'var(--gain)'

/** Potentiel par agent : montant en attente de validation et montant validé (récupéré), empilés. */
export default function AgentsChart({data, title = 'Potential by agent', level, source}: ChartBase & {data: AgentsData}) {
  const max = Math.max(1, ...data.rows.map(r => r.pending + r.validated))
  const empty = data.pendingCount + data.validatedCount === 0
  return <ChartFrame title={title} level={level} source={source}
    label={`${title}: ${money(data.pending)} pending, ${money(data.validated)} approved`}
    sub="Amounts proposed by the agents · excl. VAT, except reminders incl. VAT"
    headline={<><b>{money(data.pending)}</b><span>to approve · {plural(data.pendingCount, 'action', 'actions')}</span>
      <span>· {money(data.validated)} approved</span></>}
    legend={[{label: 'Awaiting approval', color: PENDING}, {label: 'Approved', color: DONE}]}>
    {empty ? <p className={s.empty}>No actions proposed yet.</p> : <>
      <div className={s.bars} aria-hidden="true">
        {data.rows.map(r => {
          const total = r.pending + r.validated, unit = r.ttc ? ' incl. VAT' : ' excl. VAT'
          return <div className={s.bar} key={r.agent}
            title={`${r.label}: ${money(r.pending)}${unit} pending (${plural(r.pendingCount, 'action', 'actions')}) · ${money(r.validated)}${unit} approved (${plural(r.validatedCount, 'action', 'actions')})`}>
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
        <thead><tr><th scope="col">Agent</th><th scope="col">Pending</th><th scope="col">Approved</th></tr></thead>
        <tbody>{data.rows.map(r => <tr key={r.agent}><th scope="row">{r.label}</th>
          <td>{money(r.pending)}{r.ttc ? ' incl. VAT' : ' excl. VAT'}, {plural(r.pendingCount, 'action', 'actions')}</td>
          <td>{money(r.validated)}{r.ttc ? ' incl. VAT' : ' excl. VAT'}, {plural(r.validatedCount, 'action', 'actions')}</td></tr>)}</tbody>
      </table>
    </>}
  </ChartFrame>
}
