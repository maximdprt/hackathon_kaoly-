'use client'
import {Home,ListChecks,Wallet,Users,Search,Smartphone,Sun,Mic,Package,UserRound,Box,Maximize2,LayoutGrid,X,PanelLeftClose,PanelLeftOpen,LineChart,Presentation,Wrench,ShieldCheck} from 'lucide-react'
import Link from 'next/link'
import {usePathname,useSearchParams,useRouter} from 'next/navigation'
import {useState,useEffect} from 'react'
import {siteName} from '../lib/format'
import {pendingCount} from '../app/pending'
import CommandPalette from './CommandPalette'
import Logo from './Logo'
import {getSpace,setSpace,techHome,techDesk,techIdSaved,rememberTech,adminHome,setView,phoneUrl,techId,type Space} from '../lib/space'
// Espace Admin (plateforme du bureau) : six rubriques, les sous-pages n'apparaissent que dans la rubrique ouverte.
// Espace Technicien : sa journée, son bon, ses pièces, ses clients (/terrain/<id> sur ordinateur, /m/tech/<id> en app).
// Chaque espace ne voit que ses écrans (lib/space.ts).
const TECH:[string,string,typeof Home][]=[['jour','My day',Sun],['bon','My report',Mic],['pieces','My parts',Package],['clients','My clients',Users],['moi','Me',UserRound]]
type Section={href:string,label:string,Icon:typeof Home,also?:string[],sub?:[string,string][],tab?:boolean}
const NAV:Section[]=[
{href:'/',label:'Home',Icon:Home,tab:true},
{href:'/agents',label:'Agents',Icon:ListChecks,tab:true},
{href:'/admin',label:'Analysis',Icon:LineChart,also:['/cash','/devis','/commercial'],sub:[['/admin','Losses & comparison'],['/argent','Revenue to recover'],['/impact','What Sentinel brings in'],['/agents?status=validee','Decisions made']],tab:true},
{href:'/clients',label:'Clients',Icon:Users,sub:[['/clients','Client records'],['/machines','Equipment fleet'],['/atelier','Workshop & parts']],tab:true},
]
// Sans filtre d'agence : pages de présentation
const unscoped=['/demo','/contrat','/pitch','/histoire','/technicien','/logos','/offre','/app']
export default function Shell({children}:{children:React.ReactNode}){
const path=usePathname(),params=useSearchParams(),router=useRouter()
const [more,setMore]=useState(false),[busy,setBusy]=useState(0),[pending,setPending]=useState<number|null>(null),[rail,setRail]=useState(false),[space,setSpaceState]=useState<Space>('admin')
const site=params.get('site')||'',suffix=site?'?site='+site:''
// Un appel d'agent en cours (lib/service.ts) : les points cyan du logo pulsent
useEffect(()=>{const f=(e:Event)=>setBusy(b=>Math.max(0,b+(e.type==='agent-start'?1:-1)));addEventListener('agent-start',f);addEventListener('agent-end',f);return()=>{removeEventListener('agent-start',f);removeEventListener('agent-end',f)}},[])
useEffect(()=>{setMore(false);pendingCount(site||null).then(setPending).catch(()=>{})},[path,site,busy])
// Espace Technicien choisi : la plateforme du bureau ne lui est pas montrée, on le renvoie vers son app
useEffect(()=>{const id=techId(path),v=getSpace();if(v==='tech'&&path.startsWith('/terrain/')&&id)rememberTech(id)
const techPath=path.startsWith('/terrain')||path.startsWith('/m/tech/')
if(v==='tech'&&!techPath&&!path.startsWith('/m')&&!path.startsWith('/app')){router.replace(techHome());return}
if(v!=='tech'&&path.startsWith('/terrain')){router.replace('/');return}
setSpaceState(v||'admin')},[path,router])
const choose=(v:Space)=>{setSpace(v);setSpaceState(v);setMore(false);router.push(v==='tech'?techHome():adminHome())}
// Barre latérale repliée en rail d'icônes : mémorisée sur ce poste
useEffect(()=>{try{setRail(localStorage.navRail==='1')}catch{}},[])
useEffect(()=>{document.documentElement.dataset.nav=rail?'rail':'full';try{localStorage.navRail=rail?'1':'0'}catch{}},[rail])
useEffect(()=>{if(!more)return;const k=(e:KeyboardEvent)=>{if(e.key==='Escape')setMore(false)};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[more])
if(path==='/technicien'||path.startsWith('/pitch')||path==='/histoire')return <>{children}<CommandPalette/></>
const on=(href:string)=>{const [base,q]=href.split('?');if(base==='/')return path==='/';if(q)return path===base&&params.toString().includes(q);return path===base||path.startsWith(base+'/')}
const inSection=(x:Section)=>on(x.href)||(x.also||[]).some(on)||(x.sub||[]).some(([h])=>on(h))
// Rubrique ouverte (« Décisions prises » relève d'Analyse, pas de « À valider »)
const tid=space==='tech'?(techId(path)||techIdSaved()):null,tbase=tid?'/terrain/'+encodeURIComponent(tid):'/terrain',ttab=params.get('tab')==='dicter'?'bon':params.get('tab')||'jour'
const techOn=(k:string)=>path.startsWith('/terrain/')&&ttab===k
const current=NAV.find(x=>x.href==='/agents'?path==='/agents'&&params.get('status')!=='validee':inSection(x))
const scoped=space!=='tech'&&!unscoped.includes(path)
// « À valider » ouvre directement les actions en attente
const to=(href:string)=>href==="/agents"?"/agents?status=en_attente"+(site?"&site="+site:""):href+(href.includes("?")?(site?"&site="+site:""):suffix)
const segments=(logo:boolean)=><div className="segments" role="group" aria-label="Branch">{logo&&<Logo size={18} site={site} halo="var(--sunken)"/>}{['idf','lyon',''].map(s=>{const p=new URLSearchParams(params);if(s)p.set('site',s);else p.delete('site');p.delete('page');const q=p.toString();return <Link key={s} href={path+(q?'?'+q:'')} className={site===s?'chosen':''} aria-current={site===s?'true':undefined} title={siteName(s)} data-short={siteName(s).slice(0,2)}><span>{siteName(s)}</span></Link>})}</div>
const badge=pending?<span className="count-badge" aria-label={pending+' pending'}>{pending>999?'999+':pending.toLocaleString('en-GB')}</span>:null
const search=<button type="button" className="search" onClick={()=>window.dispatchEvent(new Event('open-command-palette'))} aria-label="Search (Ctrl K)" title="Search (Ctrl K)"><Search aria-hidden/><span>Client, invoice, machine…</span><kbd>Ctrl K</kbd></button>
const brand=<Link href={space==='tech'?tbase:'/'+suffix} className="brand" aria-label="Brévane Sentinel, home"><Logo size={28} site={site||null} mode={busy?'busy':'static'}/><span className="wordmark caps">BRÉVANE{busy?<small className="working" role="status">✦ Sentinel is working…</small>:<small className="sub">Sentinel</small>}</span></Link>
// Version téléphone : l'app dans un téléphone 2.5D (/app) ou en plein écran (/m), au choix
const openView=(v:'25d'|'full')=>{setView(v);setMore(false);router.push(phoneUrl(space,v,path+(params.toString()?'?'+params:'')))}
const phoneViews=<div className="phone-views"><small><Smartphone aria-hidden/><span>Phone version</span></small><div>
<button type="button" onClick={()=>openView('25d')} title="The app in a 2.5D phone, with the guided tour"><Box aria-hidden/><span>2.5D</span></button>
<button type="button" onClick={()=>openView('full')} title="The full app in the browser"><Maximize2 aria-hidden/><span>Full</span></button></div></div>
const spaceSwitch=<div className="space-switch" role="group" aria-label="Workspace">{([['admin','Admin',ShieldCheck],['tech','Technician',Wrench]] as const).map(([v,l,I])=><button key={v} type="button" aria-pressed={space===v} onClick={()=>choose(v)} title={l+' workspace'}><I aria-hidden/><span>{l}</span></button>)}</div>
return <>
{/* Ordinateur : barre latérale */}
<aside className="sidenav" aria-label="Main navigation">
<div className="side-top">{brand}<button type="button" className="iconbtn side-toggle" onClick={()=>setRail(!rail)} aria-label={rail?'Expand sidebar':'Collapse sidebar'} title={rail?'Expand':'Collapse'}>{rail?<PanelLeftOpen aria-hidden/>:<PanelLeftClose aria-hidden/>}</button></div>
{space!=='tech'&&<div className="side-tools">{search}{scoped&&segments(false)}</div>}
<nav className="side-scroll">
<div className="side-main">{space==='tech'?TECH.map(([k,l,I])=><div key={k} className="side-sec"><Link href={tid?tbase+'?tab='+k:'/terrain'} aria-current={techOn(k)?'page':undefined} title={l}><I aria-hidden/><span>{l}</span></Link></div>)
:NAV.map(x=>{const open=current===x;return <div key={x.href} className={'side-sec'+(open?' open':'')}>
<Link href={to(x.sub?x.sub[0][0]:x.href)} aria-current={open?'page':undefined} title={x.label}><x.Icon aria-hidden/><span>{x.label}</span>{x.href==='/agents'&&badge}</Link>
{open&&x.sub&&<div className="side-sub">{x.sub.map(([h,l])=><Link key={h} href={to(h)} aria-current={on(h)?'page':undefined}>{l}</Link>)}</div>}
</div>})}</div>
</nav>
<div className="side-foot">
{spaceSwitch}
{phoneViews}
<small className="asof"><i aria-hidden/><span>Data as of 1 December 2026</span></small>
</div>
</aside>
{/* Téléphone : barre du haut compacte, choix d'agence dessous */}
<header className="topbar">
<div className="topbar-in">
{brand}
<div className="tools">{scoped&&segments(false)}{space!=='tech'&&search}</div>
</div>
</header>
<div className="desk"><main>{children}</main></div>
<nav className="tabbar" aria-label="Main navigation">{space==='tech'?TECH.slice(0,4).map(([k,l,I])=><Link key={k} href={tid?tbase+'?tab='+k:'/terrain'} aria-current={techOn(k)?'page':undefined}><I aria-hidden/>{l.replace(/^My /,'')}</Link>)
:NAV.filter(x=>x.tab).map(x=><Link key={x.href} href={to(x.href)} aria-current={current===x?'page':undefined}><x.Icon aria-hidden/>{x.label}{x.href==='/agents'&&badge}</Link>)}
<button type="button" aria-expanded={more} onClick={()=>setMore(!more)}>{more?<X aria-hidden/>:<LayoutGrid aria-hidden/>}More</button></nav>
{more&&<><button className="more-scrim" aria-label="Close" tabIndex={-1} onClick={()=>setMore(false)}/>
<div className="more-pop" role="dialog" aria-label="More pages"><h4>Workspace</h4>{spaceSwitch}{phoneViews}
{space==='tech'?<div><h4>Technician</h4><Link href={tid?tbase+'?tab=moi':'/terrain'} onClick={()=>setMore(false)}>Me</Link></div>:NAV.filter(x=>x.sub).map(x=><div key={x.href}><h4>{x.label}</h4>{x.sub!.map(([h,l])=><Link key={h} href={to(h)} onClick={()=>setMore(false)}>{l}</Link>)}</div>)}</div></>}
{/* Recherche globale (clients, factures) : réservée à l'espace Admin */}
{space!=='tech'&&<CommandPalette/>}
</>}
