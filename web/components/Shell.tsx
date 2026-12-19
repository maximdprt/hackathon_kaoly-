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
const TECH:[string,string,typeof Home][]=[['jour','Ma journée',Sun],['bon','Mon bon',Mic],['pieces','Mes pièces',Package],['clients','Mes clients',Users],['moi','Moi',UserRound]]
type Section={href:string,label:string,Icon:typeof Home,also?:string[],sub?:[string,string][],tab?:boolean}
const NAV:Section[]=[
{href:'/',label:'Accueil',Icon:Home,tab:true},
{href:'/agents',label:'À valider',Icon:ListChecks,tab:true},
{href:'/argent',label:'Argent',Icon:Wallet,also:['/cash','/devis','/commercial'],tab:true},
{href:'/clients',label:'Clients',Icon:Users,sub:[['/clients','Fiches clients'],['/machines','Parc machines'],['/atelier','Atelier et pièces']],tab:true},
{href:'/admin',label:'Analyse',Icon:LineChart,sub:[['/admin','Pertes et comparaison'],['/impact','Ce que Sentinel rapporte'],['/agents?status=validee','Décisions prises']]},
{href:'/demo',label:'Présenter',Icon:Presentation,sub:[['/demo','Démo en direct'],['/app','App en vitrine'],['/offre','L’offre'],['/contrat','Contrat'],['/pitch','Pitch'],['/histoire','Le récit']]},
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
const segments=(logo:boolean)=><div className="segments" role="group" aria-label="Agence">{logo&&<Logo size={18} site={site} halo="var(--sunken)"/>}{['idf','lyon',''].map(s=>{const p=new URLSearchParams(params);if(s)p.set('site',s);else p.delete('site');p.delete('page');const q=p.toString();return <Link key={s} href={path+(q?'?'+q:'')} className={site===s?'chosen':''} aria-current={site===s?'true':undefined} title={siteName(s)} data-short={siteName(s).slice(0,2)}><span>{siteName(s)}</span></Link>})}</div>
const badge=pending?<span className="count-badge" aria-label={pending+' en attente'}>{pending>999?'999+':pending.toLocaleString('fr-FR')}</span>:null
const search=<button type="button" className="search" onClick={()=>window.dispatchEvent(new Event('open-command-palette'))} aria-label="Rechercher (Ctrl K)" title="Rechercher (Ctrl K)"><Search aria-hidden/><span>Client, facture, machine…</span><kbd>Ctrl K</kbd></button>
const brand=<Link href={space==='tech'?tbase:'/'+suffix} className="brand" aria-label="Brévane Sentinel, accueil"><Logo size={28} site={site||null} mode={busy?'busy':'static'}/><span className="wordmark caps">BRÉVANE{busy?<small className="working" role="status">✦ Sentinel travaille…</small>:<small className="sub">Sentinel</small>}</span></Link>
// Version téléphone : l'app dans un téléphone 2.5D (/app) ou en plein écran (/m), au choix
const openView=(v:'25d'|'full')=>{setView(v);setMore(false);router.push(phoneUrl(space,v,path+(params.toString()?'?'+params:'')))}
const phoneViews=<div className="phone-views"><small><Smartphone aria-hidden/><span>Version téléphone</span></small><div>
<button type="button" onClick={()=>openView('25d')} title="L’app dans un téléphone 2.5D, avec le parcours guidé"><Box aria-hidden/><span>2.5D</span></button>
<button type="button" onClick={()=>openView('full')} title="L’app complète dans le navigateur"><Maximize2 aria-hidden/><span>Complète</span></button></div></div>
const spaceSwitch=<div className="space-switch" role="group" aria-label="Espace">{([['admin','Admin',ShieldCheck],['tech','Technicien',Wrench]] as const).map(([v,l,I])=><button key={v} type="button" aria-pressed={space===v} onClick={()=>choose(v)} title={'Espace '+l}><I aria-hidden/><span>{l}</span></button>)}</div>
return <>
{/* Ordinateur : barre latérale */}
<aside className="sidenav" aria-label="Navigation principale">
<div className="side-top">{brand}<button type="button" className="iconbtn side-toggle" onClick={()=>setRail(!rail)} aria-label={rail?'Déplier la barre latérale':'Replier la barre latérale'} title={rail?'Déplier':'Replier'}>{rail?<PanelLeftOpen aria-hidden/>:<PanelLeftClose aria-hidden/>}</button></div>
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
<small className="asof"><i aria-hidden/><span>Données au 1er décembre 2026</span></small>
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
<nav className="tabbar" aria-label="Navigation principale">{space==='tech'?TECH.slice(0,4).map(([k,l,I])=><Link key={k} href={tid?tbase+'?tab='+k:'/terrain'} aria-current={techOn(k)?'page':undefined}><I aria-hidden/>{l.replace(/^(Ma|Mon|Mes) /,'')}</Link>)
:NAV.filter(x=>x.tab).map(x=><Link key={x.href} href={to(x.href)} aria-current={current===x?'page':undefined}><x.Icon aria-hidden/>{x.label}{x.href==='/agents'&&badge}</Link>)}
<button type="button" aria-expanded={more} onClick={()=>setMore(!more)}>{more?<X aria-hidden/>:<LayoutGrid aria-hidden/>}Plus</button></nav>
{more&&<><button className="more-scrim" aria-label="Fermer" tabIndex={-1} onClick={()=>setMore(false)}/>
<div className="more-pop" role="dialog" aria-label="Plus de pages"><h4>Espace</h4>{spaceSwitch}{phoneViews}
{space==='tech'?<div><h4>Technicien</h4><Link href={tid?tbase+'?tab=moi':'/terrain'} onClick={()=>setMore(false)}>Moi</Link></div>:NAV.filter(x=>x.sub).map(x=><div key={x.href}><h4>{x.label}</h4>{x.sub!.map(([h,l])=><Link key={h} href={to(h)} onClick={()=>setMore(false)}>{l}</Link>)}</div>)}</div></>}
{/* Recherche globale (clients, factures) : réservée à l'espace Admin */}
{space!=='tech'&&<CommandPalette/>}
</>}
