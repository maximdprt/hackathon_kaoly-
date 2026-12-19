import type React from 'react'
import type {SitesData, SiteFigures} from '@/lib/queries/charts'
import ChartFrame, {type ChartBase, money, pct, count} from './ChartFrame'
import s from './charts.module.css'

const ON = 'var(--slate)', OFF = 'var(--accent-line)'

type Indicator = {key: string; title: string; hint: string; value: (f: SiteFigures) => number; format: (v: number) => string; scale: 'max' | 'percent'; detail: (f: SiteFigures) => string}
const INDICATORS: Indicator[] = [
  {key: 'unbilled', title: 'Interventions non facturées', hint: '12 derniers mois · € HT · plus bas = mieux', value: f => f.unbilled12m, format: money, scale: 'max',
    detail: f => `stock total ${money(f.unbilledStock)} HT sur ${count(f.unbilledCount)} interventions`},
  {key: 'repair', title: 'Réparé au premier passage', hint: 'dépannages, 12 derniers mois · plus haut = mieux', value: f => f.repair12m, format: pct, scale: 'percent',
    detail: () => 'dépannages terminés résolus dès la 1re visite'},
  {key: 'renewal', title: 'Contrats exprès renouvelés', hint: '12 derniers mois · plus haut = mieux', value: f => f.renewal12m, format: pct, scale: 'percent',
    detail: f => `${count(f.renewed12m)} renouvelés, ${count(f.expired12m)} échus sans renouvellement`},
]
const SITES = [{id: 'idf', name: 'Paris', pick: (d: SitesData) => d.paris}, {id: 'lyon', name: 'Lyon', pick: (d: SitesData) => d.lyon}] as const

/** Paris contre Lyon : un petit graphique par indicateur, chacun avec sa propre échelle partant de zéro. */
export default function SitesChart({data, title = 'Paris contre Lyon', level, source}: ChartBase & {data: SitesData}) {
  return <ChartFrame title={title} level={level} source={source} label={`${title}, trois indicateurs comparés`}
    sub={data.focus ? `Agence ${data.focus === 'idf' ? 'Paris' : 'Lyon'} mise en avant` : 'Les deux agences, données au 1er décembre 2026'}>
    <div className={s.multiples}>
      {INDICATORS.map(ind => {
        const vals = SITES.map(site => ({...site, v: ind.value(site.pick(data)), f: site.pick(data)}))
        const top = ind.scale === 'percent' ? 100 : Math.max(1, ...vals.map(x => x.v)) * 1.08
        return <section className={s.panel} key={ind.key}>
          <div><h3>{ind.title}</h3><p>{ind.hint}</p></div>
          <div className={s.plot} aria-hidden="true">
            {vals.map(x => <div className={s.col} key={x.id} style={{'--h': `${(x.v / top) * 100}%`} as React.CSSProperties} title={`${x.name} : ${ind.format(x.v)} · ${ind.detail(x.f)}`}>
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
