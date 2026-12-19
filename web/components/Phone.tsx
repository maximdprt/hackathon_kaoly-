'use client'
import {useEffect,useState,useRef} from 'react'
import {ArrowLeft,Mic,CalendarDays,ChevronRight,Snowflake} from 'lucide-react'
import {jobs} from '../lib/queries/technician'
import {date,n,siteName} from '../lib/format'
import {VISIT_TYPE,PRIORITY,SCHEDULED_STATUS,OUTCOME,label} from '../lib/labels'
import Dictation from './Dictation'
type Row=Record<string,any>
export default function Phone({team,example,split=false,initial=[],onSent}:{team:Row[],example:Row,split?:boolean,initial?:Row[],onSent?:(ids:string[])=>void}){
const [tech,pick]=useState(split?example.technician_id:''),[day,choose]=useState(split?example.day:'2026-12-01'),[list,fill]=useState<Row[]>(initial),[q,search]=useState(''),[job,open]=useState<Row>(),[editing,edit]=useState(false),[busy,wait]=useState(false),[failed,fail]=useState(false)
const person=team.find(t=>t.technician_id===tech),frame=useRef<HTMLDivElement>(null)
useEffect(()=>{if(!split&&team.some(t=>t.technician_id===localStorage.tech)){pick(localStorage.tech);choose(localStorage.day||'2026-12-01')}},[split,team])
useEffect(()=>{if(!tech)return
if(!split){localStorage.tech=tech;localStorage.day=day}
if(split&&day===example.day){fill(initial);wait(false);return}
let active=true;wait(true);fail(false)
jobs(tech,day).then(rows=>{if(active)fill(rows)}).catch(()=>{if(active)fail(true)}).finally(()=>{if(active)wait(false)})
return()=>{active=false}},[tech,day,split,example.day])
useEffect(()=>{frame.current?.scrollTo(0,0)},[tech,job,editing])
function back(){if(editing)edit(false);else if(job)open(undefined);else{pick('');localStorage.removeItem('tech');search('')}}
return <div ref={frame} className="phone"><div className="row bg-white p-3 border-b border-line">
{job||person&&!split?<button aria-label="Retour" onClick={back}><ArrowLeft/></button>:<Snowflake/>}<b>{person?.full_name||'Brévane OS'}</b>{!split&&<a href="/">Bureau</a>}</div>
<div className="stack p-4">{!person?<><h1>Qui es-tu ?</h1><input placeholder="Cherche ton nom" value={q} onChange={e=>search(e.target.value)}/>
{team.filter(t=>t.full_name.toLowerCase().includes(q.toLowerCase())).map(t=><button className="row" key={t.technician_id} onClick={()=>{choose(t.technician_id===example.technician_id?example.day:'2026-12-01');pick(t.technician_id)}}>{t.full_name}<small>{siteName(t.site)}</small></button>)}</>:!job?<><h2><CalendarDays/> Mes interventions</h2>
{split?<small>{date(day)} · {siteName(person.site)}</small>:<select value={day} aria-label="Jour" onChange={e=>choose(e.target.value)}>{[1,2,3,4,5].map(i=>{const d='2026-12-0'+i;return <option value={d} key={d}>{new Date(d).toLocaleDateString('fr-FR',{dateStyle:'full'})}</option>})}</select>}
{busy?'Chargement…':failed?'Planning indisponible. Choisis à nouveau le jour.':!list.length?'Aucune intervention prévue.':list.filter(j=>!split||j.planned_id===example.planned_id).map(j=><button className="visit" key={j.planned_id} onClick={()=>open(j)}><div className="row"><b>{j.slot_start?.slice(0,5)} – {j.slot_end?.slice(0,5)}</b><span className={'badge '+(j.priority==='P1'?'loss':'')}>{label(PRIORITY,j.priority)}</span></div><div className="row text-base text-black">{j.client_name}<ChevronRight size={18}/></div><small>{j.address} {j.city}</small><div>{label(VISIT_TYPE,j.visit_type)} · {j.equipment_type} {j.brand}</div><small>{label(SCHEDULED_STATUS,j.status)} {j.expected_part_label}</small></button>)}</>:editing?<Dictation onSent={onSent} job={job} tech={tech} demo={job.planned_id===example.planned_id} done={()=>{edit(false);open(undefined)}}/>:<><h2>{job.client_name}</h2><p>{job.address} {job.postal_code} {job.city}</p>
<div className="card stack"><b>{job.equipment_type||'Machine à identifier'} {job.brand} {job.model}</b>{job.commissioned_on&&<p>En service depuis le {date(job.commissioned_on)}</p>}{job.refrigerant&&<p>{job.refrigerant} · {n(job.charge_kg,2)} kg</p>}<p className="soft p-2">{job.under_contract?'Contrat '+job.contract_tier+(job.contract_tier!=='Essentiel'?' · main-d’œuvre incluse':''):'Hors contrat'}</p>{job.expected_part_label}</div>
<h3>Dernières visites</h3>{job.last_visits?.map((v:Row)=><p key={v.intervention_id}>{date(v.visit_date)} · {label(VISIT_TYPE,v.visit_type)}<br/><small>{label(OUTCOME,v.outcome)}</small></p>)||'Aucune visite enregistrée.'}
<button className="primary sticky bottom-2" onClick={()=>edit(true)}><Mic/>Dicter mon bon</button></>}</div></div>}