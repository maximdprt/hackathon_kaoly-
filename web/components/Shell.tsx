'use client'
import {Home,ListChecks,Wallet,Users,Search,Smartphone,LayoutGrid,X,PanelLeftClose,PanelLeftOpen,LineChart,TrendingUp,Refrigerator,PackageSearch,MonitorPlay,FileText,FileSignature,Presentation,BookOpen,Workflow} from 'lucide-react'
import Link from 'next/link'
import {usePathname,useSearchParams} from 'next/navigation'
import {useState,useEffect} from 'react'
import {siteName} from '../lib/format'
import {pendingCount} from '../app/pending'
import CommandPalette from './CommandPalette'
import Logo from './Logo'
// Web = espace du bureau (direction, facturation). Barre latérale sur ordinateur (quatre entrées principales + rubriques),
// barre du haut et onglets en bas sur téléphone. Le technicien travaille dans l'app /m.
// [href, libellé, icône, autres chemins qui allument l'entrée]
const MAIN=[
['/','Accueil',Home,['/impact','/admin']],
['/agents','À valider',ListChecks,[]],
['/argent','Argent',Wallet,['/cash','/devis','/commercial']],
['/clients','Clients',Users,['/machines']],
] as const
// Rubriques secondaires : visibles dans la barre latérale, rangées dans « Plus » sur téléphone
const MORE:[string,[string,string,string,typeof Home][]][]=[
['Analyser',[['/admin','Analyse détaillée','Pertes mois par mois, Paris contre Lyon',LineChart],['/impact','Ce que Sentinel rapporte','Heures et argent rendus aux équipes',TrendingUp],['/agents?status=validee','Décisions prises','Historique signé et daté',Workflow]]],
['Terrain',[['/machines','Parc machines','Machines, F-gas, pannes répétées',Refrigerator],['/atelier','Atelier et pièces','Stock des camions et du magasin',PackageSearch],['/app','App technicien en vitrine','Parcours guidé dans un téléphone',Smartphone]]],
['Présenter',[['/demo','Démo en direct','Le téléphone de Manon et le bureau côte à côte',MonitorPlay],['/offre','L’offre','Prix et retour sur investissement',FileText],['/contrat','Contrat','Le contrat à signer',FileSignature],['/pitch','Pitch','Support de présentation',Presentation],['/histoire','Le récit','L’histoire d’un bon',BookOpen]]],
]
// Sans filtre d'agence : pages de présentation
const unscoped=['/demo','/contrat','/pitch','/histoire','/technicien','/logos','/offre','/app']
export default function Shell({children}:{children:React.ReactNode}){
const path=usePathname(),params=useSearchParams()
const [more,setMore]=useState(false),[busy,setBusy]=useState(0),[pending,setPending]=useState<number|null>(null),[rail,setRail]=useState(false)
const site=params.get('site')||'',suffix=site?'?site='+site:''
// Un appel d'agent en cours (lib/service.ts) : les points cyan du logo pulsent
useEffect(()=>{const f=(e:Event)=>setBusy(b=>Math.max(0,b+(e.type==='agent-start'?1:-1)));addEventListener('agent-start',f);addEventListener('agent-end',f);return()=>{removeEventListener('agent-start',f);removeEventListener('agent-end',f)}},[])
useEffect(()=>{setMore(false);pendingCount(site||null).then(setPending).catch(()=>{})},[path,site,busy])
// Barre latérale repliée en rail d'icônes : mémorisée sur ce poste
useEffect(()=>{try{setRail(localStorage.navRail==='1')}catch{}},[])
useEffect(()=>{document.documentElement.dataset.nav=rail?'rail':'full';try{localStorage.navRail=rail?'1':'0'}catch{}},[rail])
useEffect(()=>{if(!more)return;const k=(e:KeyboardEvent)=>{if(e.key==='Escape')setMore(false)};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[more])
if(path==='/technicien'||path.startsWith('/pitch')||path==='/histoire')return <>{children}<CommandPalette/></>
const on=(href:string)=>href==='/'?path==='/':path===href||path.startsWith(href+'/')
const active=(href:string,also:readonly string[])=>on(href)||also.some(on)
const scoped=!unscoped.includes(path)
// « À valider » ouvre directement les actions en attente
const to=(href:string)=>href==="/agents"?"/agents?status=en_attente"+(site?"&site="+site:""):href+suffix
const segments=(logo:boolean)=><div className="segments" role="group" aria-label="Agence">{logo&&<Logo size={18} site={site} halo="var(--sunken)"/>}{['idf','lyon',''].map(s=>{const p=new URLSearchParams(params);if(s)p.set('site',s);else p.delete('site');p.delete('page');const q=p.toString();return <Link key={s} href={path+(q?'?'+q:'')} className={site===s?'chosen':''} aria-current={site===s?'true':undefined} title={siteName(s)} data-short={siteName(s).slice(0,2)}><span>{siteName(s)}</span></Link>})}</div>
const badge=pending?<span className="count-badge" aria-label={pending+' en attente'}>{pending>999?'999+':pending.toLocaleString('fr-FR')}</span>:null
const search=<button type="button" className="search" onClick={()=>window.dispatchEvent(new Event('open-command-palette'))} aria-label="Rechercher (Ctrl K)" title="Rechercher (Ctrl K)"><Search aria-hidden/><span>Client, facture, machine…</span><kbd>Ctrl K</kbd></button>
const brand=<Link href={'/'+suffix} className="brand" aria-label="Sentinel, accueil"><Logo size={28} site={site||null} mode={busy?'busy':'static'}/><span className="wordmark">Sentinel{busy?<small className="working" role="status">✦ Un agent travaille…</small>:<small>Brévane · Paris + Lyon</small>}</span></Link>
return <>
{/* Ordinateur : barre latérale */}
<aside className="sidenav" aria-label="Navigation principale">
<div className="side-top">{brand}<button type="button" className="iconbtn side-toggle" onClick={()=>setRail(!rail)} aria-label={rail?'Déplier la barre latérale':'Replier la barre latérale'} title={rail?'Déplier':'Replier'}>{rail?<PanelLeftOpen aria-hidden/>:<PanelLeftClose aria-hidden/>}</button></div>
<div className="side-tools">{search}{scoped&&segments(false)}</div>
<nav className="side-scroll">
<div className="side-main">{MAIN.map(([href,label,Icon,also])=><Link key={href} href={to(href)} aria-current={active(href,also)?'page':undefined} title={label}><Icon aria-hidden/><span>{label}</span>{href==='/agents'&&badge}</Link>)}</div>
{MORE.map(([group,links])=><div className="side-group" key={group}><h4>{group}</h4>{links.map(([href,label,hint,Icon])=>{const [base]=href.split('?');return <Link key={href} href={href} title={label+' · '+hint} aria-current={href.includes('?')?undefined:(on(base)?'page':undefined)}><Icon aria-hidden/><span>{label}</span></Link>})}</div>)}
</nav>
<div className="side-foot">
<Link href="/app" className="btn primary techbtn" title="App technicien"><Smartphone aria-hidden/><span>App technicien</span></Link>
<small className="asof"><i aria-hidden/><span>Données au 1er décembre 2026</span></small>
</div>
</aside>
{/* Téléphone : barre du haut compacte, choix d'agence dessous */}
<header className="topbar">
<div className="topbar-in">
{brand}
<div className="tools">{scoped&&segments(false)}{search}</div>
</div>
</header>
<div className="desk"><main>{children}</main></div>
<nav className="tabbar" aria-label="Navigation principale">{MAIN.map(([href,label,Icon,also])=><Link key={href} href={to(href)} aria-current={active(href,also)?'page':undefined}><Icon aria-hidden/>{label}{href==='/agents'&&badge}</Link>)}
<button type="button" aria-expanded={more} onClick={()=>setMore(!more)}>{more?<X aria-hidden/>:<LayoutGrid aria-hidden/>}Plus</button></nav>
{more&&<><button className="more-scrim" aria-label="Fermer" tabIndex={-1} onClick={()=>setMore(false)}/>
<div className="more-pop" role="dialog" aria-label="Plus de pages"><Link href="/m" className="more-tech" onClick={()=>setMore(false)}><Smartphone aria-hidden/><span>Ouvrir l’app technicien<small>Journée, bon dicté, pièces</small></span></Link>{MORE.map(([group,links])=><div key={group}><h4>{group}</h4>{links.map(([href,label,hint,Icon])=><Link key={href} href={href} onClick={()=>setMore(false)}><Icon aria-hidden/><span>{label}<small>{hint}</small></span></Link>)}</div>)}</div></>}
<CommandPalette/>
</>}
