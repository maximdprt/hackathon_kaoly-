import {gwp} from '@/lib/config/business'
import {notFound} from 'next/navigation'
import type {ReactNode} from 'react'
import {Snowflake,ReceiptText,History,MessagesSquare,ClipboardList,ShieldCheck,MapPin,Phone,PhoneMissed,Mail,ArrowUpRight,ChevronRight,Lightbulb,Building2} from 'lucide-react'
import {sql} from '@/lib/db'
import {read} from '@/lib/queries'
import {actions} from '@/lib/queries/actions'
import {clientScore,SCORE_SQL} from '@/lib/queries/customers'
import {date,euro,n,siteName} from '@/lib/format'
import {label,RENEWAL_TYPE,CALL_REASON,VISIT_TYPE,OUTCOME,INTERVENTION_STATUS,CONTRACT_STATUS,INVOICE_CATEGORY,EMAIL_DIRECTION} from '@/lib/labels'
import Decision from '@/components/Decision'
import {Tabs} from '@/components/machines/ui'
type Row=Record<string,any>
const REF=new Date(Date.UTC(2026,11,1))
const short=(v:unknown)=>v?new Date(String(v instanceof Date?v.toISOString():v)).toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'}):'Not recorded'
function age(v:unknown){if(!v)return '—';const d=new Date(String(v instanceof Date?v.toISOString():v)),m=(REF.getUTCFullYear()-d.getUTCFullYear())*12+REF.getUTCMonth()-d.getUTCMonth();return m<12?Math.max(m,0)+(m===1?' month':' months'):Math.floor(m/12)+(m<24?' year':' years')}
function Source({table,id,children='Source'}:{table:string,id:string,children?:ReactNode}){return <a className="inline-flex items-center gap-0.5 whitespace-nowrap text-[13px] font-medium" href={'/source/'+table+'/'+encodeURIComponent(id)}>{children}<ArrowUpRight size={14}/></a>}
function More({count,label,children}:{count:number,label:string,children:ReactNode}){return count>0?<details className="group mt-2"><summary className="inline-flex list-none items-center gap-1 text-[13px] font-medium [&::-webkit-details-marker]:hidden"><ChevronRight size={14} className="transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none"/>{label}</summary><div className="mt-1">{children}</div></details>:null}
const Tag=({tone,children}:{tone:'loss'|'accent'|'pending',children:ReactNode})=><span className={'inline-flex items-center rounded-md px-2 py-0.5 text-[13px] font-medium ring-1 ring-inset '+(tone==='loss'?'bg-[var(--loss-soft)] text-[var(--loss)] ring-[var(--loss-line)]':tone==='pending'?'bg-[var(--pending-soft)] text-[var(--pending)] ring-[var(--pending-line)]':'bg-[var(--sunken)] text-[var(--slate)] ring-[var(--accent-line)]')}>{children}</span>
export default async function Client({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<Record<string,string>>}){
const {id}=await params,sp=await searchParams
const [[c],machines,contracts,invoices,visits,emails,calls,queue,score]=await Promise.all([read('client',id),read('machines',id),read('contracts',id),read('invoices',id),read('visits',id),read('emails',id),read('phone',id),actions({client:id,status:'en_attente',priority:true,limit:4}),clientScore(id)])
if(!c)notFound()
const siblings=c.siret_shared_cross_site?await sql`select name,site,client_id from brevane.clients where siret=${c.siret} and client_id<>${id}`:[]
const open=invoices.filter(f=>f.is_open),late=open.filter(f=>Number(f.days_overdue)>0).sort((x,y)=>Number(y.days_overdue)-Number(x.days_overdue))
const overdue=late.reduce((s,f)=>s+Number(f.amount_ttc),0),worst=late[0]
const pendingOpen=open.filter(f=>!(Number(f.days_overdue)>0))
const events=[...emails.map(e=>({time:e.sent_at,kind:'mail',channel:'Email · '+label(EMAIL_DIRECTION,e.direction).toLowerCase(),title:e.subject||'No subject'})),...calls.map(e=>({time:e.started_at,kind:e.answered?'call':'missed',channel:e.answered?'Call':'Missed call',title:e.reason?label(CALL_REASON,e.reason):'Reason not recorded'}))].sort((a,b)=>+new Date(b.time)-+new Date(a.time)).slice(0,6)
const fleet=(machines as Row[]).map(m=>{const t=Number(m.charge_kg)*(gwp[m.refrigerant]||0)/1000,last=m.last_leak_check_on?new Date(m.last_leak_check_on):null
const lateCheck=t>=5&&(!last||last<new Date(t>=50?'2026-06-01':'2025-12-01'))
const next=last&&t>=5?new Date(Date.UTC(last.getUTCFullYear(),last.getUTCMonth()+(t>=50?6:12),last.getUTCDate())):null
return {...m,t,lateCheck,next} as Row})
const fgas=fleet.filter(m=>m.t>=5).sort((a,b)=>Number(b.lateCheck)-Number(a.lateCheck)||b.t-a.t)
const illustration=machines.some(m=>/chambre|cellule|condensation/i.test(m.equipment_type))?'chambre-froide':'vitrine'
const active=contracts.filter(k=>k.status==='actif')
const sc:Row=score||{},pts={b:Math.min(sc.breakdowns_no_contract_12m||0,5)*5,f:Math.min(sc.fgas_due_machines||0,4)*5,k:sc.contract_at_risk?20:0,o:sc.overdue_invoices>0?15:0,r:Number(sc.revenue_12m_ht)>=5000?20:Number(sc.revenue_12m_ht)>=1000?10:0}
const criteria:[string,string,number,number][]=[['Breakdowns without contract, 12 months',n(sc.breakdowns_no_contract_12m),pts.b,25],['F-gas machines overdue',n(sc.fgas_due_machines),pts.f,20],['Contract at risk',sc.contract_at_risk?'Yes':'No',pts.k,20],['Overdue unpaid invoices',sc.overdue_invoices>0?euro(sc.overdue_ttc):'None',pts.o,15],['Revenue, 12 months',euro(sc.revenue_12m_ht)+' excl. VAT',pts.r,20]]
const convert=(sc.breakdowns_no_contract_12m||0)>=3&&!active.length
const next=queue[0]
const fallback=overdue?'Review the overdue invoices before contacting the client.':!active.length&&machines.length?'Check maintenance needs for the uncontracted fleet.':'No pending decision for this client.'
const MACHINES=6,VISITS=6,INVOICES=5
const machineRow=(m:Row)=><tr key={m.equipment_id} className="border-t border-[var(--line-soft)]"><td className="py-2 pr-2"><a href={'/source/equipment/'+encodeURIComponent(m.equipment_id)} className="font-medium text-[var(--ink)]! hover:text-[var(--slate)]!">{m.equipment_type}</a></td><td className="py-2 pr-2 text-[var(--ink-3)]">{m.brand}</td><td className="whitespace-nowrap py-2 pr-2 tabular-nums text-[var(--ink-3)]">{age(m.commissioned_on)}</td><td className="py-2 pr-2 text-[var(--ink-3)]">{m.refrigerant||'—'}</td><td className="whitespace-nowrap py-2 text-right tabular-nums">{Number(m.charge_kg)>0?n(m.charge_kg,2)+' kg':'—'}</td></tr>
const visitRow=(v:Row)=><li key={v.intervention_id} className="relative pb-4 pl-6 last:pb-0"><span aria-hidden className={'absolute left-0 top-1.5 size-[11px] rounded-full border-2 bg-surface '+(v.status==='annulee'?'border-[var(--accent-line)]':v.outcome&&v.outcome!=='resolu'?'border-[var(--pending)]':'border-[var(--slate)]')}/>
<p className="flex flex-wrap items-baseline justify-between gap-x-3"><span className="text-[13px] tabular-nums text-muted">{short(v.visit_date)}</span><a href={'/source/interventions/'+encodeURIComponent(v.intervention_id)} className="text-[13px]">Work order {v.intervention_id}</a></p>
<p className="text-sm font-medium">{label(VISIT_TYPE,v.visit_type)}<span className="font-normal text-muted"> · {v.outcome?label(OUTCOME,v.outcome):label(INTERVENTION_STATUS,v.status)}</span></p>
<p className="text-[13px] text-muted">{v.technician_name||'Technical team'}{v.reported_symptom?' · '+v.reported_symptom:''}</p></li>
const invoiceRow=(f:Row)=><li key={f.invoice_id} className="flex items-center justify-between gap-3 border-t border-[var(--line-soft)] py-2.5"><div className="min-w-0"><a href={'/source/invoices/'+encodeURIComponent(f.invoice_id)} className="text-sm font-medium">{label(INVOICE_CATEGORY,f.category)} · {f.invoice_id}</a><p className="text-[13px] text-muted">{Number(f.days_overdue)>0?<span className="font-medium text-[var(--loss)]">{n(f.days_overdue)} d overdue</span>:'Due '+date(f.due_date)} · {n(f.reminder_count)} reminder{Number(f.reminder_count)>1?'s':''}</p></div><b className="whitespace-nowrap tabular-nums">{euro(f.amount_ttc)}</b></li>
const fgasRow=(m:Row)=><li key={m.equipment_id} className="flex items-start justify-between gap-3 border-t border-[var(--line-soft)] py-2.5 first:border-0 first:pt-0"><div className="min-w-0"><p className="text-sm font-medium">{m.equipment_type}</p><p className="text-[13px] text-muted">{m.refrigerant} · {n(m.t,1)} t CO₂eq · {m.last_leak_check_on?'checked '+date(m.last_leak_check_on):'no check recorded'}</p></div>{m.lateCheck?<Tag tone="loss">Overdue</Tag>:<span className="whitespace-nowrap text-[13px] text-[var(--gain)]">Up to date{m.next?' · '+short(m.next):''}</span>}</li>
const TABS=[{id:'machines',label:'Machines',count:machines.length},{id:'contrat',label:'Contract',count:contracts.length},{id:'factures',label:'Invoices',count:open.length},{id:'interventions',label:'Jobs',count:visits.length},{id:'echanges',label:'Contacts',count:events.length}]
const tab=TABS.some(t=>t.id===sp.tab)?sp.tab:'machines'
const tabHref=(t:string)=>{const u=new URLSearchParams();if(sp.site)u.set('site',sp.site);if(t!=='machines')u.set('tab',t);const q=u.toString();return '/clients/'+id+(q?'?'+q:'')+'#onglets'}
const v=Number(sc.score)||0
return <>
<header className="flex flex-col gap-3">
<nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[13px]"><a href="/clients">Clients</a><ChevronRight size={14} className="text-muted!"/><span className="text-muted">{siteName(c.site)} record{c.siret_shared_cross_site?' · present in Paris and Lyon':''}</span></nav>
<div className="flex flex-wrap items-start justify-between gap-4">
<div className="min-w-0 flex-1 basis-72">
<h1 className="text-balance text-[30px]! leading-[1.15]! tracking-tight">{c.name}</h1>
<div className="mt-2 flex flex-wrap items-center gap-2"><Tag tone="accent">{siteName(c.site)}</Tag>{overdue>0&&<Tag tone="loss">To chase</Tag>}{(sc.fgas_due_machines||0)>0&&<Tag tone="accent">F-gas obligation</Tag>}{convert&&<Tag tone="pending">To convert</Tag>}{sc.contract_at_risk&&<Tag tone="pending">To renew</Tag>}</div>
<p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--ink-3)]"><span className="inline-flex items-center gap-1.5"><MapPin size={15} className="text-muted!"/>{c.address?c.address+', ':''}{c.postal_code} {c.city}</span>{c.segment&&<span className="inline-flex items-center gap-1.5"><Building2 size={15} className="text-muted!"/>{c.segment}{c.chain?' · '+c.chain:''}</span>}{c.contact_name&&<span>{c.contact_name}</span>}{c.phone&&<a href={'tel:'+String(c.phone).replace(/\s/g,'')} className="inline-flex items-center gap-1.5"><Phone size={14}/>{c.phone}</a>}{c.email&&<a href={'mailto:'+c.email} className="inline-flex items-center gap-1.5"><Mail size={14}/>{c.email}</a>}<Source table="clients" id={id}>Source record</Source></p>
{siblings.length>0&&<More count={siblings.length} label={'See the twin record ('+siblings.map(s=>siteName(s.site)).join(', ')+')'}>{siblings.map(s=><a key={s.client_id} className="block text-sm" href={'/clients/'+s.client_id}>{s.name} · {siteName(s.site)}</a>)}</More>}
</div>
<details aria-label="Client score" className="group relative shrink-0 rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(16_24_40/.04)]">
<summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
<span className="text-[30px] font-semibold leading-none tabular-nums tracking-tight">{n(v)}</span>
<span className="flex flex-col gap-1"><span className="text-[13px] font-medium text-muted">Client score <span className="font-normal">/ 100</span></span><span className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--sunken)]"><span className="block h-full rounded-full bg-[var(--slate)]" style={{width:Math.min(100,v)+'%'}}/></span></span>
<ChevronRight size={16} className="text-muted! transition-transform duration-150 group-open:rotate-90 motion-reduce:transition-none"/></summary>
<div className="absolute right-0 z-20 mt-2 w-[min(380px,86vw)] rounded-xl border border-line bg-surface p-4 shadow-lg">
<p className="text-xs text-muted">The higher it is, the more the client warrants action</p>
<ul className="mt-2 space-y-1">{criteria.map(([l,v,p,max])=><li key={l} className="flex items-center gap-2 text-[13px]"><span className="min-w-0 flex-1 truncate text-[var(--ink-3)]" title={l}>{l}</span><span className="shrink-0 tabular-nums text-muted">{v}</span><span className={'w-12 shrink-0 text-right font-semibold tabular-nums '+(p?'text-[var(--slate)]':'text-[var(--faint)]')}>+{p}<span className="font-normal text-[var(--faint)]">/{max}</span></span></li>)}</ul>
<details className="source mt-2 text-[13px]"><summary>Source ↗</summary><pre className="soft mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded-md p-3 text-[11px] leading-snug">{SCORE_SQL}</pre></details>
</div></details>
</div>
</header>
<section aria-label="Next action" className="rounded-xl border border-[var(--accent-line)] bg-[var(--sunken)] p-2 pt-3">
<h2 className="flex items-center gap-2 px-3 pb-2 text-base!"><Lightbulb size={18} strokeWidth={1.75}/>Next action{queue.length>1&&<span className="ml-auto text-[13px] font-normal text-muted">{n(queue.length-1)} more pending · <a href={'/agents?status=en_attente'}>Log</a></span>}</h2>
{next?<Decision a={next} featured/>:<div className="rounded-xl border border-line bg-surface p-4 text-sm text-[var(--ink-3)]">{fallback}</div>}
</section>
<section id="onglets" className="scroll-mt-20 rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(16_24_40/.04)]">
<div className="px-3 pt-1"><Tabs tabs={TABS} current={tab} href={tabHref}/></div>
<div className="p-5">
{tab==='machines'&&<div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
<div><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base!"><Snowflake size={18} strokeWidth={1.75}/>Machine fleet <span className="font-normal text-muted tabular-nums">· {n(c.machines)}</span></h2>{machines.length>0&&<img src={'/illustrations/'+illustration+'.webp'} alt="" width={800} height={640} loading="lazy" className="-my-2 h-12 w-auto"/>}</div>
{machines.length?<><div className="-mx-1 overflow-x-auto px-1"><table className="w-full min-w-[480px] text-sm"><thead><tr className="text-left text-xs text-muted"><th className="pb-2 pr-2 font-medium">Machine</th><th className="pb-2 pr-2 font-medium">Brand</th><th className="pb-2 pr-2 font-medium">Age</th><th className="pb-2 pr-2 font-medium">Gas</th><th className="pb-2 text-right font-medium">Charge</th></tr></thead><tbody>{machines.slice(0,MACHINES).map(machineRow)}</tbody></table></div>
<More count={machines.length-MACHINES} label={'See all '+n(machines.length)+' machines'}><table className="w-full text-sm"><tbody>{machines.slice(MACHINES).map(machineRow)}</tbody></table></More></>:<p className="text-sm text-muted">No machines recorded.</p>}</div>
<div><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base!"><ShieldCheck size={18} strokeWidth={1.75}/>F-gas check</h2>{fgas.length>0&&<span className="text-[13px] text-muted">{n(fgas.filter(m=>m.lateCheck).length)} overdue</span>}</div>
{fgas.length?<><ul>{fgas.slice(0,4).map(fgasRow)}</ul><More count={fgas.length-4} label={'See all '+n(fgas.length)+' machines in scope'}><ul>{fgas.slice(4).map(fgasRow)}</ul></More></>:<p className="text-sm text-muted">No machines in scope (under 5 t CO₂eq).</p>}</div>
</div>}
{tab==='contrat'&&<div className="max-w-2xl"><h2 className="mb-3 text-base!"><ClipboardList size={18} strokeWidth={1.75}/>Maintenance contract</h2>
{contracts.length?<ul className="space-y-3">{contracts.map(k=><li key={k.contract_id} className="rounded-lg border border-[var(--line-soft)] p-3"><div className="flex items-start justify-between gap-3"><p className="font-semibold">{k.tier} <span className={'ml-1 rounded-md px-1.5 py-px text-xs font-medium '+(k.status==='actif'?'bg-[var(--gain-soft)] text-[var(--gain)]':'bg-[var(--sunken)] text-muted')}>{label(CONTRACT_STATUS,k.status)}</span></p><b className="whitespace-nowrap tabular-nums">{euro(k.annual_price_ht)}<span className="text-[13px] font-normal text-muted"> excl. VAT/yr</span></b></div>
<p className="mt-1 text-[13px] text-muted">{label(RENEWAL_TYPE,k.renewal_type)} · from {date(k.start_date)} to {date(k.end_date||k.next_anniversary)}</p><div className="mt-1"><Source table="contracts" id={k.contract_id}>Contract {k.contract_id}</Source></div></li>)}</ul>:<p className="text-sm text-[var(--ink-3)]">No contract. {machines.length>0&&<span className="text-muted">{n(machines.length)} machine{machines.length>1?'s':''} serviced per job.</span>}</p>}</div>}
{tab==='factures'&&<div className="max-w-3xl"><div className="mb-3 flex items-start justify-between gap-3"><h2 className="text-base!"><ReceiptText size={18} strokeWidth={1.75}/>Invoices and unpaid amounts</h2>{worst&&<Source table="v_receivables" id={worst.invoice_id}/>}</div>
<p className={'text-[30px] font-semibold leading-none tracking-tight tabular-nums '+(overdue>0?'text-[var(--loss)]':'text-[var(--ink)]')}>{euro(overdue)}<span className="ml-1.5 text-base font-medium text-muted">incl. VAT overdue</span></p>
<p className="mt-2 text-sm">{overdue>0?<><span className="font-semibold text-[var(--loss)]">{n(worst.days_overdue)} days overdue</span><span className="text-muted"> at most · {n(late.length)} overdue invoice{late.length>1?'s':''} · {n(worst.reminder_count)} reminder{Number(worst.reminder_count)>1?'s':''}</span></>:<span className="text-muted">No overdue unpaid invoices · {n(open.length)} open invoice{open.length>1?'s':''}</span>}</p>
<p className="mt-1 text-[13px] text-muted">Revenue, 12 months: {euro(c.revenue_12m_ht)} excl. VAT</p>
{open.length>0&&<><ul className="mt-3">{[...late,...pendingOpen].slice(0,INVOICES).map(invoiceRow)}</ul><More count={open.length-INVOICES} label={'See all '+n(open.length)+' open invoices'}><ul>{[...late,...pendingOpen].slice(INVOICES).map(invoiceRow)}</ul></More></>}</div>}
{tab==='interventions'&&<div className="max-w-3xl"><div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-base!"><History size={18} strokeWidth={1.75}/>Job history</h2>{visits.length>0&&<span className="text-[13px] text-muted">last {n(visits.length)}</span>}</div>
{visits.length?<><ol className="relative before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">{visits.slice(0,VISITS).map(visitRow)}</ol><More count={visits.length-VISITS} label="Full history"><ol className="relative pt-2 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-line">{visits.slice(VISITS).map(visitRow)}</ol></More></>:<p className="text-sm text-muted">No past jobs.</p>}</div>}
{tab==='echanges'&&<div className="max-w-3xl"><h2 className="mb-3 text-base!"><MessagesSquare size={18} strokeWidth={1.75}/>Recent contacts</h2>
{events.length?<ul>{events.map((e,i)=>{const Icon=e.kind==='mail'?Mail:e.kind==='missed'?PhoneMissed:Phone
return <li key={i} className="flex gap-3 border-t border-[var(--line-soft)] py-2.5 first:border-0 first:pt-0"><span className={'mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg '+(e.kind==='missed'?'bg-[var(--loss-soft)]':'bg-[var(--sunken)]')}><Icon size={15} strokeWidth={1.75} className={e.kind==='missed'?'text-[var(--loss)]!':'text-muted!'}/></span><div className="min-w-0"><p className="text-[13px] text-muted">{e.channel} · {date(e.time)}</p><p className="line-clamp-2 text-sm">{e.title}</p></div></li>})}</ul>:<p className="text-sm text-muted">No linked contacts.</p>}</div>}
</div></section>
</>}
