import {n,large} from '@/lib/format'
import Proof from '@/components/Proof'
import {Query} from '@/lib/queries'
import {ReceiptText,Hourglass,ShieldCheck} from 'lucide-react'
import {money,href,Row} from './ui'
/** Bandeau des trois chiffres de l'écran Cash (indicateurs calculés, mis en cache 1 h). */
export default function Strip({d,site,base='/cash'}:{d:Row,site:string|null,base?:string}){
const share=Number(d.eligible)?Math.round(100*Number(d.claimed)/Number(d.eligible)):0
const cells:{icon:typeof ReceiptText,title:string,value:string,tax:string,tone:string,lines:string[],keys:Query[],tab:string,cta:string}[]=[
{icon:ReceiptText,title:'Unbilled jobs',value:money(d.unbilled_estimated_eur),tax:'est. excl. VAT',tone:'',
lines:[n(d.unbilled_count)+' completed visits with no invoice',money(d.annual_unbilled)+' excl. VAT over the last 12 months'],keys:['unbilled'],tab:'facturation',cta:'See jobs'},
{icon:Hourglass,title:'Overdue receivables',value:large(d.overdue_ttc),tax:'incl. VAT',tone:'text-loss',
lines:[n(d.overdue_count)+' invoices overdue at 1 December 2026','including '+large(d.over_1y_ttc)+' incl. VAT over a year old'],keys:['overdue'],tab:'relances',cta:'See overdue invoices'},
{icon:ShieldCheck,title:'Warranties still claimable',value:money(d.warranty_eur),tax:'excl. VAT',tone:'',
lines:[n(d.still_open)+' parts within the 60-day window',n(d.missed)+' missed historically ('+money(d.missed_eur)+') · '+share+'% claimed'],keys:['warranty'],tab:'garanties',cta:'See warranties'},
]
return <section aria-label="Key figures" className="grid overflow-hidden rounded-[10px] border border-line bg-surface md:grid-cols-3">
{cells.map((c,i)=><div key={c.tab} className={'flex flex-col gap-2.5 px-5 py-4 '+(i?'border-t border-line md:border-t-0 md:border-l':'')}>
<div className="flex items-center gap-2 text-sm font-medium text-muted"><span className="grid size-7 place-items-center rounded-md bg-[var(--sunken)]"><c.icon size={15} aria-hidden/></span>{c.title}</div>
<div className="flex items-baseline gap-2"><span className={'text-[28px] leading-none font-semibold tracking-[-0.03em] tabular-nums '+c.tone}>{c.value}</span><span className="text-sm font-medium text-muted">{c.tax}</span></div>
<div className="mt-auto flex items-start justify-between gap-3"><a className="text-[13px] text-muted!" href={href(c.tab==='facturation'?null:c.tab,site,{},base)} title={c.lines[1]}>{c.lines[0]}</a><Proof keys={c.keys}/></div>
</div>)}
</section>}
