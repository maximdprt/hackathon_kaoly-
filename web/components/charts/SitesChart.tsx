import type React from 'react'
import type {SitesData, SiteFigures} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, money, pct, count} from './ChartFrame'
import s from './charts.module.css'

const ON = 'var(--slate)', OFF = 'var(--accent-line)'

type Indicator = {key: string; title: string; hint: string; value: (f: SiteFigures) => number; format: (v: number) => string; scale: 'max' | 'percent'; detail: (f: SiteFigures) => string}
const INDICATORS: Indicator[] = [
  {key: 'unbilled', title: 'Unbilled jobs', hint: 'last 12 months · € excl. VAT · lower is better', value: f => f.unbilled12m, format: money, scale: 'max',
    detail: f => `total backlog ${money(f.unbilledStock)} excl. VAT across ${count(f.unbilledCount)} jobs`},
  {key: 'repair', title: 'First-time fix rate', hint: 'repairs, last 12 months · higher is better', value: f => f.repair12m, format: pct, scale: 'percent',
    detail: () => 'completed repairs fixed on the first visit'},
  {key: 'renewal', title: 'Express contracts renewed', hint: 'last 12 months · higher is better', value: f => f.renewal12m, format: pct, scale: 'percent',
    detail: f => `${count(f.renewed12m)} renewed, ${count(f.expired12m)} expired without renewal`},
]
const SITES = [{id: 'idf', name: 'Paris', pick: (d: SitesData) => d.paris}, {id: 'lyon', name: 'Lyon', pick: (d: SitesData) => d.lyon}] as const

/** Paris contre Lyon : un petit graphique par indicateur, chacun avec sa propre échelle partant de zéro. */
export default function SitesChart({data, title = 'Paris vs Lyon', level, source}: ChartBase & {data: SitesData}) {
  return <ChartFrame title={title} level={level} source={source} label={`${title}, three indicators compared`}
    sub={data.focus ? `${data.focus === 'idf' ? 'Paris' : 'Lyon'} branch highlighted` : 'Both branches, data at 1 December 2026'}>
    <div className={s.multiples}>
      {INDICATORS.map(ind => {
        const vals = SITES.map(site => ({...site, v: ind.value(site.pick(data)), f: site.pick(data)}))
        const top = ind.scale === 'percent' ? 100 : Math.max(1, ...vals.map(x => x.v)) * 1.08
        return <section className={s.panel} key={ind.key}>
          <div><h3>{ind.title}</h3><p>{ind.hint}</p></div>
          <div className={s.plot} aria-hidden="true">
            {vals.map(x => <div className={s.col} key={x.id} style={{'--h': `${(x.v / top) * 100}%`} as React.CSSProperties} title={`${x.name}: ${ind.format(x.v)} · ${ind.detail(x.f)}`}>
              <b>{ind.format(x.v)}</b>
              <i style={{background: !data.focus || data.focus === x.id ? ON : OFF}}/>
            </div>)}
          </div>
          <div className={s.names} aria-hidden="true">{vals.map(x => <span key={x.id} className={data.focus === x.id ? s.on : undefined}>{x.name}</span>)}</div>
          <table className={s.sr}>
            <caption>{ind.title} ({ind.hint})</caption>
            <tbody>{vals.map(x => <tr key={x.id}><th scope="row">{x.name}</th><td>{ind.format(x.v)}</td><td>{ind.detail(x.f)}</td></tr>)}</tbody>
          </table>
        </section>
      })}
    </div>
  </ChartFrame>
}
