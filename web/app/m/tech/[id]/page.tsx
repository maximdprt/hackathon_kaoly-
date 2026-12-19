import Link from 'next/link'
import {notFound} from 'next/navigation'
import {Sun,Mic,Package,Users,UserRound,CalendarX2,ChevronLeft} from 'lucide-react'
import Frame,{type Tab} from '@/components/mobile/Frame'
import {JobCard,hhmm} from '@/components/mobile/Jobs'
import Today from '@/components/mobile/Today'
import Pieces from '@/components/mobile/Pieces'
import MoiTech from '@/components/mobile/MoiTech'
import Clients from '@/components/mobile/Clients'
import Dictate from '@/components/mobile/Dictate'
import {DAYS,validDay,technician,week,dayJobs} from '@/lib/queries/mobile'
import {repeats,vanStock,partsNeeded,contact,me as meStats} from '@/lib/queries/tech-app'
import {scenario} from '@/lib/queries/technician'
import {n,siteName} from '@/lib/format'
import s from '../../m.module.css'
const noon=(d:string)=>new Date(d+'T12:00:00Z')
const weekday=(d:string)=>noon(d).toLocaleDateString('fr-FR',{weekday:'short',timeZone:'UTC'}).replace('.','')
const longDay=(d:string)=>noon(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})
const TABS=['jour','bon','pieces','clients','moi']

// App technicien : produit principal de Sentinel. Cinq onglets, une main, un camion.
export default async function TechApp({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<Record<string,string>>}){
const {id:raw}=await params,p=await searchParams,id=decodeURIComponent(raw)
const tab=p.tab==='dicter'?'bon':TABS.includes(p.tab)?p.tab:'jour'
const tech=await technician(id);if(!tech)notFound()
const counts=await week(id)
// Jour par défaut : le premier jour de la semaine où j'ai une intervention
const day=p.day?validDay(p.day):DAYS.find(d=>counts[d])||DAYS[0]
const [list,example]=await Promise.all([dayJobs(id,day),scenario()])
const job=p.job?list.find(j=>j.planned_id===p.job):undefined
const base='/m/tech/'+encodeURIComponent(id)
const url=(t:string,extra='',d=day)=>base+'?tab='+t+'&day='+d+extra
const tabs:Tab[]=[
{key:'jour',label:'Aujourd’hui',Icon:Sun,href:url('jour')},
{key:'pieces',label:'Pièces',Icon:Package,href:url('pieces')},
{key:'bon',label:'Bon',Icon:Mic,href:url('bon',job?'&job='+job.planned_id:''),center:true},
{key:'clients',label:'Clients',Icon:Users,href:url('clients')},
{key:'moi',label:'Moi',Icon:UserRound,href:url('moi')}]
const first=tech.full_name.split(' ')[0]
const days=<nav className={s.days} aria-label="Jour">{DAYS.map(d=><Link key={d} href={base+'?tab='+tab+'&day='+d} replace className={s.day} aria-current={d===day?'date':undefined}><small>{weekday(d)}</small><b>{noon(d).getUTCDate()}</b><small>{counts[d]?n(counts[d])+' interv.':'libre'}</small></Link>)}</nav>
let body:React.ReactNode,title='',subtitle=tech.full_name
if(tab==='jour'){
const hero=job||list[0]
const [rep,needs,who]=await Promise.all([repeats(list.map(j=>j.equipment_id)),hero?.expected_part_ref?partsNeeded(id):Promise.resolve([]),contact(hero?.client_id)])
title='Bonjour '+first;subtitle=longDay(day)+' · '+siteName(tech.site)
body=<div className={s.stack}>{days}<Today jobs={list} hero={hero} repeats={rep} need={needs.find(x=>x.planned_id===hero?.planned_id)} contact={who} href={pl=>url('jour','&job='+pl)} partsHref={url('pieces')}/></div>}
else if(tab==='bon'){
title='Mon bon'
body=job?<div className={s.stack}>
<Link href={url('bon')} className={s.btnGhost} style={{alignSelf:'flex-start',minHeight:44,padding:'0 6px'}}><ChevronLeft/>Changer d’intervention</Link>
<p className={s.lead}><b>{job.client_name}</b> · {hhmm(job.slot_start)} – {hhmm(job.slot_end)}. Racontez la visite comme à un collègue : l’IA remplit le bon.</p>
<Dictate job={job} tech={id} techName={tech.full_name} demo={job.planned_id===example.planned_id} back={url('jour','&job='+job.planned_id)}/>
</div>
:<div className={s.stack}>{days}<p className={s.section}>Pour quelle intervention ?</p>
{list.length?list.map(j=><JobCard key={j.planned_id} j={j} href={url('bon','&job='+j.planned_id)}/>):<div className={s.card+' '+s.empty}><CalendarX2/>Aucune intervention ce jour-là.</div>}</div>}
else if(tab==='pieces'){
const [needs,stock]=await Promise.all([partsNeeded(id),vanStock(id)])
title='Mes pièces';subtitle='Camion de '+first+' · '+siteName(tech.site)
body=<Pieces needs={needs} stock={stock} jobHref={(d,pl)=>url('jour','&job='+pl,d)}/>}
else if(tab==='clients'){title='Clients';body=<Clients base={url('clients')} q={p.q||''} id={p.client} site={tech.site}/>}
else{title='Moi';body=<MoiTech tech={tech} d={await meStats(id)} bonHref={url('bon')}/>}
return <Frame title={title} subtitle={subtitle} initials={tech.initials||first.slice(0,2)} tabs={tabs} active={tab} profile={base}><div className={s.tech}>{body}</div></Frame>}
