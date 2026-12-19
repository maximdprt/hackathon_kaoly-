'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {TrendingUp,ListChecks,Users,UserRound,Box,Maximize2,Monitor} from 'lucide-react'
import Logo from '@/components/Logo'
import {setView} from '@/lib/space'
import s from './showcase.module.css'
// Espace Admin en 2.5D : l'app admin (/m/admin) dans un vrai téléphone, avec ses quatre onglets et ses chiffres.
const TABS=[['impact','Impact','Losses avoided, hours saved, recovery plan',TrendingUp],['valider','To approve','Actions prepared by the agents, in one tap',ListChecks],['clients','Customers','Customer record, machines, history',Users],['moi','My profile','Switch workspace or profile',UserRound]] as const
type Tab=typeof TABS[number][0]
export default function AdminDevice({start='impact'}:{start?:string}){
const first=(TABS.find(t=>t[0]===start)?.[0]??'impact') as Tab
const [tab,setTab]=useState<Tab>(first),[loading,setLoading]=useState(true)
const frame=useRef<HTMLIFrameElement>(null),screen=useRef<HTMLDivElement>(null)
// Rendu à la largeur d'un vrai téléphone (390 px) puis réduit pour tenir dans le cadre
useEffect(()=>{const el=screen.current;if(!el)return
 const fit=()=>{const k=el.clientWidth/390;el.style.setProperty('--k',String(k));el.style.setProperty('--ih',(el.clientHeight-34-22)/k+'px')}
 fit();const o=new ResizeObserver(fit);o.observe(el);return()=>o.disconnect()},[])
useEffect(()=>{setView('25d')},[])
const go=(t:Tab)=>{setTab(t);setLoading(true);if(frame.current)frame.current.src='/m/admin?tab='+t}
// Si l'on change d'onglet dans l'app elle-même, la liste suit
const synced=()=>{setLoading(false);const l=frame.current?.contentWindow?.location;const t=l&&new URLSearchParams(l.search).get('tab');if(t&&TABS.some(x=>x[0]===t))setTab(t as Tab)}
return <div className={s.wrap}>
<section className={s.side}>
<header className={s.brand}><Logo size={30}/><span>BRÉVANE <small style={{fontSize:".55em",color:"var(--ai-ink)"}}>Sentinel</small></span></header>
<h1 className={s.title}>The admin workspace, in your pocket</h1>
<p className={s.lead}>Management and office: the figures that matter and the decisions to approve, on Brévane’s real data, from a phone.</p>
<ol className={s.steps}>
{TABS.map(([k,l,hint,I],i)=><li key={k}><button type="button" className={s.step} aria-current={k===tab?'step':undefined} onClick={()=>go(k)}>
<span className={s.num} aria-hidden>{i+1}</span><span className={s.stepText}><b><I aria-hidden/>{l}</b><span className={s.benefit}>{hint}</span></span></button></li>)}
</ol>
<div className={s.viewSwitch} role="group" aria-label="Phone view">
<button type="button" aria-pressed="true" title="The admin app in a 2.5D phone"><Box aria-hidden/>2.5D</button>
<button type="button" title="The full admin app in the browser" onClick={()=>{setView('full');location.href='/m/admin?tab='+tab}}><Maximize2 aria-hidden/>Full</button>
</div>
<nav className={s.links} aria-label="Go further"><Link href="/"><Monitor aria-hidden/>Desktop view</Link></nav>
</section>
<div className={s.stage}>
<div className={s.device}>
<div className={s.screen} ref={screen}>
<div className={s.status} aria-hidden><span className={s.island}/></div>
<iframe ref={frame} className={s.iframe} src={'/m/admin?tab='+first} title="Sentinel admin workspace" onLoad={synced}/>
<div className={s.home} aria-hidden><span/></div>
<div className={s.loader} data-on={loading} aria-hidden={!loading}><Logo size={44} mode="busy"/><span>Opening the app…</span></div>
</div>
</div>
<p className={s.caption}>Admin workspace · Paris and Lyon · real, clickable app</p>
</div>
</div>}
