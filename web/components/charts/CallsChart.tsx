import type {CallsData} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, pct, count} from './ChartFrame'
import s from './charts.module.css'

const LOSS = 'var(--loss)', NEUTRAL = 'var(--faint)'

/** Part d'appels manqués le lundi 8h-10h contre le reste de la semaine. La piste grise = 100 % des appels. */
export default function CallsChart({data, title = 'Appels perdus', level, source}: ChartBase & {data: CallsData}) {
  const ratio = data.other > 0 ? data.monday / data.other : 0
  const rows = [
    {key: 'monday', label: 'Lundi 8 h-10 h', v: data.monday, color: LOSS},
    {key: 'other', label: 'Reste de la semaine', v: data.other, color: NEUTRAL},
  ]
  return <ChartFrame title={title} level={level} source={source}
    label={`${title} : ${pct(data.monday)} le lundi de 8 h à 10 h contre ${pct(data.other)} le reste du temps`}
    sub={`Part des appels sans réponse · ${count(data.calls)} appels reçus, ${pct(data.missed)} manqués au total`}
    headline={ratio > 0 ? <><b>{ratio.toLocaleString('fr-FR', {maximumFractionDigits: 1})} fois plus</b><span>d’appels perdus le lundi matin</span></> : undefined}>
    {data.calls === 0 ? <p className={s.empty}>Aucun appel sur ce périmètre.</p> : <>
      <div className={s.bars} aria-hidden="true">
        {rows.map(r => <div className={s.bar} key={r.key} title={`${r.label} : ${pct(r.v)} des appels manqués`}>
          <span className={s.label}>{r.label}</span>
          <span className={`${s.track} ${s.full}`}><i className={s.seg} style={{width: `${r.v}%`, background: r.color}}/></span>
          <span className={s.value}><b>{pct(r.v)}</b><small>manqués</small></span>
        </div>)}
      </div>
      <table className={s.sr}>
        <caption>{title}, part des appels manqués</caption>
        <tbody>{rows.map(r => <tr key={r.key}><th scope="row">{r.label}</th><td>{pct(r.v)}</td></tr>)}</tbody>
      </table>
    </>}
  </ChartFrame>
}
