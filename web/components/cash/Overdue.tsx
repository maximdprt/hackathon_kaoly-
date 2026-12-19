import {n,date,siteName,large} from '@/lib/format'
import {INVOICE_CATEGORY,AGING_BUCKET,label} from '@/lib/labels'
import Proof from '@/components/Proof'
import {Row,money,sourceHref,Source,Amount,State,Empty} from './ui'
const grid='lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_104px_96px_128px_62px]'
const tone=(b:string)=>b==='not_due'?'bg-[var(--faint)]':['1-30','31-60','61-90'].includes(b)?'bg-[#f79009]':'bg-loss'
/** Onglet Impayés : factures échues filtrées (6 colonnes). */
export default function Overdue({rows}:{rows:Row[]}){
return rows.length?<div className="overflow-hidden rounded-[10px] border border-line bg-surface" role="table" aria-label="Overdue invoices">
<div role="row" className={'hidden gap-3 border-b border-line bg-[var(--sunken)] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+grid}>
{['Client','Type','Overdue','Status','Amount incl. VAT',''].map((h,i)=><span role="columnheader" key={i} className={i===4?'text-right':''}>{h}</span>)}</div>
{rows.map(r=>{const d=Number(r.days_overdue),rc=Number(r.reminder_count)
return <div role="row" key={r.invoice_id} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-[var(--line-soft)] px-4 py-3 text-sm last:border-b-0 hover:bg-subtle lg:items-center '+grid}>
<span role="cell" className="min-w-0"><span className="block truncate font-medium">{r.client_id?<a className="text-[var(--ink)]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.client_name||'Unnamed client'}</a>:r.client_name||'Unlinked client'}</span><span className="block text-[13px] text-muted">{r.invoice_id} · {siteName(r.site)}<span className="lg:hidden"> · {label(INVOICE_CATEGORY,r.category)}</span></span></span>
<span role="cell" className="text-right lg:hidden"><Amount value={r.amount_ttc} tax="incl. VAT"/></span>
<span role="cell" className="hidden lg:block">{label(INVOICE_CATEGORY,r.category)}<span className="block text-[13px] text-muted">due {date(r.due_date)}</span></span>
<span role="cell" className={'tabular-nums text-[13px] font-semibold '+(d>90?'text-loss':'text-[var(--pending)]')}>{n(d)} d<span className="block font-normal text-muted">{rc?n(rc)+' reminder'+(rc>1?'s':''):'no reminders'}</span></span>
<span role="cell" className="flex items-center justify-end gap-3 lg:block"><State status={r.status}/><span className="lg:hidden"><Source href={sourceHref('relances',r.invoice_id)}/></span></span>
<span role="cell" className="hidden text-right lg:block"><Amount value={r.amount_ttc}/></span>
<span role="cell" className="hidden text-right lg:block"><Source href={sourceHref('relances',r.invoice_id)}/></span>
</div>})}
</div>:<Empty>No overdue invoice matches these filters.</Empty>}

/** Balance âgée (§ 5.3), repliée sous la liste. */
export function Aging({aging}:{aging:Row[]}){
const max=Math.max(1,...aging.map(a=>Number(a.amount_ttc)))
const open=aging.reduce((v,a)=>v+Number(a.amount_ttc),0),late=aging.filter(a=>a.aging_bucket!=='not_due').reduce((v,a)=>v+Number(a.amount_ttc),0)
return <section aria-label="Aged receivables" className="grid gap-4">
<div className="flex flex-wrap items-start justify-between gap-3"><p className="text-sm text-muted">{n(aging.reduce((v,a)=>v+a.invoices,0))} open invoices · {large(open)} incl. VAT, of which <b className="text-loss">{large(late)} overdue</b> ({open?Math.round(100*late/open):0} %)</p><Proof keys={['aging']}/></div>
<ul className="grid gap-2.5">{aging.map(a=>{const v=Number(a.amount_ttc)
return <li key={a.aging_bucket} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[170px_minmax(0,1fr)_190px]">
<span className="text-sm font-medium">{a.aging_bucket==='not_due'?'Not yet due':label(AGING_BUCKET,a.aging_bucket)+' overdue'}</span>
<span className="order-3 col-span-2 h-3 overflow-hidden rounded-full bg-[var(--subtle)] sm:order-none sm:col-span-1"><span className={'block h-full rounded-full '+tone(a.aging_bucket)} style={{width:Math.max(1,100*v/max)+'%'}}/></span>
<span className="text-right text-sm tabular-nums whitespace-nowrap"><b>{money(v)}</b> <span className="text-[13px] text-muted">· {n(a.invoices)} inv.</span></span>
</li>})}</ul>
</section>}
