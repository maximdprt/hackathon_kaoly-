import type {CallsData} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, pct, count} from './ChartFrame'
import s from './charts.module.css'

const LOSS = 'var(--loss)', NEUTRAL = 'var(--faint)'

/** Part d'appels manqués le lundi 8h-10h contre le reste de la semaine. La piste grise = 100 % des appels. */
export default function CallsChart({data, title = 'Missed calls', level, source}: ChartBase & {data: CallsData}) {
  const ratio = data.other > 0 ? data.monday / data.other : 0
  const rows = [
    {key: 'monday', label: 'Monday 8–10 am', v: data.monday, color: LOSS},
    {key: 'other', label: 'Rest of the week', v: data.other, color: NEUTRAL},
  ]
  return <ChartFrame title={title} level={level} source={source}
    label={`${title}: ${pct(data.monday)} on Monday 8–10 am vs ${pct(data.other)} the rest of the time`}
    sub={`Share of unanswered calls · ${count(data.calls)} calls received, ${pct(data.missed)} missed overall`}
    headline={ratio > 0 ? <><b>{ratio.toLocaleString('en-GB', {maximumFractionDigits: 1})}× more</b><span>missed calls on Monday morning</span></> : undefined}>
    {data.calls === 0 ? <p className={s.empty}>No calls in this scope.</p> : <>
      <div className={s.bars} aria-hidden="true">
        {rows.map(r => <div className={s.bar} key={r.key} title={`${r.label}: ${pct(r.v)} of calls missed`}>
          <span className={s.label}>{r.label}</span>
          <span className={`${s.track} ${s.full}`}><i className={s.seg} style={{width: `${r.v}%`, background: r.color}}/></span>
          <span className={s.value}><b>{pct(r.v)}</b><small>missed</small></span>
        </div>)}
      </div>
      <table className={s.sr}>
        <caption>{title}, share of calls missed</caption>
        <tbody>{rows.map(r => <tr key={r.key}><th scope="row">{r.label}</th><td>{pct(r.v)}</td></tr>)}</tbody>
      </table>
    </>}
  </ChartFrame>
}
