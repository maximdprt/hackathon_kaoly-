import {Props,scope,n,siteName} from '@/lib/format'
import {indicators} from '@/lib/queries/dashboard'
import {pipeline,unbilled,overdue,warranties} from '@/lib/queries/cash'
import {pageNumber} from '@/components/Pager'
import Run from '@/components/Run'
import Strip from '@/components/cash/Strip'
import Board from '@/components/cash/Board'
import Unbilled from '@/components/cash/Unbilled'
import Overdue from '@/components/cash/Overdue'
import Warranty from '@/components/cash/Warranty'
import {href} from '@/components/cash/ui'
import {KanbanSquare,ReceiptText,Mail,ShieldCheck} from 'lucide-react'
const tabs={flux:{label:'Pipeline',icon:KanbanSquare,count:''},facturation:{label:'Non facturé',icon:ReceiptText,count:'unbilled_count'},relances:{label:'Impayés',icon:Mail,count:'overdue_count'},garanties:{label:'Garanties',icon:ShieldCheck,count:'still_open'}}
type Tab=keyof typeof tabs
export default async function Cash({searchParams}:Props){
const p=await searchParams,s=scope(p),tab:Tab=Object.hasOwn(tabs,p.tab)?p.tab as Tab:'flux',offset=(pageNumber(p)-1)*50
const content=tab==='flux'?pipeline(s).then(r=><Board {...r} site={s}/>)
:tab==='facturation'?unbilled(s,offset).then(rows=><Unbilled rows={rows} p={p}/>)
:tab==='relances'?overdue(s,offset).then(r=><Overdue {...r} p={p}/>)
:null
const [all,body,w]=await Promise.all([indicators(),content,tab==='garanties'?warranties(s):null])
const d=all[s||'groupe']
return <>
<div className="flex flex-wrap items-end justify-between gap-4">
<div><h1>Cash</h1><p className="mt-1 text-sm text-muted">Facturation, impayés et garanties · {siteName(s??'')} · données au 1er décembre 2026</p></div>
<Run site={s} agent={tab==='flux'?undefined:tab}/>
</div>
<Strip d={d} site={s}/>
<div role="navigation" aria-label="Vues de l’écran Cash" className="-mb-2 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]">
{(Object.keys(tabs) as Tab[]).map(k=>{const t=tabs[k],on=k===tab
return <a key={k} href={href(k==='flux'?null:k,s)} aria-current={on?'page':undefined}
className={'-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap hover:no-underline! '+(on?'border-accent text-accent':'border-transparent text-[#5b6573]! hover:text-[#14181f]!')}>
<t.icon size={16} aria-hidden/>{t.label}{t.count&&<span className={'rounded-full px-1.5 text-xs tabular-nums '+(on?'bg-[#eef5fb]':'bg-[#f1f3f5]')}>{n(d[t.count])}</span>}</a>})}
</div>
{w?<Warranty {...w} d={d}/>:body}
</>}
