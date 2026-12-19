import type {AgingData} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, money, plural} from './ChartFrame'
import s from './charts.module.css'

const DUE = 'var(--faint)', LATE = 'var(--loss)'

/** Balance âgée des factures ouvertes (TTC), une barre par tranche de retard. */
export default function AgingChart({data, title = 'Aged receivables', level, source}: ChartBase & {data: AgingData}) {
  const max = Math.max(1, ...data.rows.map(r => r.amount))
  // Part en pourcentage plutôt qu'un total recalculé : la somme des tranches arrondies peut différer d'1 € de la tuile « impayés ».
  const share = Math.round((data.overdueAmount / Math.max(1, data.amount)) * 100)
  return <ChartFrame title={title} level={level} source={source}
    label={`${title}: ${share}% of the open amount is overdue, ${plural(data.overdueInvoices, 'invoice', 'invoices')}`}
    sub={`${plural(data.invoices, 'open invoice', 'open invoices')} at 1 December 2026 · amounts incl. VAT`}
    headline={<><b>{share}%</b><span>of the open amount is overdue · {plural(data.overdueInvoices, 'invoice', 'invoices')}</span></>}
    legend={[{label: 'Not yet due', color: DUE}, {label: 'Overdue', color: LATE}]}>
    {data.invoices === 0 ? <p className={s.empty}>No open invoices in this scope.</p> : <>
      <div className={s.bars} aria-hidden="true">
        {data.rows.map(r => <div className={s.bar} key={r.bucket} title={`${r.label}: ${money(r.amount)} incl. VAT · ${plural(r.invoices, 'invoice', 'invoices')}`}>
          <span className={s.label}>{r.label}</span>
          <span className={s.track}>{r.amount > 0 && <i className={s.seg} style={{width: `${(r.amount / max) * 100}%`, background: r.overdue ? LATE : DUE}}/>}</span>
          <span className={s.value}><b>{money(r.amount)}</b><small>{plural(r.invoices, 'invoice', 'invoices')}</small></span>
        </div>)}
      </div>
      <table className={s.sr}>
        <caption>{title}, amounts incl. VAT</caption>
        <thead><tr><th scope="col">Bucket</th><th scope="col">Amount incl. VAT</th><th scope="col">Invoices</th></tr></thead>
        <tbody>{data.rows.map(r => <tr key={r.bucket}><th scope="row">{r.label}</th><td>{money(r.amount)}</td><td>{r.invoices}</td></tr>)}</tbody>
      </table>
    </>}
  </ChartFrame>
}
