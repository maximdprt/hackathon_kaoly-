import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {ArrowLeft,Snowflake,Building2,ClipboardList,Activity,Wrench,History,Lightbulb,Check,Minus} from 'lucide-react'
import {actions} from '@/lib/queries/actions'
import Decision from '@/components/Decision'
import {Tabs} from '@/components/machines/ui'
import {n,euro,date,siteName} from '@/lib/format'
import {label,RENEWAL_TYPE,CONTRACT_STATUS} from '@/lib/labels'
import {readMachines} from '@/lib/queries/machines'
import Timeline from '@/components/machines/Timeline'
import Sql from '@/components/machines/Sql'

type Page={params:Promise<{id:string}>,searchParams?:Promise<Record<string,string>>}
export async function generateMetadata({params}:Page):Promise<Metadata>{const {id}=await params;return {title:'Machine '+decodeURIComponent(id)+' · Brévane Sentinel'}}

// Risk rule shown as-is on screen.
const RISK_AGE=10,RISK_BREAKDOWNS=2

function illustration(type:string|null){
const t=(type||'').toLowerCase(),file=t.includes('chambre froide')?'chambre-froide.png':t.includes('vitrine')?'vitrine.png':null
return file&&existsSync(path.join(process.cwd(),'public','illustrations',file))?'/illustrations/'+file:null}

const src=(table:string,id:string)=><a className="source" href={'/source/'+table+'/'+encodeURIComponent(id)}>Source ↗</a>
function Field({k,children}:{k:string,children:React.ReactNode}){return <div className="grid grid-cols-[150px_1fr] gap-3 border-t border-line py-2 first:border-t-0"><dt className="text-sm text-muted">{k}</dt><dd>{children}</dd></div>}
const cap=(s:string|null)=>s?s[0].toUpperCase()+s.slice(1):'—'

export default async function Machine({params,searchParams}:Page){
const {id:raw}=await params,id=decodeURIComponent(raw),sp=(await searchParams)||{}
const [[m],visits,parts]=await Promise.all([readMachines('machine',id),readMachines('history',id),readMachines('parts',id)])
if(!m)notFound()
const img=illustration(m.equipment_type)
const subject=m.check_period_months!=null,old=m.age_years!=null&&m.age_years>RISK_AGE,repeated=m.breakdowns_12m>=RISK_BREAKDOWNS
const risk=old&&repeated?{t:'High',c:'loss'}:old||repeated?{t:'Watch',c:'pending'}:{t:'Low',c:'gain'}

const queue=m.client_id?await actions({client:m.client_id,status:'en_attente',priority:true,limit:10}):[]
const mine=(a:Record<string,any>)=>String(a.source_id||'').includes(m.equipment_id)||String(a.detail||'').includes(m.equipment_id)
const next=queue.find(mine)||(m.overdue&&queue.find(a=>a.agent==='fgas'))||queue[0]
const fallback=m.overdue?'Schedule the overdue leak check'+(m.under_contract?' (included in the contract).':' and offer a contract.'):risk.c==='loss'?'Offer the client a replacement or a maintenance contract.':'No pending action for this machine.'
const TABS=[{id:'fiche',label:'Details'},{id:'interventions',label:'Jobs',count:visits.length},{id:'pieces',label:'Parts',count:parts.length},{id:'contrat',label:'Contract'},{id:'client',label:'Client'}]
const tab=TABS.some(t=>t.id===sp.tab)?sp.tab:'fiche'
const tabHref=(t:string)=>'/machines/'+encodeURIComponent(m.equipment_id)+(t==='fiche'?'':'?tab='+t)+'#onglets'

return <>
<header className="flex flex-wrap items-start justify-between gap-4">
  <div className="min-w-0 flex-1">
    <a href="/machines" className="flex w-fit items-center gap-1.5 text-[13px]"><ArrowLeft size={15} aria-hidden/>Machine fleet</a>
    <h1 className="mt-2 text-[30px]! leading-tight">{m.equipment_type||'Machine'}</h1>
    <p className="mt-1 text-sm text-muted">{m.equipment_id} · {siteName(m.site)} · {m.brand||'—'} {m.model||''}{m.client_name&&<> · <a href={'/clients/'+encodeURIComponent(m.client_id)}>{m.client_name}</a></>}</p>
    <div className="mt-2 flex flex-wrap gap-2">
      {m.overdue&&<span className="badge loss">F-gas check overdue</span>}
      {m.under_contract?<span className="badge gain">{m.contract_tier} contract</span>:<span className="badge">No contract</span>}
      <span className={'badge '+risk.c}>Breakdown risk: {risk.t.toLowerCase()}</span>
    </div>
  </div>
  {img&&<img src={img} alt="" className="h-auto max-h-[96px] w-auto"/>}
</header>

<section aria-label="Next action" className="rounded-xl border border-[var(--accent-line)] bg-[var(--sunken)] p-2 pt-3">
  <h2 className="flex items-center gap-2 px-3 pb-2 text-base!"><Lightbulb size={18} strokeWidth={1.75}/>Next action</h2>
  {next?<Decision a={next} compact/>:<div className="rounded-xl border border-line bg-surface p-4 text-sm text-[var(--ink-3)]">{fallback}</div>}
</section>

<section id="onglets" className="card scroll-mt-20 !p-0">
<div className="px-3 pt-1"><Tabs tabs={TABS} current={tab} href={tabHref}/></div>
<div className="p-5">
{tab==='fiche'&&<div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
  <div>
    <div className="row mb-3"><h2 className="text-base!"><Snowflake size={18} aria-hidden/>Machine details</h2>{src('equipment',m.equipment_id)}</div>
    <dl>
      <Field k="Brand / model">{m.brand||'—'} · {m.model||'—'}</Field>
      <Field k="Serial number">{m.serial_number||'—'}</Field>
      <Field k="Commissioned">{m.commissioned_on?<>{date(m.commissioned_on)} · {n(m.age_years)} year{m.age_years>1?'s':''} old</>:'Not recorded'}</Field>
      <Field k="Location">{cap(m.location)}</Field>
      <Field k="Sold by Brévane">{m.sold_by_brevane==null?'—':m.sold_by_brevane?'Yes':'No'}</Field>
      <Field k="Gas / charge">{m.refrigerant?<>{m.refrigerant} · {m.charge_kg!=null?n(m.charge_kg,2)+' kg':'charge not recorded'}</>:'Not recorded'}</Field>
      <Field k="t CO2eq">{m.t_co2eq!=null?n(m.t_co2eq,2)+' t':'—'}</Field>
      <Field k="F-gas check">{subject?`Required every ${m.check_period_months} months`:m.t_co2eq!=null?'Not required (under 5 t CO2eq)':'Unknown (gas or charge missing)'}</Field>
      {subject&&<><Field k="Last check">{m.last_leak_check_on?date(m.last_leak_check_on):'Never'}</Field>
      <Field k="Next check">{m.overdue?<span className="badge loss font-medium">Overdue{m.next_check_due?' · due '+date(m.next_check_due):''}</span>:date(m.next_check_due)}</Field></>}
    </dl>
    <details className="mt-3 text-[13px] text-muted"><summary className="cursor-pointer font-medium text-[var(--slate)]">F-gas rule</summary><p className="mt-1">t CO2eq = charge × GWP ÷ 1000; ≥ 5 t: check every 12 months, ≥ 50 t: every 6 months.</p></details>
  </div>
  <div>
    <div className="row mb-3"><h2 className="text-base!"><Activity size={18} aria-hidden/>Breakdown risk</h2><Sql keys={['machine']}/></div>
    <p className={'text-2xl font-semibold '+(risk.c==='loss'?'text-loss':risk.c==='gain'?'text-gain':'text-[var(--pending)]')}>{risk.t}</p>
    <ul className="mt-2 grid gap-1 text-sm">
      <li>{old?<Check aria-label="yes" size={14} strokeWidth={1.75} className="inline align-[-2px]"/>:<Minus aria-label="no" size={14} strokeWidth={1.75} className="inline align-[-2px] text-muted!"/>} Age: {m.age_years!=null?n(m.age_years)+' years':'unknown'} (threshold: over {RISK_AGE} years)</li>
      <li>{repeated?<Check aria-label="yes" size={14} strokeWidth={1.75} className="inline align-[-2px]"/>:<Minus aria-label="no" size={14} strokeWidth={1.75} className="inline align-[-2px] text-muted!"/>} Repairs over 12 months: {n(m.breakdowns_12m)} (threshold: {RISK_BREAKDOWNS} or more)</li>
    </ul>
    <p className="mt-2 text-[13px] text-muted">Age &gt; {RISK_AGE} years and ≥ {RISK_BREAKDOWNS} breakdowns in 12 months = high; one condition only = watch.</p>
  </div>
</div>}

{tab==='interventions'&&<div className="max-w-3xl">
  <div className="row mb-4"><h2 className="text-base!"><History size={18} aria-hidden/>Job history · {n(visits.length)}</h2><Sql keys={['history']}/></div>
  <Timeline visits={visits as never}/>
</div>}

{tab==='pieces'&&<div className="max-w-3xl">
  <div className="row mb-3"><h2 className="text-base!"><Wrench size={18} aria-hidden/>Parts replaced · {n(parts.length)}</h2><Sql keys={['parts']}/></div>
  {parts.length?<table className="w-full text-sm">
    <thead className="text-left text-[13px] text-muted"><tr><th className="py-1.5 font-medium">Part</th><th className="py-1.5 font-medium text-right">Quantity</th><th className="py-1.5 font-medium text-right">Last fitted</th></tr></thead>
    <tbody>{parts.map(r=><tr key={r.part_ref} className="border-t border-line">
      <td className="py-2">{r.label||'Part'}<div className="text-xs text-muted">{r.part_ref}</div></td>
      <td className="py-2 text-right">{n(r.quantity,2)}</td>
      <td className="py-2 text-right whitespace-nowrap">{date(r.last_fitted)}</td></tr>)}</tbody>
  </table>:<p className="text-muted">No fitted parts recorded.</p>}
</div>}

{tab==='contrat'&&<div className="max-w-2xl">
  <div className="row mb-3"><h2 className="text-base!"><ClipboardList size={18} aria-hidden/>Contract</h2>{m.contract_id&&src('contracts',m.contract_id)}</div>
  {m.contract_id?<dl>
    <Field k="Plan">{m.contract_tier||'—'} · {label(CONTRACT_STATUS,m.contract_status)}</Field>
    <Field k="Period">From {date(m.start_date)} to {m.end_date?date(m.end_date):'—'}</Field>
    <Field k="Annual price">{m.annual_price_ht!=null?euro(m.annual_price_ht)+' excl. VAT':'—'}</Field>
    <Field k="Renewal">{label(RENEWAL_TYPE,m.renewal_type)}</Field>
  </dl>:<p className="text-muted">No contract: every job is invoiced.</p>}
</div>}

{tab==='client'&&<div className="max-w-2xl">
  <div className="row mb-3"><h2 className="text-base!"><Building2 size={18} aria-hidden/>Client</h2>{m.client_id&&src('clients',m.client_id)}</div>
  {m.client_id?<><a href={'/clients/'+encodeURIComponent(m.client_id)} className="font-medium">{m.client_name||m.client_id}</a>
    <p className="text-sm text-muted">{[m.address,[m.postal_code,m.city].filter(Boolean).join(' ')].filter(Boolean).join(' · ')||'Address not recorded'}</p>
    {m.phone&&<p className="text-sm">{m.phone}</p>}</>:<p className="text-muted">No linked client.</p>}
</div>}
</div>
</section>
</>}
