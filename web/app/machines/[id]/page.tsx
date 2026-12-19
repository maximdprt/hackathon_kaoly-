import type {Metadata} from 'next'
import {notFound} from 'next/navigation'
import {existsSync} from 'node:fs'
import path from 'node:path'
import {ArrowLeft,Snowflake,Building2,ClipboardList,Activity,Wrench,History} from 'lucide-react'
import {n,euro,date,siteName} from '@/lib/format'
import {label,RENEWAL_TYPE,CONTRACT_STATUS} from '@/lib/labels'
import {readMachines} from '@/lib/queries/machines'
import Timeline from '@/components/machines/Timeline'
import Sql from '@/components/machines/Sql'

type Page={params:Promise<{id:string}>}
export async function generateMetadata({params}:Page):Promise<Metadata>{const {id}=await params;return {title:'Machine '+decodeURIComponent(id)+' · Brévane OS'}}

// Règle de risque affichée telle quelle à l'écran.
const RISK_AGE=10,RISK_BREAKDOWNS=2

function illustration(type:string|null){
const t=(type||'').toLowerCase(),file=t.includes('chambre froide')?'chambre-froide.png':t.includes('vitrine')?'vitrine.png':null
return file&&existsSync(path.join(process.cwd(),'public','illustrations',file))?'/illustrations/'+file:null}

const src=(table:string,id:string)=><a className="source" href={'/source/'+table+'/'+encodeURIComponent(id)}>Source ↗</a>
function Field({k,children}:{k:string,children:React.ReactNode}){return <div className="grid grid-cols-[150px_1fr] gap-3 border-t border-line py-2 first:border-t-0"><dt className="text-sm text-muted">{k}</dt><dd>{children}</dd></div>}
const cap=(s:string|null)=>s?s[0].toUpperCase()+s.slice(1):'—'

export default async function Machine({params}:Page){
const {id:raw}=await params,id=decodeURIComponent(raw)
const [[m],visits,parts]=await Promise.all([readMachines('machine',id),readMachines('history',id),readMachines('parts',id)])
if(!m)notFound()
const img=illustration(m.equipment_type)
const subject=m.check_period_months!=null,old=m.age_years!=null&&m.age_years>RISK_AGE,repeated=m.breakdowns_12m>=RISK_BREAKDOWNS
const risk=old&&repeated?{t:'Élevé',c:'loss'}:old||repeated?{t:'À surveiller',c:'pending'}:{t:'Faible',c:'gain'}

return <>
<div className="flex flex-col gap-2">
  <a href="/machines" className="flex w-fit items-center gap-1.5 text-sm"><ArrowLeft size={16} aria-hidden/>Parc machines</a>
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div>
      <small>Machine {m.equipment_id} · {siteName(m.site)}</small>
      <h1 className="my-1">{m.equipment_type||'Machine'}</h1>
      <p>{m.brand||'—'} · {m.model||'—'}{m.client_name&&<> · <a href={'/clients/'+encodeURIComponent(m.client_id)}>{m.client_name}</a></>}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {m.overdue&&<span className="badge loss">Contrôle F-gas en retard</span>}
        {m.under_contract?<span className="badge gain">Sous contrat {m.contract_tier}</span>:<span className="badge">Hors contrat</span>}
        <span className={'badge '+risk.c}>Risque de panne : {risk.t.toLowerCase()}</span>
      </div>
    </div>
    {img&&<img src={img} alt="" className="h-auto max-h-[112px] w-auto"/>}
  </div>
</div>

<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
<div className="stack">
  <section className="card">
    <div className="row mb-3"><h2><Snowflake size={18} aria-hidden/>Fiche machine</h2>{src('equipment',m.equipment_id)}</div>
    <dl>
      <Field k="Marque / modèle">{m.brand||'—'} · {m.model||'—'}</Field>
      <Field k="N° de série">{m.serial_number||'—'}</Field>
      <Field k="Mise en service">{m.commissioned_on?<>{date(m.commissioned_on)} · {n(m.age_years)} an{m.age_years>1?'s':''}</>:'Non renseignée'}</Field>
      <Field k="Emplacement">{cap(m.location)}</Field>
      <Field k="Vendue par Brévane">{m.sold_by_brevane==null?'—':m.sold_by_brevane?'Oui':'Non'}</Field>
      <Field k="Gaz / charge">{m.refrigerant?<>{m.refrigerant} · {m.charge_kg!=null?n(m.charge_kg,2)+' kg':'charge non renseignée'}</>:'Non renseigné'}</Field>
      <Field k="t CO2eq">{m.t_co2eq!=null?n(m.t_co2eq,2)+' t':'—'}</Field>
      <Field k="Contrôle F-gas">{subject?`Obligatoire tous les ${m.check_period_months} mois`:m.t_co2eq!=null?'Non soumis (moins de 5 t CO2eq)':'Inconnu (gaz ou charge manquant)'}</Field>
      {subject&&<><Field k="Dernier contrôle">{m.last_leak_check_on?date(m.last_leak_check_on):'Jamais'}</Field>
      <Field k="Prochain contrôle">{m.overdue?<span className="badge loss font-medium">En retard{m.next_check_due?' · dû le '+date(m.next_check_due):''}</span>:date(m.next_check_due)}</Field></>}
    </dl>
    <p className="mt-3 text-[13px] text-muted">t CO2eq = charge × PRG ÷ 1000 ; ≥ 5 t : contrôle tous les 12 mois, ≥ 50 t : tous les 6 mois.</p>
  </section>

  <section className="card">
    <div className="row mb-3"><h2><Activity size={18} aria-hidden/>Risque de panne</h2><Sql keys={['machine']}/></div>
    <p className={'text-2xl font-semibold '+(risk.c==='loss'?'text-loss':risk.c==='gain'?'text-gain':'text-[var(--pending)]')}>{risk.t}</p>
    <ul className="mt-2 grid gap-1 text-sm">
      <li>{old?'✓':'—'} Âge : {m.age_years!=null?n(m.age_years)+' ans':'inconnu'} (seuil : plus de {RISK_AGE} ans)</li>
      <li>{repeated?'✓':'—'} Dépannages sur 12 mois : {n(m.breakdowns_12m)} (seuil : {RISK_BREAKDOWNS} ou plus)</li>
    </ul>
    <p className="mt-2 text-[13px] text-muted">Règle : âge &gt; {RISK_AGE} ans et ≥ {RISK_BREAKDOWNS} pannes en 12 mois = élevé ; une seule condition = à surveiller.</p>
  </section>

  <section className="card">
    <div className="row mb-3"><h2><Building2 size={18} aria-hidden/>Client</h2>{m.client_id&&src('clients',m.client_id)}</div>
    {m.client_id?<><a href={'/clients/'+encodeURIComponent(m.client_id)} className="font-medium">{m.client_name||m.client_id}</a>
      <p className="text-sm text-muted">{[m.address,[m.postal_code,m.city].filter(Boolean).join(' ')].filter(Boolean).join(' · ')||'Adresse non renseignée'}</p>
      {m.phone&&<p className="text-sm">{m.phone}</p>}</>:<p className="text-muted">Client non relié.</p>}
  </section>

  <section className="card">
    <div className="row mb-3"><h2><ClipboardList size={18} aria-hidden/>Contrat</h2>{m.contract_id&&src('contracts',m.contract_id)}</div>
    {m.contract_id?<dl>
      <Field k="Formule">{m.contract_tier||'—'} · {label(CONTRACT_STATUS,m.contract_status)}</Field>
      <Field k="Période">Du {date(m.start_date)} au {m.end_date?date(m.end_date):'—'}</Field>
      <Field k="Prix annuel">{m.annual_price_ht!=null?euro(m.annual_price_ht)+' HT':'—'}</Field>
      <Field k="Renouvellement">{label(RENEWAL_TYPE,m.renewal_type)}</Field>
    </dl>:<p className="text-muted">Hors contrat : chaque intervention est facturée.</p>}
  </section>
</div>

<div className="stack">
  <section className="card">
    <div className="row mb-4"><h2><History size={18} aria-hidden/>Historique des interventions · {n(visits.length)}</h2><Sql keys={['history']}/></div>
    <Timeline visits={visits as never}/>
  </section>

  <section className="card">
    <div className="row mb-3"><h2><Wrench size={18} aria-hidden/>Pièces changées · {n(parts.length)}</h2><Sql keys={['parts']}/></div>
    {parts.length?<table className="w-full text-sm">
      <thead className="text-left text-[13px] text-muted"><tr><th className="py-1.5 font-medium">Pièce</th><th className="py-1.5 font-medium text-right">Quantité</th><th className="py-1.5 font-medium text-right">Dernière pose</th></tr></thead>
      <tbody>{parts.map(r=><tr key={r.part_ref} className="border-t border-line">
        <td className="py-2">{r.label||'Pièce'}<div className="text-xs text-muted">{r.part_ref}</div></td>
        <td className="py-2 text-right">{n(r.quantity,2)}</td>
        <td className="py-2 text-right whitespace-nowrap">{date(r.last_fitted)}</td></tr>)}</tbody>
    </table>:<p className="text-muted">Aucune pièce posée enregistrée.</p>}
  </section>
</div>
</div>
</>}
