import type {ReactNode} from 'react'
import s from './charts.module.css'

export type LegendItem = {label: string; color: string}
export type ChartBase = {
  title?: string
  /** Niveau du titre dans la page (2 par défaut). */
  level?: 2 | 3
  /** Lien source facultatif : `<Proof keys={[...]}/>` ou `<ChartSource sql={...}/>`. */
  source?: ReactNode
}

export const money = (v: number) => Math.round(v).toLocaleString('fr-FR') + ' €'
export const pct = (v: number) => v.toLocaleString('fr-FR', {minimumFractionDigits: 1, maximumFractionDigits: 1}) + ' %'
export const count = (v: number) => v.toLocaleString('fr-FR')
export const plural = (v: number, one: string, many: string) => count(v) + ' ' + (v > 1 ? many : one)

export default function ChartFrame({title, level = 2, sub, headline, legend, note, source, children, label}: ChartBase & {
  sub?: ReactNode; headline?: ReactNode; legend?: LegendItem[]; note?: ReactNode; children: ReactNode; label: string
}) {
  const H = level === 2 ? 'h2' : 'h3'
  return <figure className={s.chart} aria-label={label}>
    <div className={s.head}>
      {title && <H>{title}</H>}
      {sub && <span className={s.sub}>{sub}</span>}
      {headline && <div className={s.headline}>{headline}</div>}
    </div>
    {legend && legend.length > 1 && <ul className={s.legend} aria-hidden="true">
      {legend.map(l => <li key={l.label}><i className={s.key} style={{background: l.color}}/>{l.label}</li>)}
    </ul>}
    {children}
    {(note || source) && <figcaption className={s.foot}>{note && <span>{note}</span>}{source}</figcaption>}
  </figure>
}

/** Lien source pour une requête hors du registre `queries` (même rendu que Proof). */
export function ChartSource({sql}: {sql: string}) {
  return <details className="source"><summary>Source ↗</summary><pre className="soft p-3 whitespace-pre-wrap break-all text-xs">{sql}</pre></details>
}
