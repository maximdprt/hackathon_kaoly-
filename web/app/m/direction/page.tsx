import {Sun,ListChecks,Building2,UserRound,Target} from 'lucide-react'
import Frame,{type Tab} from '@/components/mobile/Frame'
import ActionStack from '@/components/mobile/ActionStack'
import Moi from '@/components/mobile/Moi'
import Proof from '@/components/Proof'
import {actions} from '@/lib/queries/actions'
import {indicators,plan,potential,REFERENCE_DATE} from '@/lib/queries/dashboard'
import {business} from '@/lib/config/business'
import {euro,large,n} from '@/lib/format'
const compact=(v:unknown)=>Number(v)>=1e6?large(v):n(v)+' €'
import s from '../m.module.css'
const today=new Date(REFERENCE_DATE+'T12:00:00Z').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).replace(/ 1 /,' 1er ')
export default async function Direction({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams,tab=['jour','decisions','agences','moi'].includes(p.tab)?p.tab:'jour'
const [all,r]=await Promise.all([indicators(),plan(null)]),d=all.groupe
const url=(t:string)=>'/m/direction?tab='+t
const tabs:Tab[]=[{key:'jour',label:'Aujourd’hui',Icon:Sun,href:url('jour')},{key:'decisions',label:'Décisions',Icon:ListChecks,href:url('decisions'),badge:r.pending},{key:'agences',label:'Agences',Icon:Building2,href:url('agences')},{key:'moi',label:'Moi',Icon:UserRound,href:url('moi')}]
let body:React.ReactNode
if(tab==='jour'){
const top=await actions({status:'en_attente',priority:true,limit:2}),pct=Math.min(100,Number(r.annual)/business.target*100)
body=<div className={s.stack}>
<div className={s.kpis}>
<section className={s.card+' '+s.kpi}><span>Résultat récurrent validé</span><strong className={s.gain}>{compact(r.annual)}</strong><small>par an, décisions validées</small></section>
<section className={s.card+' '+s.kpi}><span>Impayés échus</span><strong className={s.loss}>{large(d.overdue_ttc)}</strong><small>{n(d.overdue_count)} factures TTC</small></section>
<section className={s.card+' '+s.kpi}><span>Potentiel identifié</span><strong>{compact(potential(d))}</strong><small>HT par an</small></section>
<section className={s.card+' '+s.kpi}><span>Décisions en attente</span><strong>{n(r.pending)}</strong><small>préparées par les agents</small></section>
</div>
<section className={s.card+' '+s.stack}><p className={s.meta} style={{color:'var(--ink)',fontWeight:600}}><Target style={{color:'var(--accent)'}}/>Plan de sauvegarde · objectif {large(business.target)} par an</p>
<div className={s.bar} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:pct+'%'}}/></div><small className="text-muted">{n(pct,1)} % atteint avec les décisions déjà validées</small></section>
<p className={s.section}>Les deux décisions qui comptent le plus</p>
<ActionStack items={top} role="Marion" total={r.pending} heading={false}/>
<Proof keys={['overdue','unbilled','due','gas']}/>
</div>}
else if(tab==='decisions'){const queue=await actions({status:'en_attente',priority:true,limit:20});body=<ActionStack items={queue} role="Marion" total={r.pending}/>}
else if(tab==='agences'){
const [pa,ly]=[all.idf,all.lyon],[pp,lp]=await Promise.all([plan('idf'),plan('lyon')])
const rows:[string,string,string,number,number][]=[
['Chiffre d’affaires 12 mois',large(pa.revenue),large(ly.revenue),+pa.revenue,+ly.revenue],
['Impayés échus',large(pa.overdue_ttc),large(ly.overdue_ttc),+pa.overdue_ttc,+ly.overdue_ttc],
['Interventions non facturées',large(pa.unbilled_estimated_eur),large(ly.unbilled_estimated_eur),+pa.unbilled_estimated_eur,+ly.unbilled_estimated_eur],
['Réparé au premier passage',n(pa.ftfr_12m_pct,1)+' %',n(ly.ftfr_12m_pct,1)+' %',+pa.ftfr_12m_pct,+ly.ftfr_12m_pct],
['Appels manqués',n(pa.missed_pct,1)+' %',n(ly.missed_pct,1)+' %',+pa.missed_pct,+ly.missed_pct],
['Contrats renouvelés',n(pa.renewal_rate_12m_pct,1)+' %',n(ly.renewal_rate_12m_pct,1)+' %',+pa.renewal_rate_12m_pct,+ly.renewal_rate_12m_pct],
['Décisions en attente',n(pp.pending),n(lp.pending),pp.pending,lp.pending]]
body=<div className={s.stack}>
<section className={s.card}><div className={s.versus}><span className={s.vh}>Indicateur</span><b className={s.vh}>Paris</b><b className={s.vh}>Lyon</b>
{rows.map(([l,a,b,x,y])=><div key={l} style={{display:'contents'}}><span>{l}<div className={s.bar}><i style={{width:(x+y?x/(x+y)*100:50)+'%'}}/></div></span><b>{a}</b><b>{b}</b></div>)}</div>
<small className="text-muted">La barre montre la part de Paris dans le total des deux agences.</small></section>
<Proof keys={['revenue','overdue','unbilled','repair','calls','renewal']}/>
</div>}
else body=<Moi name="Marion" role="Direction · PDG"/>
const titles:Record<string,string>={jour:'Aujourd’hui',decisions:'Décisions',agences:'Paris et Lyon',moi:'Mon profil'}
return <Frame title={titles[tab]} subtitle={'Marion · '+today} initials="MA" tabs={tabs} active={tab} profile="/m/direction">{body}</Frame>}
