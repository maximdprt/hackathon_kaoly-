'use client'
import {useEffect,useState,useRef} from 'react'
import {ArrowLeft,Mic,ChevronRight,Snowflake,Signal,Wifi,BatteryFull,MapPin,Search,History,CalendarX2,Wrench,Sparkles,Phone as PhoneIcon} from 'lucide-react'
import {jobs} from '../lib/queries/technician'
import {date,n,siteName} from '../lib/format'
import {VISIT_TYPE,PRIORITY,SCHEDULED_STATUS,OUTCOME,label} from '../lib/labels'
import Dictation from './Dictation'
import BriefAudio from './BriefAudio'
import s from './phone.module.css'
import Logo from './Logo'
type Row=Record<string,any>

const DAYS=[1,2,3,4,5].map(i=>'2026-12-0'+i)
const noon=(d:string)=>new Date(d+'T12:00:00')
const longDay=(d:string)=>noon(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})
const hhmm=(v?:string)=>v?.slice(0,5)
const initials=(name:string)=>name.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()
const priorityTone=(p:string)=>p==='P1'?s.chipLoss:p==='P2'?s.chipPending:s.chipNeutral

function useClock(){
  const [t,set]=useState('')
  useEffect(()=>{const f=()=>set(new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));f();const i=setInterval(f,20000);return()=>clearInterval(i)},[])
  return t
}

export default function Phone({team,example,split=false,initial=[],onSent}:{team:Row[],example:Row,split?:boolean,initial?:Row[],onSent?:(ids:string[])=>void}){
  const [tech,pick]=useState(split?example.technician_id:''),[day,choose]=useState(split?example.day:DAYS[0]),[list,fill]=useState<Row[]>(initial),[q,search]=useState(''),[job,open]=useState<Row>(),[editing,edit]=useState(false),[busy,wait]=useState(false),[failed,fail]=useState(false)
  const person=team.find(t=>t.technician_id===tech),frame=useRef<HTMLDivElement>(null),clock=useClock()

  useEffect(()=>{if(!split&&team.some(t=>t.technician_id===localStorage.tech)){pick(localStorage.tech);choose(localStorage.day||DAYS[0])}},[split,team])
  useEffect(()=>{
    if(!tech)return
    if(!split){localStorage.tech=tech;localStorage.day=day}
    if(split&&day===example.day){fill(initial);wait(false);return}
    let active=true;wait(true);fail(false)
    jobs(tech,day).then(rows=>{if(active)fill(rows)}).catch(()=>{if(active)fail(true)}).finally(()=>{if(active)wait(false)})
    return()=>{active=false}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[tech,day,split,example.day])
  useEffect(()=>{frame.current?.scrollTo(0,0)},[tech,job,editing])

  function back(){if(editing)edit(false);else if(job)open(undefined);else{pick('');localStorage.removeItem('tech');search('')}}
  const visible=list.filter(j=>!split||j.planned_id===example.planned_id)
  const canBack=!!job||(!!person&&!split)

  let title=<b>BRÉVANE <small style={{fontWeight:600,fontSize:".7em",color:"var(--ai-ink)"}}>Sentinel</small></b>,sub='Ton planning, tes bons',avatar=<span className={s.avatar+' '+s.avatarLogo}><Logo size={14}/></span>
  if(person&&!job){title=<b>{person.full_name}</b>;sub='Technicien · '+siteName(person.site);avatar=<span className={s.avatar+' '+s.avatarSoft}>{initials(person.full_name)}</span>}
  if(job&&!editing){title=<b>{job.client_name}</b>;sub=hhmm(job.slot_start)+' – '+hhmm(job.slot_end)+' · '+label(VISIT_TYPE,job.visit_type)}
  if(job&&editing){title=<b>Assistant Sentinel</b>;sub='Remplit le bon de '+job.client_name;avatar=<span className={s.avatar+' '+s.avatarAi}><Sparkles aria-hidden size={14} strokeWidth={1.75}/></span>}

  return <div className={s.device+(split?' '+s.split:'')}>
    <div className={s.screen}>
      <div className={s.status} aria-hidden="true"><span>{clock}</span><span className={s.island}/><span className={s.icons}><Signal/><Wifi/><BatteryFull/></span></div>
      <div className={s.bar}>
        {canBack?<button className={s.iconBtn} aria-label="Retour" onClick={back}><ArrowLeft size={24}/></button>:null}
        {(!job||editing)&&avatar}
        <span className={s.barTitle}>{title}<small>{sub}</small></span>
        {!split&&<a className={s.barLink} href="/">Bureau</a>}
      </div>

      <div ref={frame} className={s.scroll}>
        {!person?<>
          <h1 className={s.title}>Bonjour, qui es-tu ?</h1>
          <p className={s.lead}>Choisis ton nom pour ouvrir ton planning de la semaine.</p>
          <label className="sr-only" htmlFor="tech-search">Cherche ton nom</label>
          <input id="tech-search" className={s.search} placeholder="Cherche ton nom" value={q} onChange={e=>search(e.target.value)}/>
          {team.filter(t=>t.full_name.toLowerCase().includes(q.toLowerCase())).map(t=><button className={s.person} key={t.technician_id} onClick={()=>{choose(t.technician_id===example.technician_id?example.day:DAYS[0]);pick(t.technician_id)}}>
            <span className={s.avatar+' '+s.avatarSoft}>{initials(t.full_name)}</span>
            <span><b>{t.full_name}</b><small>{siteName(t.site)}{t.planned_week?' · '+n(t.planned_week)+' interventions':''}</small></span>
            <ChevronRight size={20}/>
          </button>)}
        </>:!job?<>
          {split?<div>
            <h1 className={s.title}>{longDay(day).replace(/^./,c=>c.toUpperCase())}</h1>
            <p className={s.meta}><MapPin/>Agence de {siteName(person.site)}</p>
          </div>:<>
            <h1 className={s.title}>Mes interventions</h1>
            <div className={s.days} role="group" aria-label="Jour">
              {DAYS.map(d=><button key={d} className={s.day} aria-pressed={d===day} onClick={()=>choose(d)}>
                <span>{noon(d).toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')}</span><b>{noon(d).getDate()}</b>
              </button>)}
            </div>
          </>}
          {busy?<><div className={s.skeleton}/><div className={s.skeleton}/></>
          :failed?<p role="alert" className={s.alert}>Planning indisponible. Choisis à nouveau le jour.</p>
          :!visible.length?<div className={s.empty}><CalendarX2/>Aucune intervention prévue ce jour-là.</div>
          :<>
            <p className={s.section}>{n(visible.length)} intervention{visible.length>1?'s':''} · {longDay(day)}</p>
            {visible.map(j=><button className={s.visit} key={j.planned_id} onClick={()=>open(j)}>
              <span className={s.slot}><b>{hhmm(j.slot_start)}</b>{hhmm(j.slot_end)}</span>
              <span className={s.visitBody}>
                <span className={s.chips}>{j.priority&&<span className={s.chip+' '+priorityTone(j.priority)}>{label(PRIORITY,j.priority)}</span>}<span className={s.chip}>{label(VISIT_TYPE,j.visit_type)}</span></span>
                <b>{j.client_name}</b>
                <span className={s.meta}><MapPin/>{[j.address,j.city].filter(Boolean).join(', ')||'Adresse à confirmer'}</span>
                <span className={s.meta}><Snowflake/>{[j.equipment_type,j.brand].filter(Boolean).join(' · ')||'Machine à identifier'}</span>
                {j.expected_part_label&&<span className={s.meta}><Wrench/>{j.expected_part_label}</span>}
              </span>
              <ChevronRight size={20}/>
            </button>)}
          </>}
        </>:editing?<Dictation onSent={onSent} job={job} tech={tech} techName={person.full_name} demo={job.planned_id===example.planned_id} done={()=>{edit(false);open(undefined)}}/>
        :<>
          <div className="grid gap-2">
            <span className={s.chips}>{job.priority&&<span className={s.chip+' '+priorityTone(job.priority)}>{label(PRIORITY,job.priority)}</span>}<span className={s.chip+' '+s.chipNeutral}>{label(SCHEDULED_STATUS,job.status)}</span></span>
            <h1 className={s.title}>{job.client_name}</h1>
            <p className={s.meta}><MapPin/>{[job.address,[job.postal_code,job.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</p>
            {job.contact_name&&<p className={s.meta}><PhoneIcon/>{job.contact_name}{job.phone?' · '+job.phone:''}</p>}
          </div>
          <BriefAudio id={job.planned_id}/>
          <div className={s.panel}>
            <div className={s.machine}><span className={s.tile}><Snowflake/></span><span><b>{job.equipment_type||'Machine à identifier'}</b><br/><span className={s.muted}>{[job.brand,job.model].filter(Boolean).join(' ')}</span></span></div>
            <dl className={s.facts}>
              {job.commissioned_on&&<><dt>Mise en service</dt><dd>{date(job.commissioned_on)}</dd></>}
              {job.refrigerant&&<><dt>Fluide</dt><dd>{job.refrigerant} · {n(job.charge_kg,2)} kg</dd></>}
              {job.location&&<><dt>Emplacement</dt><dd>{job.location}</dd></>}
              <dt>Contrat</dt><dd><span className={s.chip+' '+(job.under_contract?s.chipGain:s.chipNeutral)}>{job.under_contract?'Contrat '+job.contract_tier+(job.contract_tier!=='Essentiel'?' · main-d’œuvre incluse':''):'Hors contrat'}</span></dd>
            </dl>
            {job.expected_part_label&&<p className={s.meta}><Wrench/>Pièce prévue : {job.expected_part_label}</p>}
          </div>
          {job.dispatch_notes&&<p className={s.note}>{job.dispatch_notes}</p>}
          <p className={s.section}><History/>Dernières visites sur cette machine</p>
          {job.last_visits?.length?<div className={s.timeline}>{job.last_visits.map((v:Row)=><div key={v.intervention_id}><b>{date(v.visit_date)} · {label(VISIT_TYPE,v.visit_type)}</b><span className={s.muted}>{label(OUTCOME,v.outcome)}</span></div>)}</div>:<p className={s.muted}>Aucune visite enregistrée.</p>}
          <div className={s.dock}><button className={s.primary} onClick={()=>edit(true)}><Mic size={22}/>Dicter mon bon</button></div>
        </>}
      </div>
      <div className={s.home} aria-hidden="true"/>
    </div>
  </div>
}
