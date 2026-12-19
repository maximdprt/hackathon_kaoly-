import Link from 'next/link'
import {notFound} from 'next/navigation'
import {CalendarDays,Mic,Users,UserRound,CalendarX2,MonitorSmartphone,RefreshCw} from 'lucide-react'
import Frame,{type Tab} from '@/components/mobile/Frame'
import {JobCard,JobDetail,hhmm} from '@/components/mobile/Jobs'
import Clients from '@/components/mobile/Clients'
import Dictate from '@/components/mobile/Dictate'
import InstallCard from '@/components/mobile/InstallCard'
import {DAYS,validDay,technician,week,dayJobs,machineHistory} from '@/lib/queries/mobile'
import {scenario} from '@/lib/queries/technician'
import {n,siteName} from '@/lib/format'
import {label,TECH_LEVEL} from '@/lib/labels'
import s from '../../m.module.css'
const noon=(d:string)=>new Date(d+'T12:00:00Z')
const weekday=(d:string)=>noon(d).toLocaleDateString('fr-FR',{weekday:'short',timeZone:'UTC'}).replace('.','')
const longDay=(d:string)=>noon(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
export default async function TechApp({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<Record<string,string>>}){
const {id:raw}=await params,p=await searchParams,id=decodeURIComponent(raw)
const tab=['jour','dicter','clients','moi'].includes(p.tab)?p.tab:'jour',day=validDay(p.day)
const me=await technician(id);if(!me)notFound()
const [counts,list,example]=await Promise.all([week(id),dayJobs(id,day),scenario()])
const job=p.job?list.find(j=>j.planned_id===p.job):undefined
const base='/m/tech/'+encodeURIComponent(id)
const url=(t:string,extra='')=>base+'?tab='+t+'&day='+day+extra
const tabs:Tab[]=[{key:'jour',label:'Ma journée',Icon:CalendarDays,href:url('jour')},{key:'dicter',label:'Dicter',Icon:Mic,href:url('dicter',job?'&job='+job.planned_id:'')},{key:'clients',label:'Clients',Icon:Users,href:url('clients')},{key:'moi',label:'Moi',Icon:UserRound,href:url('moi')}]
const first=me.full_name.split(' ')[0]
const titles:Record<string,string>={jour:'Bonjour '+first,dicter:'Dicter mon bon',clients:'Clients',moi:'Mon profil'}
const days=<nav className={s.days} aria-label="Jour">{DAYS.map(d=><Link key={d} href={base+'?tab='+tab+'&day='+d} replace className={s.day} aria-current={d===day?'date':undefined}><small>{weekday(d)}</small><b>{noon(d).getUTCDate()}</b><small>{n(counts[d]||0)} interv.</small></Link>)}</nav>
let body:React.ReactNode
if(tab==='jour'){
const history=job?.equipment_id?await machineHistory(job.equipment_id):[]
body=<div className={s.split} data-detail={!!job}>
<div className={s.list+' '+s.stack}>
{days}
<p className={s.section}>{n(list.length)} intervention{list.length>1?'s':''} · {longDay(day)}</p>
{list.length?list.map(j=><JobCard key={j.planned_id} j={j} href={url('jour','&job='+j.planned_id)} current={j.planned_id===job?.planned_id}/>)
:<div className={s.card+' '+s.empty}><CalendarX2/>Aucune intervention planifiée ce jour-là.</div>}
</div>
<div className={s.detail+' '+s.stack}>{job?<JobDetail j={job} history={history} dictate={url('dicter','&job='+job.planned_id)} back={url('jour')}/>
:<div className={s.card+' '+s.empty}><CalendarDays/>Choisissez une intervention pour ouvrir sa fiche.</div>}</div>
</div>}
else if(tab==='dicter'){
body=job?<div className={s.stack}>
<Link href={url('dicter')} className={s.btnGhost} style={{alignSelf:'flex-start',minHeight:40,padding:'0 6px'}}>‹ Changer d’intervention</Link>
<p className={s.meta}>{job.client_name} · {hhmm(job.slot_start)} – {hhmm(job.slot_end)}. Racontez la visite comme à un collègue : l’assistant remplit le bon, le bureau valide la facture.</p>
<Dictate job={job} tech={id} techName={me.full_name} demo={job.planned_id===example.planned_id} back={url('jour','&job='+job.planned_id)}/>
</div>
:<div className={s.stack}>{days}<p className={s.section}>Pour quelle intervention ?</p>
{list.length?<div className={s.grid2}>{list.map(j=><JobCard key={j.planned_id} j={j} href={url('dicter','&job='+j.planned_id)}/>)}</div>:<div className={s.card+' '+s.empty}><CalendarX2/>Aucune intervention ce jour-là.</div>}</div>}
else if(tab==='clients')body=<Clients base={url('clients')} q={p.q||''} id={p.client}/>
else body=<div className={s.stack} style={{maxWidth:560}}>
<section className={s.card+' '+s.stack}><span className={s.chips}><span className={s.chip+' '+s.blue}>{siteName(me.site)}</span>{me.tech_level&&<span className={s.chip}>{label(TECH_LEVEL,me.tech_level)}</span>}</span>
<h2 className={s.big}>{me.full_name}</h2><p className={s.meta}>{me.job_title}</p>
<dl className={s.facts}><dt>Interventions cette semaine</dt><dd>{n(Object.values(counts).reduce((a,b)=>a+b,0))}</dd></dl></section>
<InstallCard/>
<section className={s.card+' '+s.stack}><p className={s.meta}><MonitorSmartphone/>Même base que le CRM du bureau : un bon dicté ici apparaît aussitôt dans les actions à valider de Sandrine.</p>
<Link href="/m?changer=1" className={s.btn}><RefreshCw/>Changer de profil</Link></section>
</div>
return <Frame title={titles[tab]} subtitle={tab==='jour'?longDay(day)+' · '+siteName(me.site):me.full_name} initials={me.initials||first.slice(0,2)} tabs={tabs} active={tab} profile={base}>{body}</Frame>}
