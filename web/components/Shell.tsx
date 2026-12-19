'use client'
import {Gauge,Menu,Snowflake,Users,Mic,Wallet,Workflow,FileText,PanelsTopLeft,MonitorPlay,Search,X} from 'lucide-react'
import Link from 'next/link'
import {usePathname,useRouter,useSearchParams} from 'next/navigation'
import {useState,useEffect} from 'react'
import {siteName} from '../lib/format'
const links=[['/','Cockpit',Gauge],['/clients','Clients',Users],['/technicien','Technicien',Mic],['/cash','Cash',Wallet],['/agents','Agents IA',Workflow],['/demo','Démo',MonitorPlay],['/offre','L’offre',FileText]] as const
export default function Shell({children}:{children:React.ReactNode}){
const path=usePathname(), params=useSearchParams(),router=useRouter()
const [open,set]=useState(false),[role,change]=useState('Marion')
useEffect(()=>{change(localStorage.role||'Marion');set(false)},[path])
const site=params.get('site')||'', suffix=site?'?site='+site:''
if(path==='/technicien')return children
return <><aside className={open?'show':''}><div className="brand"><Snowflake size={29}/>Brévane <span>OS</span><button className="mobile" onClick={()=>set(false)} aria-label="Fermer"><X/></button></div>
<nav>{links.map(([href,label,Icon])=><Link key={href} href={href+(href==='/demo'?'':suffix)} className={(path===href||path.startsWith(href+'/'))?'active':''}><Icon size={19}/>{label}</Link>)}</nav>
<div className="profile flex items-center gap-3"><strong>{role[0]}</strong><select aria-label="Changer de rôle" value={role} onChange={e=>{const r=e.target.value;localStorage.role=r;change(r);router.push((r==='Marion'?'/':r==='Sandrine'?'/cash':'/technicien')+suffix)}}><option value="Marion">Marion · PDG</option><option value="Sandrine">Sandrine · Bureau</option><option>Technicien</option></select></div></aside>
<div className="desk"><header><button className="mobile" aria-label="Menu" onClick={()=>set(true)}><Menu/></button>
<form action="/clients" className="lookup">{site&&<input type="hidden" name="site" value={site}/>}<input type="search" name="q" aria-label="Recherche clients" placeholder="Rechercher un client…"/><button aria-label="Rechercher"><Search size={18}/></button></form><small>Données au 1er décembre 2026</small>{path!=='/demo'&&<div className="segments">{['idf','lyon',''].map(s=>{const p=new URLSearchParams(params);if(s)p.set('site',s);else p.delete('site');p.delete('page');return <Link key={s} href={path+'?'+p} className={site===s?'chosen':''}>{siteName(s)}</Link>})}</div>}</header>
<main>{children}</main></div></>}