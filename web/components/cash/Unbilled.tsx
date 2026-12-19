import {n,date,siteName} from '@/lib/format'
import {VISIT_TYPE,OUTCOME,label} from '@/lib/labels'
import {Row,sourceHref,Source,Amount,State,Empty} from './ui'
const grid='lg:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_80px_96px_120px_62px]'
/** Onglet Non facturé : liste filtrée (6 colonnes), le détail est sur la fiche client et la source. */
export default function Unbilled({rows}:{rows:Row[]}){
return rows.length?<div className="overflow-hidden rounded-[10px] border border-line bg-surface" role="table" aria-label="Interventions non facturées">
<div role="row" className={'hidden gap-3 border-b border-line bg-[var(--sunken)] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+grid}>
{['Client','Intervention','Délai','État','Estimé HT',''].map((h,i)=><span role="columnheader" key={i} className={i===4?'text-right':''}>{h}</span>)}</div>
{rows.map(r=>{const late=Number(r.days)>42
return <div role="row" key={r.ref} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-[var(--line-soft)] px-4 py-3 text-sm last:border-b-0 hover:bg-subtle lg:items-center '+grid}>
<span role="cell" className="min-w-0"><span className="block truncate font-medium">{r.client_id?<a className="text-[var(--ink)]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.name||'Client sans nom'}</a>:'Client non relié'}</span><span className="block text-[13px] text-muted">{siteName(r.site)} · {date(r.day)}<span className="lg:hidden"> · {label(VISIT_TYPE,r.category)}</span></span></span>
<span role="cell" className="text-right lg:hidden"><Amount value={r.amount} tax="HT"/></span>
<span role="cell" className="hidden min-w-0 lg:block"><span className="block truncate">{label(VISIT_TYPE,r.category)} · {r.outcome?label(OUTCOME,r.outcome):'Résultat non renseigné'}</span><span className="block truncate text-[13px] text-muted">{r.tech||'Technicien non renseigné'}</span></span>
<span role="cell" className={'tabular-nums text-[13px] font-medium '+(late?'text-loss':'text-[var(--pending)]')}>{n(r.days)} j<span className="font-normal text-muted lg:hidden"> depuis la visite</span></span>
<span role="cell" className="flex items-center justify-end gap-3 lg:block"><State status={r.status}/><span className="lg:hidden"><Source href={sourceHref('facturation',r.ref)}/></span></span>
<span role="cell" className="hidden text-right lg:block"><Amount value={r.amount}/></span>
<span role="cell" className="hidden text-right lg:block"><Source href={sourceHref('facturation',r.ref)}/></span>
</div>})}
</div>:<Empty>Aucune intervention ne correspond à ces filtres.</Empty>}
