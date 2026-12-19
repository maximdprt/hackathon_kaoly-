import type {Metadata} from 'next'
import {Props,scope,n,euro,date,siteName} from '@/lib/format'
import {readMachines} from '@/lib/queries/machines'
import Pager,{pageNumber} from '@/components/Pager'
import Sql from '@/components/machines/Sql'
import PageHero,{Empty} from '@/components/PageHero'
import {Kpi,KpiRow,Select,More} from '@/components/machines/ui'
import {fleet,brands as readBrands,FLEET_BRAND_SQL,BRANDS_SQL} from '@/components/machines/fleet'

export const metadata:Metadata={title:'Parc machines et F-gas · Brévane Sentinel'}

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
<PageHero art="machines" eyebrow="Parc machines" title="Parc machines et F-gas" sub={<>Contrôles d’étanchéité obligatoires · {siteName(key)}</>}/>

<KpiRow label="Synthèse F-gas">
<Kpi href={link({retard:'',contrat:''})} active={!filtered} label="Soumises F-gas" kind="mesure" value={n(sum?.subject_ge5t)} sub="machines de 5 t CO2eq ou plus"/>
<Kpi href={link({contrat:'hors',retard:''})} active={contract===false&&late===null} label="Hors contrat" kind="mesure" value={n(sum?.out_of_contract)} sub="soumises, sans contrat actif"/>
<Kpi href={link({contrat:'hors',retard:'1'})} active={contract===false&&late===true} label="En retard, hors contrat" kind="mesure" tone="loss" value={n(sum?.a_rule_6_12_parc_only)} sub="contrôle à proposer" source={<Sql keys={['fgasSummary']}/>}/>
<Kpi href={link({contrat:'hors',retard:'1'})} label="Potentiel annuel" kind="simule" tone="gain" value={<>{euro(pot?.annual_eur)}<small className="ml-1 text-[13px]! font-medium">HT</small></>} sub={<>{n(pot?.clients)} clients à contacter</>} source={<Sql keys={['fgasPotential']}/>}/>
</KpiRow>

<section className="card !p-0" aria-label="Machines soumises">
<form method="get" className="flex flex-wrap items-center gap-2 border-b border-line p-3" aria-label="Filtres">
  {s&&<input type="hidden" name="site" value={s}/>}
  <Select name="gaz" label="Gaz" value={gas??''} options={[['','Tous les gaz'],...gases.map(g=>[g.refrigerant,g.refrigerant+' · '+n(g.machines)] as [string,string])]}/>
  <Select name="retard" label="Contrôle" value={late===null?'':p.retard} options={[['','Tout contrôle'],['1','En retard'],['0','À jour']]}/>
  <Select name="contrat" label="Contrat" value={contract===null?'':p.contrat} options={[['','Tout contrat'],['hors','Hors contrat'],['sous','Sous contrat']]}/>
  <Select name="marque" label="Marque" value={brand??''} options={[['','Toutes marques'],...brandList.map(b=>[b.brand,b.brand+' · '+n(b.machines)] as [string,string])]}/>
  <button type="submit" className="primary">Filtrer</button>
  {filtered&&<a className="btn" href={s?'/machines?site='+s:'/machines'}>Effacer</a>}
  <span className="ml-auto text-[13px] text-muted tabular-nums">{n(total)} machines{filtered?' filtrées':''} · par t CO2eq décroissantes</span>
</form>
<div className="overflow-x-auto">
<table className="w-full min-w-[600px] text-sm border-collapse">
  <thead className="bg-[var(--subtle)] text-left text-xs text-muted">
    <tr>{['Machine','Client','Marque','Gaz · t CO2eq','Prochain contrôle','Contrat'].map((h,i)=>
      <th key={h} scope="col" className={'px-4 py-2.5 font-medium whitespace-nowrap '+(i===3?'text-right':'')}>{h}</th>)}</tr>
  </thead>
  <tbody>{rows.map(r=><tr key={r.equipment_id} className="border-t border-[var(--line-soft)] hover:bg-[var(--subtle)]">
    <td className="px-4 py-2.5"><a href={'/machines/'+encodeURIComponent(r.equipment_id)} className="font-medium">{r.equipment_type||'Machine'}</a><div className="text-xs text-muted">{r.equipment_id} · {siteName(r.site)}{r.age_years==null?'':' · '+n(r.age_years)+' an'+(r.age_years>1?'s':'')}</div></td>
    <td className="px-4 py-2.5 max-w-[220px]">{r.client_id?<a href={'/clients/'+encodeURIComponent(r.client_id)} className="text-[var(--ink)]!">{r.client_name||r.client_id}</a>:'—'}</td>
    <td className="px-4 py-2.5 whitespace-nowrap">{r.brand||'—'}<div className="text-xs text-muted">{r.model||'—'}</div></td>
    <td className="px-4 py-2.5 text-right whitespace-nowrap"><span className="font-medium tabular-nums">{n(r.t_co2eq,2)} t</span><div className="text-xs text-muted">{r.refrigerant} · {n(r.charge_kg,2)} kg</div></td>
    <td className="px-4 py-2.5 whitespace-nowrap">{r.overdue?<span className="badge loss font-medium">En retard{r.next_check_due?' · dû le '+date(r.next_check_due):''}</span>:date(r.next_check_due)}<div className="text-xs text-muted">Tous les {r.check_period_months} mois · {r.last_leak_check_on?'dernier le '+date(r.last_leak_check_on):'jamais contrôlée'}</div></td>
    <td className="px-4 py-2.5 whitespace-nowrap">{r.under_contract?<span className="badge gain">{r.contract_tier||'Sous contrat'}</span>:<span className="text-muted">Hors contrat</span>}</td>
  </tr>)}</tbody>
</table>
</div>
{!rows.length&&<Empty art="machines" title="Aucune machine ne correspond à ces filtres."/>}
{!plus&&<More href={link({plus:'1'})} shown={rows.length} total={total}/>}
<details className="border-t border-line px-4 py-3 text-[13px] text-muted">
  <summary className="cursor-pointer font-medium text-[var(--slate)]">Règle et détail</summary>
  <p className="mt-2 max-w-[75ch]">t CO2eq = charge (kg) × PRG du gaz ÷ 1000 ; à partir de 5 t, contrôle tous les 12 mois, à partir de 50 t, tous les 6 mois. Également {n(sum?.in_contract_overdue)} machines sous contrat en retard et {n(sum?.out_of_contract_never_checked)} machines hors contrat jamais contrôlées. Machines sans gaz ni charge renseignés non comptées : chiffre minimum.</p>
  <div className="mt-2"><Sql raw={[FLEET_BRAND_SQL,BRANDS_SQL]} label="Requête de la liste ↗"/></div>
</details>
</section>
{plus&&total>50&&<Pager p={{...state,plus:'1',page:String(page)}} total={total}/>}
</>}
