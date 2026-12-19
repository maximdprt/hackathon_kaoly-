'use client'
import {TrendingUp,Menu,Users,Wallet,Workflow,FileText,MonitorPlay,Search,X,Refrigerator,Presentation,BookOpen,ChevronsUpDown,FileSignature,PackageSearch,Smartphone,ArrowUpRight,LockKeyhole} from 'lucide-react'
import Link from 'next/link'
import {usePathname,useRouter,useSearchParams} from 'next/navigation'
import {useState,useEffect} from 'react'
import {siteName} from '../lib/format'
import CommandPalette from './CommandPalette'
import Logo from './Logo'
// Web = espace Admin (patron, data analysts). Le technicien travaille dans l'app /m.
// [href, libellé, icône, autres chemins qui allument le lien, sous-lien replié]
type Item=readonly [string,string,typeof TrendingUp,readonly string[],(readonly [string,string,typeof TrendingUp])?]
const groups:readonly (readonly [string,readonly Item[]])[]=[
['Pilotage',[['/admin','Admin',LockKeyhole,[]],['/impact','Impact',TrendingUp,[]],['/agents','Décisions',Workflow,[]],['/clients','Clients',Users,['/machines'],['/machines','Machines',Refrigerator]],['/argent','Argent',Wallet,['/','/cash','/devis','/commercial']],['/atelier','Atelier',PackageSearch,[]]]],
['Présenter',[['/demo','Démo',MonitorPlay,[]],['/offre','L’offre',FileText,[]],['/contrat','Contrat',FileSignature,[]],['/pitch','Pitch',Presentation,[]],['/histoire','Histoire',BookOpen,[]]]],
]
// Deux rôles : Admin (ce site) et Technicien (ouvre l'application mobile)
const roles={Admin:['Admin','Direction et data','/impact'],Technicien:['Technicien','Ouvre l’application','/app']} as const
type Role=keyof typeof roles
// Sans site : pages de présentation (le filtre n'y a pas de sens)
const unscoped=['/demo','/contrat','/pitch','/histoire','/technicien','/logos']
export default function Shell({children}:{children:React.ReactNode}){
const path=usePathname(),params=useSearchParams(),router=useRouter()
const [open,set]=useState(false),[role,change]=useState<Role>('Admin'),[busy,setBusy]=useState(0)
// Un appel d'agent en cours (lib/service.ts) : les points cyan du logo pulsent
useEffect(()=>{const f=(e:Event)=>setBusy(b=>Math.max(0,b+(e.type==='agent-start'?1:-1)));addEventListener('agent-start',f);addEventListener('agent-end',f);return()=>{removeEventListener('agent-start',f);removeEventListener('agent-end',f)}},[])
useEffect(()=>{change('Admin');set(false)},[path])
const site=params.get('site')||'',suffix=site?'?site='+site:''
if(path==='/technicien'||path.startsWith('/pitch')||path==='/histoire')return <>{children}<CommandPalette/></>
const [name,title]=roles[role]
const on=(href:string)=>href==='/'?path==='/':path===href||path.startsWith(href+'/')
const active=(href:string,also:readonly string[]=[])=>on(href)||also.some(on)
return <>
<aside className={open?'show':''} aria-label="Navigation principale">
<div className="brand"><Logo size={26} mode={busy?'busy':'static'}/><span className="wordmark">Sentinel{busy?<small className="working" role="status">✦ Un agent travaille…</small>:<small>Brévane · Paris + Lyon</small>}</span><button className="mobile" onClick={()=>set(false)} aria-label="Fermer le menu"><X size={18}/></button></div>
<nav>{groups.map(([group,links])=><div className="nav-group" key={group}><small>{group}</small>{links.map(([href,label,Icon,also,sub])=>{const Sub=sub?.[2];return <div key={href} className="contents">
<Link href={href+(unscoped.includes(href)?'':suffix)} className={active(href,also.filter(a=>a!==sub?.[0]))?'active':''} aria-current={on(href)?'page':undefined}><Icon size={18} strokeWidth={1.75}/>{label}</Link>
{sub&&active(href,also)&&<Link href={sub[0]+suffix} className={'pl-9! text-[13px]! '+(on(sub[0])?'active':'')} aria-current={on(sub[0])?'page':undefined}>{Sub&&<Sub size={15} strokeWidth={1.75}/>}{sub[1]}</Link>}
</div>})}</div>)}</nav>
<Link href="/app" className="mt-auto mb-3 flex shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[var(--action)] px-4 py-3 text-sm font-semibold text-[var(--on-action)]! no-underline! hover:bg-[var(--action-2)] [&_svg]:text-[var(--on-action)]!"><Smartphone size={18} aria-hidden/>Ouvrir l’app technicien<ArrowUpRight size={15} aria-hidden/></Link>
<div className="profile mt-0!"><span className="avatar" aria-hidden>{name[0]}</span><span className="who"><strong>{name}</strong><small>{title}</small></span><ChevronsUpDown size={16}/>
<select aria-label="Changer de rôle de démonstration" value={role} onChange={e=>{const r=e.target.value as Role;change(r);router.push(roles[r][2]+(r==='Technicien'?'':suffix))}}>{Object.entries(roles).map(([k,[n,t]])=><option key={k} value={k}>{n} · {t}</option>)}</select></div>
</aside>
<button className={'scrim'+(open?' show':'')} aria-label="Fermer le menu" tabIndex={-1} onClick={()=>set(false)}/>
<div className="desk"><header><button className="mobile" aria-label="Ouvrir le menu" onClick={()=>set(true)}><Menu size={20}/></button>
<button type="button" className="search" onClick={()=>window.dispatchEvent(new Event('open-command-palette'))} aria-label="Rechercher (Ctrl K)"><Search size={17}/><span>Rechercher un client, une facture…</span><kbd>Ctrl K</kbd></button>
<small className="asof"><i aria-hidden/>Données au 1er décembre 2026</small>
{!unscoped.includes(path)&&<div className="segments" role="group" aria-label="Agence"><Logo size={18} site={site} halo="var(--sunken)"/>{['idf','lyon',''].map(s=>{const p=new URLSearchParams(params);if(s)p.set('site',s);else p.delete('site');p.delete('page');const q=p.toString();return <Link key={s} href={path+(q?'?'+q:'')} className={site===s?'chosen':''} aria-current={site===s?'true':undefined}>{siteName(s)}</Link>})}</div>}</header>
<main>{children}</main></div>
<CommandPalette/>
</>}
