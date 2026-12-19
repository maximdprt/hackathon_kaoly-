import {n,date,siteName,large,Params} from '@/lib/format'
import {INVOICE_CATEGORY,AGING_BUCKET,label} from '@/lib/labels'
import Pager from '@/components/Pager'
import Proof from '@/components/Proof'
import {Row,money,sourceHref,Source,Amount,State,Empty} from './ui'
const grid='lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_96px_92px_72px_92px_128px_62px]'
const tone=(b:string)=>b==='not_due'?'bg-[#9bbbd6]':['1-30','31-60','61-90'].includes(b)?'bg-[#f79009]':'bg-loss'
/** Onglet Impayés : balance âgée (§ 5.3) puis factures échues triées par retard × montant (§ 5.2). */
export default function Overdue({rows,aging,p}:{rows:Row[],aging:Row[],p:Params}){
const total=Number(rows[0]?.total_count??0),max=Math.max(1,...aging.map(a=>Number(a.amount_ttc)))
const open=aging.reduce((v,a)=>v+Number(a.amount_ttc),0),late=aging.filter(a=>a.aging_bucket!=='not_due').reduce((v,a)=>v+Number(a.amount_ttc),0)
return <div className="grid gap-5">
<section aria-label="Balance âgée" className="grid gap-4 rounded-[10px] border border-line bg-white p-5">
<div className="flex flex-wrap items-start justify-between gap-3"><div><h2>Balance âgée</h2><p className="text-sm text-muted">{n(aging.reduce((v,a)=>v+a.invoices,0))} factures ouvertes · {large(open)} TTC, dont <b className="text-loss">{large(late)} échus</b> ({open?Math.round(100*late/open):0} %)</p></div><Proof keys={['aging']}/></div>
<ul className="grid gap-2.5">{aging.map(a=>{const v=Number(a.amount_ttc)
return <li key={a.aging_bucket} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[170px_minmax(0,1fr)_190px]">
<span className="text-sm font-medium">{a.aging_bucket==='not_due'?'Non échues':label(AGING_BUCKET,a.aging_bucket)+' de retard'}</span>
<span className="order-3 col-span-2 h-3 overflow-hidden rounded-full bg-[#eef1f4] sm:order-none sm:col-span-1"><span className={'block h-full rounded-full '+tone(a.aging_bucket)} style={{width:Math.max(1,100*v/max)+'%'}}/></span>
<span className="text-right text-sm tabular-nums whitespace-nowrap"><b>{money(v)}</b> <span className="text-[13px] text-muted">· {n(a.invoices)} fact.</span></span>
</li>})}</ul>
<p className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted"><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-[#9bbbd6]"/>Pas encore échues</span><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-[#f79009]"/>Retard jusqu’à 90 jours</span><span className="flex items-center gap-1.5"><i className="size-2.5 rounded-full bg-loss"/>Plus de 90 jours</span></p>
</section>
<section className="grid gap-3" aria-label="Factures échues">
<div className="flex flex-wrap items-end justify-between gap-3"><div><h2>{n(total)} factures échues à relancer</h2><p className="text-sm text-muted">Triées par priorité : jours de retard × montant TTC.</p></div><Proof keys={['late']}/></div>
{rows.length?<div className="overflow-hidden rounded-[10px] border border-line bg-white" role="table">
<div role="row" className={'hidden gap-3 border-b border-line bg-[#eef5fb] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+grid}>
{['Client','Nature','Échéance','Retard','Relances','État','Montant TTC',''].map((h,i)=><span role="columnheader" key={i} className={i===6?'text-right':''}>{h}</span>)}</div>
{rows.map(r=>{const d=Number(r.days_overdue)
return <div role="row" key={r.invoice_id} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-[#eef0f3] px-4 py-3 text-sm last:border-b-0 hover:bg-[#fafbfc] lg:items-center '+grid}>
<span role="cell" className="min-w-0"><span className="block truncate font-medium">{r.client_id?<a className="text-[#14181f]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.client_name||'Client sans nom'}</a>:r.client_name||'Client non relié'}</span><span className="block text-[13px] text-muted">{r.invoice_id} · {siteName(r.site)}<span className="lg:hidden"> · {label(INVOICE_CATEGORY,r.category)}</span></span></span>
<span role="cell" className="text-right lg:hidden"><Amount value={r.amount_ttc} tax="TTC"/></span>
<span role="cell" className="hidden lg:block">{label(INVOICE_CATEGORY,r.category)}</span>
<span role="cell" className="hidden tabular-nums lg:block">{date(r.due_date)}</span>
<span role="cell" className={'tabular-nums text-[13px] font-semibold '+(d>90?'text-loss':'text-[#b54708]')}>{n(d)} j<span className="font-normal text-muted lg:hidden"> de retard · {Number(r.reminder_count)?n(r.reminder_count)+' relance'+(Number(r.reminder_count)>1?'s':''):'aucune relance'}</span></span>
<span role="cell" className="hidden tabular-nums text-muted lg:block">{n(r.reminder_count)}</span>
<span role="cell" className="flex items-center justify-end gap-3 lg:block"><State status={r.status}/><span className="lg:hidden"><Source href={sourceHref('relances',r.invoice_id)}/></span></span>
<span role="cell" className="hidden text-right lg:block"><Amount value={r.amount_ttc}/></span>
<span role="cell" className="hidden text-right lg:block"><Source href={sourceHref('relances',r.invoice_id)}/></span>
</div>})}
</div>:<Empty>Aucune facture échue sur ce périmètre.</Empty>}
<Pager p={p} total={total}/>
</section></div>}
