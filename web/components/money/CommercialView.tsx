import {ShieldCheck,FilePenLine,RefreshCw} from 'lucide-react'
import {type Params,scope,n,date,siteName} from '@/lib/format'
import {CONTRACT_TIER,label} from '@/lib/labels'
import {campaigns} from '@/lib/queries/commercial'
import Campaign,{Targets,Target,money,type Letter} from '@/components/commercial/Campaign'
import PageHero from '@/components/PageHero'


const plural=(v:number,one:string,many:string)=>v>1?many:one
const perYear=(v:number)=><>{money(v)} <span className="text-[14px] font-medium tracking-normal">HT / an</span></>

// Campagnes commerciales, seules (/commercial) ou dans l'onglet Commercial de la page Argent
export default async function CommercialView({p,embedded=false}:{p:Params,embedded?:boolean}){
const s=scope(p)
const {fgas,conversion,renewal}=await campaigns(s)
const client=(id:string|null)=>id?'/clients/'+id:null

const f=fgas.list[0]
const fgasLetter:Letter|null=f?{to:f.client_name,site:f.site,lines:[
<>Le contrôle d’étanchéité obligatoire de {f.machines_due>1?n(f.machines_due)+' de vos installations frigorifiques':'l’une de vos installations frigorifiques'} est à prévoir (charge jusqu’à {n(f.max_t_co2eq,1)} t CO2eq{f.machines_ge50t>0?<>, dont {n(f.machines_ge50t)} à contrôler tous les 6 mois</>:null}).</>,
<>Nous pouvons nous en charger pour {money(f.annual_eur)} HT par an. Quel créneau vous conviendrait ?</>]}:null

const c=conversion.list[0]
const conversionLetter:Letter|null=c?{to:c.client_name,site:c.site,lines:[
<>Nous sommes intervenus {n(c.breakdowns_12m)} fois en dépannage chez vous ces douze derniers mois, la dernière fois le {date(c.last_breakdown)}.</>,
c.has_active_contract
?<>Nous vous proposons d’étendre votre contrat de maintenance préventive à vos {n(c.machines)} {plural(c.machines,'machine','machines')}. Souhaitez-vous que nous en parlions ?</>
:<>Un contrat de maintenance préventive Essentiel pour vos {n(c.machines)} {plural(c.machines,'machine','machines')} coûte {money(c.potential_eur)} HT par an. Souhaitez-vous que nous en parlions ?</>]}:null

const r=renewal.expiredList[0]??renewal.dueList[0]
const renewalLetter:Letter|null=r?{to:r.client_name,site:r.site,lines:[
r.bucket==='echu'
?<>Votre contrat {label(CONTRACT_TIER,r.tier)} est arrivé à échéance le {date(r.end_date)}. Souhaitez-vous le renouveler à {money(r.annual_price_ht)} HT par an ?</>
:<>Votre contrat {label(CONTRACT_TIER,r.tier)} arrive à échéance le {date(r.next_anniversary)}. Souhaitez-vous le renouveler à {money(r.annual_price_ht)} HT par an ?</>]}:null

const shown=(total:number,len:number)=>len<total?`${n(len)} premiers sur ${n(total)}`:n(total)

return <>
{!embedded&&<PageHero art="commercial" eyebrow="Campagnes" title="Commercial" sub={<>Trois campagnes préparées par les agents, validées avant envoi · {siteName(s??'')}</>}/>}

<div className="three !gap-4 items-start">
<Campaign agent="fgas" site={s} icon={<ShieldCheck size={18} aria-hidden/>} title="Mise en conformité F-gas"
potential={<>≈ {perYear(fgas.annual)}</>} potentialKeys={['fgasTotals']}
count={fgas.clients} countLabel={plural(fgas.clients,'client ciblé','clients ciblés')} countKeys={['fgasTotals','fgasClients']}
why={<p>{n(fgas.machines)} {plural(fgas.machines,'machine hors contrat soumise','machines hors contrat soumises')} au contrôle d’étanchéité et en retard. La loi oblige vos clients à les faire contrôler : on le leur propose.</p>}
letter={fgasLetter}
list={<Targets summary={'Clients ciblés · '+shown(fgas.clients,fgas.list.length)}>{fgas.list.map(x=><Target key={x.client_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {n(x.machines_due)} {plural(x.machines_due,'machine','machines')} · {n(x.max_t_co2eq,1)} t CO2eq</>} value={<>{money(x.annual_eur)} HT</>}/>)}</Targets>}/>

<Campaign agent="radar" site={s} icon={<FilePenLine size={18} aria-hidden/>} title="Conversion en contrat"
potential={perYear(conversion.annual)} potentialKeys={['conversionTotals']}
count={conversion.clients} countLabel={plural(conversion.clients,'client ciblé','clients ciblés')} countKeys={['conversionTotals','conversionClients']}
why={<p>Au moins 3 pannes en un an, sans contrat sur les machines dépannées : on leur propose le contrat Essentiel au prix catalogue.{conversion.withContract>0&&<> {n(conversion.withContract)} {plural(conversion.withContract,'a','ont')} déjà un contrat à étendre.</>}</p>}
letter={conversionLetter}
list={<Targets summary={'Clients ciblés · '+shown(conversion.clients,conversion.list.length)}>{conversion.list.map(x=><Target key={x.client_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {n(x.breakdowns_12m)} pannes en 12 mois{x.has_active_contract?' · contrat à étendre':''}</>} value={<>{money(x.potential_eur)} HT</>}/>)}</Targets>}/>

<Campaign agent="renouvellements" site={s} icon={<RefreshCw size={18} aria-hidden/>} title="Renouvellements"
potential={perYear(renewal.expiredEur+renewal.dueEur)} potentialKeys={['renewalTotals']}
count={renewal.expired+renewal.due} countLabel={plural(renewal.expired+renewal.due,'contrat ciblé','contrats ciblés')} countKeys={['renewalTotals','renewalContracts']}
why={<p>{n(renewal.expired)} {plural(renewal.expired,'contrat échu','contrats échus')} non {plural(renewal.expired,'renouvelé','renouvelés')} depuis moins d’un an à reconquérir ({money(renewal.expiredEur)} HT), et {n(renewal.due)} {plural(renewal.due,'échéance','échéances')} dans les 60 jours ({money(renewal.dueEur)} HT).</p>}
letter={renewalLetter}
list={<Targets summary={'Contrats ciblés · '+(renewal.expiredList.length+renewal.dueList.length<renewal.expired+renewal.due?n(renewal.expiredList.length+renewal.dueList.length)+' affichés sur '+n(renewal.expired+renewal.due):n(renewal.expired+renewal.due))}>
<li className="bg-[var(--bg)] px-4 py-1.5 text-[13px] font-medium text-[var(--muted)]">À reconquérir · {shown(renewal.expired,renewal.expiredList.length)}</li>
{renewal.expiredList.map(x=><Target key={x.contract_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {label(CONTRACT_TIER,x.tier)} · échu le {date(x.end_date)}</>} value={<>{money(x.annual_price_ht)} HT</>}/>)}
<li className="bg-[var(--bg)] px-4 py-1.5 text-[13px] font-medium text-[var(--muted)]">À renouveler sous 60 jours · {shown(renewal.due,renewal.dueList.length)}</li>
{renewal.dueList.map(x=><Target key={x.contract_id} href={client(x.client_id)} name={x.client_name}
meta={<>{siteName(x.site)} · {label(CONTRACT_TIER,x.tier)} · échéance le {date(x.next_anniversary)}</>} value={<>{money(x.annual_price_ht)} HT</>}/>)}</Targets>}/>
</div></>}
