import {ShieldCheck,FilePenLine,RefreshCw} from 'lucide-react'
import {type Params,scope,n,date,siteName} from '@/lib/format'
import {CONTRACT_TIER,label} from '@/lib/labels'
import {campaigns} from '@/lib/queries/commercial'
import Campaign,{Targets,Target,money,type Letter} from '@/components/commercial/Campaign'
import PageHero from '@/components/PageHero'


const plural=(v:number,one:string,many:string)=>v>1?many:one
const perYear=(v:number)=><>{money(v)} <span className="text-[14px] font-medium tracking-normal">excl. VAT / yr</span></>

// Campagnes commerciales, seules (/commercial) ou dans l'onglet Commercial de la page Argent
export default async function CommercialView({p,embedded=false}:{p:Params,embedded?:boolean}){
const s=scope(p)
const {fgas,conversion,renewal}=await campaigns(s)
const client=(id:string|null)=>id?'/clients/'+id:null

const f=fgas.list[0]
const fgasLetter:Letter|null=f?{to:f.client_name,site:f.site,lines:[
<>The mandatory leak check on {f.machines_due>1?n(f.machines_due)+' of your refrigeration systems':'one of your refrigeration systems'} is due (charge up to {n(f.max_t_co2eq,1)} t CO2eq{f.machines_ge50t>0?<>, including {n(f.machines_ge50t)} to be checked every 6 months</>:null}).</>,
<>We can take care of it for {money(f.annual_eur)} excl. VAT per year. Which slot would suit you?</>]}:null

const c=conversion.list[0]
const conversionLetter:Letter|null=c?{to:c.client_name,site:c.site,lines:[
<>We have been called out for {n(c.breakdowns_12m)} breakdowns at your premises in the last twelve months, most recently on {date(c.last_breakdown)}.</>,
c.has_active_contract
?<>We suggest extending your preventive maintenance contract to your {n(c.machines)} {plural(c.machines,'machine','machines')}. Shall we discuss it?</>
:<>An Essentiel preventive maintenance contract for your {n(c.machines)} {plural(c.machines,'machine','machines')} costs {money(c.potential_eur)} excl. VAT per year. Shall we discuss it?</>]}:null

const r=renewal.expiredList[0]??renewal.dueList[0]
const renewalLetter:Letter|null=r?{to:r.client_name,site:r.site,lines:[
r.bucket==='echu'
?<>Your {label(CONTRACT_TIER,r.tier)} contract expired on {date(r.end_date)}. Would you like to renew it at {money(r.annual_price_ht)} excl. VAT per year?</>
:<>Your {label(CONTRACT_TIER,r.tier)} contract expires on {date(r.next_anniversary)}. Would you like to renew it at {money(r.annual_price_ht)} excl. VAT per year?</>]}:null

const shown=(total:number,len:number)=>len<total?`first ${n(len)} of ${n(total)}`:n(total)

return <>
{!embedded&&<PageHero art="commercial" eyebrow="Campaigns" title="Sales" sub={<>Three campaigns prepared by the agents, approved before sending · {siteName(s??'')}</>}/>}

<div className="three !gap-4 items-start">
<Campaign agent="fgas" site={s} icon={<ShieldCheck size={18} aria-hidden/>} title="F-gas compliance"
potential={<>≈ {perYear(fgas.annual)}</>} potentialKeys={['fgasTotals']}
count={fgas.clients} countLabel={plural(fgas.clients,'targeted client','targeted clients')} countKeys={['fgasTotals','fgasClients']}
why={<p>{n(fgas.machines)} {plural(fgas.machines,'out-of-contract machine','out-of-contract machines')} subject to leak checks and overdue. The law requires your clients to have them checked: we offer to do it.</p>}
letter={fgasLetter}
list={<Targets summary={'Targeted clients · '+shown(fgas.clients,fgas.list.length)}>{fgas.list.map(x=><Target key={x.client_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {n(x.machines_due)} {plural(x.machines_due,'machine','machines')} · {n(x.max_t_co2eq,1)} t CO2eq</>} value={<>{money(x.annual_eur)} excl. VAT</>}/>)}</Targets>}/>

<Campaign agent="radar" site={s} icon={<FilePenLine size={18} aria-hidden/>} title="Contract conversion"
potential={perYear(conversion.annual)} potentialKeys={['conversionTotals']}
count={conversion.clients} countLabel={plural(conversion.clients,'targeted client','targeted clients')} countKeys={['conversionTotals','conversionClients']}
why={<p>At least 3 breakdowns in a year with no contract on the repaired machines: we offer them the Essentiel contract at list price.{conversion.withContract>0&&<> {n(conversion.withContract)} already {plural(conversion.withContract,'has','have')} a contract to extend.</>}</p>}
letter={conversionLetter}
list={<Targets summary={'Targeted clients · '+shown(conversion.clients,conversion.list.length)}>{conversion.list.map(x=><Target key={x.client_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {n(x.breakdowns_12m)} breakdowns in 12 months{x.has_active_contract?' · contract to extend':''}</>} value={<>{money(x.potential_eur)} excl. VAT</>}/>)}</Targets>}/>

<Campaign agent="renouvellements" site={s} icon={<RefreshCw size={18} aria-hidden/>} title="Renewals"
potential={perYear(renewal.expiredEur+renewal.dueEur)} potentialKeys={['renewalTotals']}
count={renewal.expired+renewal.due} countLabel={plural(renewal.expired+renewal.due,'targeted contract','targeted contracts')} countKeys={['renewalTotals','renewalContracts']}
why={<p>{n(renewal.expired)} {plural(renewal.expired,'contract','contracts')} expired less than a year ago and not renewed, to win back ({money(renewal.expiredEur)} excl. VAT), and {n(renewal.due)} {plural(renewal.due,'renewal','renewals')} due within 60 days ({money(renewal.dueEur)} excl. VAT).</p>}
letter={renewalLetter}
list={<Targets summary={'Targeted contracts · '+(renewal.expiredList.length+renewal.dueList.length<renewal.expired+renewal.due?n(renewal.expiredList.length+renewal.dueList.length)+' shown of '+n(renewal.expired+renewal.due):n(renewal.expired+renewal.due))}>
<li className="bg-[var(--bg)] px-4 py-1.5 text-[13px] font-medium text-[var(--muted)]">To win back · {shown(renewal.expired,renewal.expiredList.length)}</li>
{renewal.expiredList.map(x=><Target key={x.contract_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {label(CONTRACT_TIER,x.tier)} · expired {date(x.end_date)}</>} value={<>{money(x.annual_price_ht)} excl. VAT</>}/>)}
<li className="bg-[var(--bg)] px-4 py-1.5 text-[13px] font-medium text-[var(--muted)]">Renewal due within 60 days · {shown(renewal.due,renewal.dueList.length)}</li>
{renewal.dueList.map(x=><Target key={x.contract_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {label(CONTRACT_TIER,x.tier)} · due {date(x.next_anniversary)}</>} value={<>{money(x.annual_price_ht)} excl. VAT</>}/>)}</Targets>}/>
</div></>}
