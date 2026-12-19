import type {Metadata} from 'next'
import {Props,scope,n,euro,date,siteName} from '@/lib/format'
import {readMachines} from '@/lib/queries/machines'
import Pager,{pageNumber} from '@/components/Pager'
import Sql from '@/components/machines/Sql'
import PageHero,{Empty} from '@/components/PageHero'
import {Kpi,KpiRow,Select,More} from '@/components/machines/ui'
import {fleet,brands as readBrands,FLEET_BRAND_SQL,BRANDS_SQL} from '@/components/machines/fleet'

export const metadata:Metadata={title:'Machine fleet and F-gas · Brévane Sentinel'}

const flag=(v:string|undefined,yes:string,no:string)=>v===yes?true:v===no?false:null

export default async function Machines({searchParams}:Props){
const p=await searchParams,s=scope(p)
const plus=p.plus==='1'||pageNumber(p)>1,page=plus?pageNumber(p):1,limit=plus?50:10
const late=flag(p.retard,'1','0'),contract=flag(p.contrat,'sous','hors')
const [summary,potential,gases,brandList]=await Promise.all([readMachines('fgasSummary'),readMachines('fgasPotential'),readMachines('gases',s),readBrands(s)])
const gas=gases.some(g=>g.refrigerant===p.gaz)?p.gaz:null,brand=brandList.some(b=>b.brand===p.marque)?p.marque:null
const rows=await fleet(s,late,limit,(page-1)*50,gas,contract,brand)
const key=s||'groupe',sum=summary.find(r=>r.scope===key),pot=potential.find(r=>r.scope===key)
const total=rows[0]?.total_count??0
const state:Record<string,string>={};for(const [k,v] of Object.entries({site:s,gaz:gas,retard:late===null?'':p.retard,contrat:contract===null?'':p.contrat,marque:brand}))if(v)state[k]=v
const link=(over:Record<string,string>)=>{const u=new URLSearchParams({...state,...over});for(const [k,v] of [...u])if(!v)u.delete(k);const q=u.toString();return '/machines'+(q?'?'+q:'')}
const filtered=!!(gas||brand||late!==null||contract!==null)

return <>
<PageHero art="machines" eyebrow="Machine fleet" title="Machine fleet and F-gas" sub={<>Mandatory leak checks · {siteName(key)}</>}/>

<KpiRow label="F-gas summary">
<Kpi href={link({retard:'',contrat:''})} active={!filtered} label="F-gas in scope" kind="mesure" value={n(sum?.subject_ge5t)} sub="machines of 5 t CO2eq or more"/>
<Kpi href={link({contrat:'hors',retard:''})} active={contract===false&&late===null} label="No contract" kind="mesure" value={n(sum?.out_of_contract)} sub="in scope, no active contract"/>
<Kpi href={link({contrat:'hors',retard:'1'})} active={contract===false&&late===true} label="Overdue, no contract" kind="mesure" tone="loss" value={n(sum?.a_rule_6_12_parc_only)} sub="check to offer" source={<Sql keys={['fgasSummary']}/>}/>
<Kpi href={link({contrat:'hors',retard:'1'})} label="Annual potential" kind="simule" tone="gain" value={<>{euro(pot?.annual_eur)}<small className="ml-1 text-[13px]! font-medium">excl. VAT</small></>} sub={<>{n(pot?.clients)} clients to contact</>} source={<Sql keys={['fgasPotential']}/>}/>
</KpiRow>

<section className="card !p-0" aria-label="Machines in scope">
<form method="get" className="flex flex-wrap items-center gap-2 border-b border-line p-3" aria-label="Filters">
  {s&&<input type="hidden" name="site" value={s}/>}
  <Select name="gaz" label="Gas" value={gas??''} options={[['','All gases'],...gases.map(g=>[g.refrigerant,g.refrigerant+' · '+n(g.machines)] as [string,string])]}/>
  <Select name="retard" label="Check" value={late===null?'':p.retard} options={[['','Any check'],['1','Overdue'],['0','Up to date']]}/>
  <Select name="contrat" label="Contract" value={contract===null?'':p.contrat} options={[['','Any contract'],['hors','No contract'],['sous','Under contract']]}/>
  <Select name="marque" label="Brand" value={brand??''} options={[['','All brands'],...brandList.map(b=>[b.brand,b.brand+' · '+n(b.machines)] as [string,string])]}/>
  <button type="submit" className="primary">Filter</button>
  {filtered&&<a className="btn" href={s?'/machines?site='+s:'/machines'}>Clear</a>}
  <span className="ml-auto text-[13px] text-muted tabular-nums">{n(total)} machines{filtered?' filtered':''} · by t CO2eq, descending</span>
</form>
<div className="overflow-x-auto">
<table className="w-full min-w-[600px] text-sm border-collapse">
  <thead className="bg-[var(--subtle)] text-left text-xs text-muted">
    <tr>{['Machine','Client','Brand','Gas · t CO2eq','Next check','Contract'].map((h,i)=>
      <th key={h} scope="col" className={'px-4 py-2.5 font-medium whitespace-nowrap '+(i===3?'text-right':'')}>{h}</th>)}</tr>
  </thead>
  <tbody>{rows.map(r=><tr key={r.equipment_id} className="border-t border-[var(--line-soft)] hover:bg-[var(--subtle)]">
    <td className="px-4 py-2.5"><a href={'/machines/'+encodeURIComponent(r.equipment_id)} className="font-medium">{r.equipment_type||'Machine'}</a><div className="text-xs text-muted">{r.equipment_id} · {siteName(r.site)}{r.age_years==null?'':' · '+n(r.age_years)+' yr'+(r.age_years>1?'s':'')}</div></td>
    <td className="px-4 py-2.5 max-w-[220px]">{r.client_id?<a href={'/clients/'+encodeURIComponent(r.client_id)} className="text-[var(--ink)]!">{r.client_name||r.client_id}</a>:'—'}</td>
    <td className="px-4 py-2.5 whitespace-nowrap">{r.brand||'—'}<div className="text-xs text-muted">{r.model||'—'}</div></td>
    <td className="px-4 py-2.5 text-right whitespace-nowrap"><span className="font-medium tabular-nums">{n(r.t_co2eq,2)} t</span><div className="text-xs text-muted">{r.refrigerant} · {n(r.charge_kg,2)} kg</div></td>
    <td className="px-4 py-2.5 whitespace-nowrap">{r.overdue?<span className="badge loss font-medium">Overdue{r.next_check_due?' · due '+date(r.next_check_due):''}</span>:date(r.next_check_due)}<div className="text-xs text-muted">Every {r.check_period_months} months · {r.last_leak_check_on?'last '+date(r.last_leak_check_on):'never checked'}</div></td>
    <td className="px-4 py-2.5 whitespace-nowrap">{r.under_contract?<span className="badge gain">{r.contract_tier||'Under contract'}</span>:<span className="text-muted">No contract</span>}</td>
  </tr>)}</tbody>
</table>
</div>
{!rows.length&&<Empty art="machines" title="No machines match these filters."/>}
{!plus&&<More href={link({plus:'1'})} shown={rows.length} total={total}/>}
<details className="border-t border-line px-4 py-3 text-[13px] text-muted">
  <summary className="cursor-pointer font-medium text-[var(--slate)]">Rule and details</summary>
  <p className="mt-2 max-w-[75ch]">t CO2eq = charge (kg) × gas GWP ÷ 1000; from 5 t, check every 12 months, from 50 t, every 6 months. Also {n(sum?.in_contract_overdue)} machines under contract overdue and {n(sum?.out_of_contract_never_checked)} machines without a contract never checked. Machines with no gas or charge recorded are not counted: minimum figure.</p>
  <div className="mt-2"><Sql raw={[FLEET_BRAND_SQL,BRANDS_SQL]} label="List query ↗"/></div>
</details>
</section>
{plus&&total>50&&<Pager p={{...state,plus:'1',page:String(page)}} total={total}/>}
</>}
