import {euro} from '@/lib/format'
export type Action=Record<string,any>
export default function Decision({a}:{a:Action}){return <div className="card"><b>{a.title}</b><p>{a.detail}</p>{a.amount_eur&&euro(a.amount_eur)}</div>}