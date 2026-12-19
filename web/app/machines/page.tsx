import type {Metadata} from 'next'
import {Info,ArrowRight} from 'lucide-react'
import {Props,Params,scope,n,euro,date,siteName} from '@/lib/format'
import {readMachines} from '@/lib/queries/machines'
import Pager,{pageNumber} from '@/components/Pager'
import Sql from '@/components/machines/Sql'
import PageHero,{Empty} from '@/components/PageHero'

export const metadata:Metadata={title:'Parc machines et F-gas · Brévane OS'}

const flag=(v:string|undefined,yes:string,no:string)=>v===yes?true:v===no?false:null

export default async function Machines({searchParams}:Props){
const p=await searchParams,s=scope(p),page=pageNumber(p)
const late=flag(p.retard,'1','0'),contract=flag(p.contrat,'sous','hors')
const [summary,potential,gases]=await Promise.all([readMachines('fgasSummary'),readMachines('fgasPotential'),readMachines('gases',s)])
const gas=gases.some(g=>g.refrigerant===p.gaz)?p.gaz:null
const rows=await readMachines('fleet',s,late,50,(page-1)*50,gas,contract)
const key=s||'groupe',sum=summary.find(r=>r.scope===key),pot=potential.find(r=>r.scope===key)
const total=rows[0]?.total_count??0
const kept:Params={};for(const k of ['site','gaz','retard','contrat'])if(p[k])kept[k]=p[k]
const filtered=!!(gas||late!==null||contract!==null)
const outLate='?'+new URLSearchParams({...(s?{site:s}:{}),contrat:'hors',retard:'1'})

return <>
<PageHero art="machines" eyebrow="Parc machines" title="Parc machines et F-gas" sub={<>{n(sum?.subject_ge5t)} machines soumises au contrôle d’étanchéité · {siteName(key)}</>}/>

<section className="card soft flex flex-col gap-3 border-[#c9dcee]" aria-label="Synthèse F-gas">
  <div className="flex flex-wrap items-start gap-3">
    <Info className="mt-1 shrink-0" size={20} aria-hidden/>
    <div className="flex-1 min-w-[260px]">
      <p className="text-lg leading-snug"><b className="text-2xl">{n(sum?.out_of_contract)}</b> machines hors contrat soumises au contrôle F-gas, dont <b className="text-2xl text-loss">{n(sum?.a_rule_6_12_parc_only)}</b> en retard</p>
      <p className="mt-1">Potentiel : <b>{euro(pot?.annual_eur)} HT par an</b> de contrôles à proposer à {n(pot?.clients)} clients.</p>
    </div>
    <a className="btn" href={outLate}>Voir les machines en retard <ArrowRight size={16} aria-hidden/></a>
  </div>
  <p className="text-sm text-muted">Règle : t CO2eq = charge (kg) × PRG du gaz ÷ 1000 ; à partir de 5 t, contrôle tous les 12 mois, à partir de 50 t, tous les 6 mois. Également {n(sum?.in_contract_overdue)} machines sous contrat en retard et {n(sum?.out_of_contract_never_checked)} machines hors contrat jamais contrôlées. Machines sans gaz ni charge renseignés non comptées : chiffre minimum.</p>
  <Sql keys={['fgasSummary','fgasPotential']}/>
</section>

<form method="get" className="flex flex-wrap items-end gap-3" aria-label="Filtres">
  {s&&<input type="hidden" name="site" value={s}/>}
  <label className="grid gap-1 text-sm text-muted">Gaz
    <select name="gaz" defaultValue={gas??''} className="text-[var(--ink)]">
      <option value="">Tous les gaz</option>
      {gases.map(g=><option key={g.refrigerant} value={g.refrigerant}>{g.refrigerant} · {n(g.machines)}</option>)}
    </select></label>
  <label className="grid gap-1 text-sm text-muted">Contrôle
    <select name="retard" defaultValue={p.retard==='1'||p.retard==='0'?p.retard:''} className="text-[var(--ink)]">
      <option value="">Tous</option><option value="1">En retard</option><option value="0">À jour</option>
    </select></label>
  <label className="grid gap-1 text-sm text-muted">Contrat
    <select name="contrat" defaultValue={p.contrat==='hors'||p.contrat==='sous'?p.contrat:''} className="text-[var(--ink)]">
      <option value="">Tous</option><option value="hors">Hors contrat</option><option value="sous">Sous contrat</option>
    </select></label>
  <button type="submit" className="primary">Filtrer</button>
  {filtered&&<a className="btn" href={s?'?site='+s:'?'}>Effacer les filtres</a>}
</form>

<section className="card !p-0 overflow-hidden" aria-label="Machines soumises">
  <div className="row px-4 py-3 border-b border-line">
    <b>{n(total)} machines{filtered?' (filtrées)':''}</b>
    <div className="flex items-center gap-4"><small>Triées par t CO2eq décroissantes</small><Sql keys={['fleet']}/></div>
  </div>
  <div className="overflow-x-auto">
  <table className="w-full text-sm border-collapse">
    <thead className="bg-[var(--accent-soft)] text-left text-[13px] text-muted">
      <tr>{['Machine','Client','Marque / modèle','Âge','Gaz','Charge (kg)','t CO2eq','Périodicité','Dernier contrôle','Prochain contrôle','Contrat'].map((h,i)=>
        <th key={h} scope="col" className={'px-3 py-2.5 font-medium whitespace-nowrap '+(i>=3&&i<=7&&i!==4?'text-right':'')}>{h}</th>)}</tr>
    </thead>
    <tbody>{rows.map(r=><tr key={r.equipment_id} className="border-t border-line hover:bg-[#fafbfc]">
      <td className="px-3 py-2.5"><a href={'/machines/'+encodeURIComponent(r.equipment_id)} className="font-medium">{r.equipment_type||'Machine'}</a><div className="text-xs text-muted">{r.equipment_id} · {siteName(r.site)}</div></td>
      <td className="px-3 py-2.5 max-w-[220px]">{r.client_id?<a href={'/clients/'+encodeURIComponent(r.client_id)}>{r.client_name||r.client_id}</a>:'—'}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">{r.brand||'—'}<div className="text-xs text-muted">{r.model||'—'}</div></td>
      <td className="px-3 py-2.5 text-right whitespace-nowrap">{r.age_years==null?'—':n(r.age_years)+' an'+(r.age_years>1?'s':'')}</td>
      <td className="px-3 py-2.5">{r.refrigerant}</td>
      <td className="px-3 py-2.5 text-right">{n(r.charge_kg,2)}</td>
      <td className="px-3 py-2.5 text-right font-medium">{n(r.t_co2eq,2)}</td>
      <td className="px-3 py-2.5 text-right whitespace-nowrap">{r.check_period_months} mois</td>
      <td className="px-3 py-2.5 whitespace-nowrap">{r.last_leak_check_on?date(r.last_leak_check_on):<span className="text-muted">Jamais</span>}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">{r.overdue?<span className="badge loss font-medium">En retard{r.next_check_due?' · dû le '+date(r.next_check_due):''}</span>:date(r.next_check_due)}</td>
      <td className="px-3 py-2.5 whitespace-nowrap">{r.under_contract?<span className="badge gain">{r.contract_tier||'Sous contrat'}</span>:<span className="text-muted">Hors contrat</span>}</td>
    </tr>)}</tbody>
  </table>
  </div>
  {!rows.length&&<Empty art="machines" title="Aucune machine ne correspond à ces filtres."/>}
  {total>50&&<div className="px-4 py-3 border-t border-line"><Pager p={{...kept,page:String(page)}} total={total}/></div>}
</section>
</>}
