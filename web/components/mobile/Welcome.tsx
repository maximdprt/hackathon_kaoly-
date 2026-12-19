'use client'
import {useEffect,useState} from 'react'
import {useRouter} from 'next/navigation'
import {Wrench,Headset,LineChart,ChevronRight} from 'lucide-react'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
// Écran « Qui êtes-vous ? » : le choix est mémorisé sur l'appareil
export default function Welcome({team,sites,change}:{team:Row[],sites:Record<string,string>,change:boolean}){
const router=useRouter(),[open,setOpen]=useState(false),[ready,setReady]=useState(change)
useEffect(()=>{const p=localStorage.sentinelProfile;if(!change&&typeof p==='string'&&p.startsWith('/m/'))router.replace(p);else setReady(true)},[change,router])
const go=(path:string)=>{localStorage.sentinelProfile=path;router.push(path)}
if(!ready)return null
return <div className={s.welcome+' '+s.enter}>
<div><h2>Qui êtes-vous ?</h2></div>
<p>Choisissez votre profil une fois : Sentinel le retient sur ce téléphone. Les données sont celles du CRM du bureau, en direct.</p>
<div className="grid gap-3">
<div>
<button className={s.role} aria-expanded={open} onClick={()=>setOpen(!open)}><span className={s.roleIcon}><Wrench/></span><span className={s.grow}><b>Technicien</b><small className="text-muted">Ma journée, fiches d’intervention, bon dicté</small></span><ChevronRight size={20} className="text-[var(--faint)]!"/></button>
{open&&<div className={s.techs+' '+s.enter} role="list">{team.map(t=><button key={t.technician_id} role="listitem" onClick={()=>go('/m/tech/'+encodeURIComponent(t.technician_id))}>
<span className={s.avatar} aria-hidden>{t.initials||t.full_name.slice(0,2)}</span>{t.full_name}<small>{sites[t.site]}</small></button>)}</div>}
</div>
<button className={s.role} onClick={()=>go('/m/bureau')}><span className={s.roleIcon}><Headset/></span><span className={s.grow}><b>Bureau · Sandrine</b><small className="text-muted">Actions à valider, brouillons, encaissements</small></span><ChevronRight size={20} className="text-[var(--faint)]!"/></button>
<button className={s.role} onClick={()=>go('/m/direction')}><span className={s.roleIcon}><LineChart/></span><span className={s.grow}><b>Direction · Marion</b><small className="text-muted">Chiffres du jour, décisions, Paris et Lyon</small></span><ChevronRight size={20} className="text-[var(--faint)]!"/></button>
</div>
</div>}
