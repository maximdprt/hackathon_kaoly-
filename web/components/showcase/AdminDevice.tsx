'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {TrendingUp,ListChecks,Users,UserRound,Box,Maximize2,Monitor} from 'lucide-react'
import Logo from '@/components/Logo'
import {setView} from '@/lib/space'
import s from './showcase.module.css'
// Espace Admin en 2.5D : l'app admin (/m/admin) dans un vrai téléphone, avec ses quatre onglets et ses chiffres.
const TABS=[['impact','Impact','Pertes évitées, heures rendues, plan de sauvegarde',TrendingUp],['valider','À valider','Les actions préparées par les agents, en un geste',ListChecks],['clients','Clients','Fiche client, machines, historique',Users],['moi','Mon profil','Changer d’espace ou de profil',UserRound]] as const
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
<h1 className={s.title}>L’espace admin, dans la poche</h1>
<p className={s.lead}>Direction et bureau : les chiffres qui comptent et les décisions à valider, sur les vraies données de Brévane, depuis un téléphone.</p>
<ol className={s.steps}>
{TABS.map(([k,l,hint,I],i)=><li key={k}><button type="button" className={s.step} aria-current={k===tab?'step':undefined} onClick={()=>go(k)}>
<span className={s.num} aria-hidden>{i+1}</span><span className={s.stepText}><b><I aria-hidden/>{l}</b><span className={s.benefit}>{hint}</span></span></button></li>)}
</ol>
<div className={s.viewSwitch} role="group" aria-label="Version téléphone">
<button type="button" aria-pressed="true" title="L’app admin dans un téléphone 2.5D"><Box aria-hidden/>2.5D</button>
<button type="button" title="L’app admin complète dans le navigateur" onClick={()=>{setView('full');location.href='/m/admin?tab='+tab}}><Maximize2 aria-hidden/>Complète</button>
</div>
<nav className={s.links} aria-label="Aller plus loin"><Link href="/"><Monitor aria-hidden/>Interface ordinateur</Link></nav>
</section>
<div className={s.stage}>
<div className={s.device}>
<div className={s.screen} ref={screen}>
<div className={s.status} aria-hidden><span className={s.island}/></div>
<iframe ref={frame} className={s.iframe} src={'/m/admin?tab='+first} title="Espace admin de Sentinel" onLoad={synced}/>
<div className={s.home} aria-hidden><span/></div>
<div className={s.loader} data-on={loading} aria-hidden={!loading}><Logo size={44} mode="busy"/><span>Ouverture de l’app…</span></div>
</div>
</div>
<p className={s.caption}>Espace admin · Paris et Lyon · application réelle, cliquable</p>
</div>
</div>}
