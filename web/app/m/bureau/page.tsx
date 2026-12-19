import {ListChecks,Wallet,Users,UserRound,ReceiptText,Mail} from 'lucide-react'
import Frame,{type Tab} from '@/components/mobile/Frame'
import ActionStack from '@/components/mobile/ActionStack'
import Clients from '@/components/mobile/Clients'
import Moi from '@/components/mobile/Moi'
import Proof from '@/components/Proof'
import {actions} from '@/lib/queries/actions'
import {indicators,plan} from '@/lib/queries/dashboard'
import {lateInvoices} from '@/lib/queries/mobile'
import {euro,large,n,date,siteName} from '@/lib/format'
import s from '../m.module.css'
export default async function Bureau({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams,tab=['valider','cash','clients','moi'].includes(p.tab)?p.tab:'valider'
const [queue,r]=await Promise.all([actions({status:'en_attente',priority:true,limit:tab==='valider'?20:1}),plan(null)])
const url=(t:string)=>'/m/bureau?tab='+t
const tabs:Tab[]=[{key:'valider',label:'À valider',Icon:ListChecks,href:url('valider'),badge:r.pending},{key:'cash',label:'Cash',Icon:Wallet,href:url('cash')},{key:'clients',label:'Clients',Icon:Users,href:url('clients')},{key:'moi',label:'Moi',Icon:UserRound,href:url('moi')}]
let body:React.ReactNode
if(tab==='valider')body=<ActionStack items={queue} role="Sandrine" total={r.pending}/>
else if(tab==='cash'){
const [all,late]=await Promise.all([indicators(),lateInvoices(null,6)]),d=all.groupe
body=<div className={s.stack}>
<div className={s.kpis}>
<section className={s.card+' '+s.kpi}><span><Mail size={14} className="inline"/> Impayés échus</span><strong className={s.loss}>{large(d.overdue_ttc)}</strong><small>{n(d.overdue_count)} factures TTC</small></section>
<section className={s.card+' '+s.kpi}><span><ReceiptText size={14} className="inline"/> Interventions non facturées</span><strong>{Number(d.unbilled_estimated_eur)>=1e6?large(d.unbilled_estimated_eur):n(d.unbilled_estimated_eur)+' €'}</strong><small>{n(d.unbilled_count)} bons HT estimés</small></section>
<section className={s.card+' '+s.kpi}><span>Trésorerie attendue</span><strong className={s.gain}>{euro(r.cash)}</strong><small>Relances et factures validées</small></section>
<section className={s.card+' '+s.kpi}><span>Encours total</span><strong>{large(d.open_ttc)}</strong><small>Factures ouvertes TTC</small></section>
</div>
<p className={s.section}>Relances prioritaires (retard × montant)</p>
<div className={s.grid2}>{late.map(f=><section key={f.invoice_id} className={s.card+' '+s.stack}><div className="flex justify-between gap-3"><b className={s.title}>{f.client_name}</b><b className={s.amount+' '+s.loss} style={{fontSize:18}}>{euro(f.amount_ttc)}</b></div>
<p className={s.meta}>Facture {f.invoice_id} · échue depuis {n(f.days_overdue)} jours · {siteName(f.site)}{f.reminder_count?' · '+n(f.reminder_count)+' relance'+(f.reminder_count>1?'s':''):''}</p><small className="text-muted">Émise le {date(f.invoice_date)}</small></section>)}</div>
<Proof keys={['overdue','unbilled','late']}/>
</div>}
else if(tab==='clients')body=<Clients base={url('clients')} q={p.q||''} id={p.client}/>
else body=<Moi name="Sandrine" role="Bureau · Paris et Lyon"/>
const titles:Record<string,string>={valider:'À valider',cash:'Cash',clients:'Clients',moi:'Mon profil'}
return <Frame title={titles[tab]} subtitle={tab==='valider'?'Sandrine · préparé par les agents, rien ne part sans vous':'Sandrine · Bureau'} initials="SA" tabs={tabs} active={tab} profile="/m/bureau">{body}</Frame>}
