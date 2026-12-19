'use client'
import {useEffect,useState} from 'react'
import {useRouter} from 'next/navigation'
import {Wrench,LineChart,ChevronRight} from 'lucide-react'
import s from '@/app/m/m.module.css'
import {setSpace,adminHome,getSpace} from '@/lib/space'
type Row=Record<string,any>
// Écran « Qui êtes-vous ? » : le choix est mémorisé sur l'appareil
// only='tech' : arrivée par l'espace Technicien, on ne propose que la liste des techniciens
export default function Welcome({team,sites,change,only=null}:{team:Row[],sites:Record<string,string>,change:boolean,only?:'tech'|null}){
const router=useRouter(),[open,setOpen]=useState(only==='tech'),[ready,setReady]=useState(change)
useEffect(()=>{const v=getSpace(),p=localStorage.sentinelProfile
// Réouverture directe seulement dans l'espace choisi : technicien → son app, admin → l'espace admin
if(!change&&v==='tech'&&typeof p==='string'&&p.startsWith('/m/tech/'))router.replace(p)
else if(!change&&v==='admin'&&only!=='tech')router.replace('/m/admin')
else setReady(true)},[change,router,only])
const go=(path:string)=>{setSpace(path.startsWith('/m/tech/')?'tech':'admin');localStorage.sentinelProfile=path;router.push(path)}
if(!ready)return null
return <div className={s.welcome+' '+s.enter}>
<div><h2>Qui êtes-vous ?</h2></div>
<p>Choisi une fois, retenu sur ce téléphone. Mêmes données que le CRM.</p>
<div className="grid gap-3">
<div>
<button className={s.role} aria-expanded={open} onClick={()=>setOpen(!open)}><span className={s.roleIcon}><Wrench/></span><span className={s.grow}><b>Technicien</b><small className="text-muted">Ma journée, fiches d’intervention, bon dicté</small></span><ChevronRight size={20} className="text-[var(--faint)]!"/></button>
{open&&<div className={s.techs+' '+s.enter} role="list">{team.map(t=><button key={t.technician_id} role="listitem" onClick={()=>go('/m/tech/'+encodeURIComponent(t.technician_id))}>
<span className={s.avatar} aria-hidden>{t.initials||t.full_name.slice(0,2)}</span>{t.full_name}<small>{sites[t.site]}</small></button>)}</div>}
</div>
{only!=='tech'&&<button className={s.role} onClick={()=>{setSpace('admin');const h=adminHome();if(h==='/m/admin')go(h);else router.push(h)}}><span className={s.roleIcon}><LineChart/></span><span className={s.grow}><b>Admin</b><small className="text-muted">Impact, actions à valider, clients</small></span><ChevronRight size={20} className="text-[var(--faint)]!"/></button>}
</div>
</div>}
