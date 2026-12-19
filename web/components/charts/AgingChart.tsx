import type {AgingData} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, money, plural} from './ChartFrame'
import s from './charts.module.css'

const DUE = 'var(--faint)', LATE = 'var(--loss)'

/** Balance âgée des factures ouvertes (TTC), une barre par tranche de retard. */
export default function AgingChart({data, title = 'Balance âgée des impayés', level, source}: ChartBase & {data: AgingData}) {
  const max = Math.max(1, ...data.rows.map(r => r.amount))
  // Part en pourcentage plutôt qu'un total recalculé : la somme des tranches arrondies peut différer d'1 € de la tuile « impayés ».
  const share = Math.round((data.overdueAmount / Math.max(1, data.amount)) * 100)
  return <ChartFrame title={title} level={level} source={source}
    label={`${title} : ${share} % du montant ouvert est en retard, ${plural(data.overdueInvoices, 'facture', 'factures')}`}
    sub={`${plural(data.invoices, 'facture ouverte', 'factures ouvertes')} au 1er décembre 2026 · montants TTC`}
    headline={<><b>{share} %</b><span>du montant ouvert est en retard · {plural(data.overdueInvoices, 'facture', 'factures')}</span></>}
    legend={[{label: 'Non échues', color: DUE}, {label: 'En retard', color: LATE}]}>
    {data.invoices === 0 ? <p className={s.empty}>Aucune facture ouverte sur ce périmètre.</p> : <>
      <div className={s.bars} aria-hidden="true">
        {data.rows.map(r => <div className={s.bar} key={r.bucket} title={`${r.label} : ${money(r.amount)} TTC · ${plural(r.invoices, 'facture', 'factures')}`}>
          <span className={s.label}>{r.label}</span>
          <span className={s.track}>{r.amount > 0 && <i className={s.seg} style={{width: `${(r.amount / max) * 100}%`, background: r.overdue ? LATE : DUE}}/>}</span>
          <span className={s.value}><b>{money(r.amount)}</b><small>{plural(r.invoices, 'facture', 'factures')}</small></span>
        </div>)}
      </div>
      <table className={s.sr}>
        <caption>{title}, montants TTC</caption>
        <thead><tr><th scope="col">Tranche</th><th scope="col">Montant TTC</th><th scope="col">Factures</th></tr></thead>
        <tbody>{data.rows.map(r => <tr key={r.bucket}><th scope="row">{r.label}</th><td>{money(r.amount)}</td><td>{r.invoices}</td></tr>)}</tbody>
      </table>
    </>}
  </ChartFrame>
}
