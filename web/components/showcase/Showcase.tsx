'use client'
import {useEffect,useRef,useState} from 'react'
import Link from 'next/link'
import {Sun,Headphones,Mic,Package,Mail,Smartphone,LayoutDashboard,Box,Maximize2,Monitor} from 'lucide-react'
import {setView} from '@/lib/space'
import Logo from '../Logo'
import {n,siteName} from '@/lib/format'
import type {ShowTech} from '@/lib/queries/showcase'
import s from './showcase.module.css'

type Step={key:string,title:string,Icon:typeof Sun,tab:string,hash?:string,job:boolean,benefit:(t:ShowTech)=>string,proof?:(t:ShowTech)=>string|null}
const plural=(v:number,w:string)=>n(v)+' '+w+(v>1?'s':'')
// Cinq étapes : chacune pilote l'app dans le téléphone (onglet, intervention) et dit ce que le technicien y gagne.
const STEPS:Step[]=[
{key:'jour',title:'My day',Icon:Sun,tab:'jour',job:true,
 benefit:t=>'On opening the app, '+t.first+' sees the next job up front: address, machine, contract, part, and who to call. No more calling the office to know where to go.',
 proof:t=>t.pannes>=3?'Alert on '+t.client+': '+plural(t.pannes,'breakdown call')+' in 6 months on this machine.':null},
{key:'brief',title:'The audio brief',Icon:Headphones,tab:'jour',hash:'brief',job:true,
 benefit:t=>'At the wheel, '+t.first+' listens to the brief without touching the screen: machine history, warranty, things to watch. They arrive already knowing what to look for.'},
{key:'bon',title:'Dictated or photo job sheet',Icon:Mic,tab:'bon',job:true,
 benefit:()=>'They describe the visit as they would to a colleague, or photograph the rating plate: AI fills in the job sheet, invoice and warranty and prices the quote. No more re-typing in the evening.'},
{key:'pieces',title:'My parts',Icon:Package,tab:'pieces',job:false,
 benefit:()=>'Before leaving, they know what is missing from the van and where to find it: the branch store or a colleague’s van. Fewer return visits.',
 proof:t=>t.parts?plural(t.missing,'part')+' to pick up out of '+plural(t.parts,'part')+' expected this week.':null},
{key:'messages',title:'Automatic messages',Icon:Mail,tab:'moi',hash:'messages',job:false,
 benefit:()=>'The report goes to the customer by email, the quote follow-up is ready at D+2, and the customer tracks the arrival live. The office approves; the technician writes nothing.',
 proof:t=>t.suivi?plural(t.suivi,'“when will they arrive?” call')+' received by the '+(t.site==='idf'?'Paris':'Lyon')+' office in 12 months.':null},
]
const urlOf=(t:ShowTech,st:Step)=>'/m/tech/'+encodeURIComponent(t.id)+'?tab='+st.tab+'&day='+t.day+(st.job?'&job='+encodeURIComponent(t.planned_id):'')+(st.hash?'#'+st.hash:'')

// start / startTech : lien direct vers une étape (?etape=3&tech=E106), utile pour la vidéo et les captures

export default function Showcase({techs,start=0,startTech=0}:{techs:ShowTech[],start?:number,startTech?:number}){
const [who,setWho]=useState(startTech),[step,setStep]=useState(start),[loading,setLoading]=useState(true)
const frame=useRef<HTMLIFrameElement>(null),screen=useRef<HTMLDivElement>(null)
// L'app est rendue à la largeur d'un vrai téléphone (390 px) puis réduite pour tenir dans le cadre : même mise en page qu'en vrai.
useEffect(()=>{const el=screen.current;if(!el)return
 const fit=()=>{const k=el.clientWidth/390;el.style.setProperty('--k',String(k));el.style.setProperty('--ih',(el.clientHeight-34-22)/k+'px')}
 fit();const o=new ResizeObserver(fit);o.observe(el);return()=>o.disconnect()},[])
const t=techs[who]
// Sur téléphone, la vitrine n'a pas de sens : on ouvre directement l'app.
useEffect(()=>{setView('25d')},[])
// L'iframe a pu finir de charger avant l'hydratation : on rattrape l'événement manqué.
useEffect(()=>{const d=frame.current?.contentDocument;if(d&&d.readyState==='complete'&&d.location.href!=='about:blank')synced()},[])
function go(i:number,w=who){setStep(i);setWho(w);const next=urlOf(techs[w],STEPS[i]),f=frame.current
 if(!f)return
 const cur=f.contentWindow?.location,same=cur&&cur.pathname+cur.search===next.split('#')[0]
 // Même page, autre ancre : on fait défiler sans recharger ; sinon on navigue (le chargement s'affiche).
 if(same){reveal(STEPS[i].hash,true)}
 else{setLoading(true);f.src=next}}
// Si l'on navigue dans l'app elle-même, l'étape suit l'onglet ouvert.
function synced(){setLoading(false);const l=frame.current?.contentWindow?.location;if(!l)return
 const tab=new URLSearchParams(l.search).get('tab')||'jour',i=STEPS.findIndex(x=>x.tab===tab&&(x.hash?l.hash==='#'+x.hash:!l.hash))
 if(i>=0)setStep(i);else{const k=STEPS.findIndex(x=>x.tab===tab);if(k>=0)setStep(k)}
 if(l.hash)reveal(l.hash.slice(1))}
// Fait défiler la zone de contenu de l'app jusqu'à l'ancre (brief, messages), après le rendu ; sans ancre, revient en haut.
function reveal(id?:string,smooth=false){const at=()=>{const d=frame.current?.contentDocument,box=d?.querySelector<HTMLElement>('[data-mobile-app] main');if(!d||!box)return
 const el=id?d.getElementById(id):null,top=el?el.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-12:0
 box.scrollTo({top,behavior:smooth?'smooth':'instant'})}
 if(smooth){at();return};[0,250,700].forEach(t=>setTimeout(at,t))}
if(!t)return null
const cur=STEPS[step],proof=cur.proof?.(t)

return <div className={s.wrap}>
<section className={s.side}>
<header className={s.brand}><Logo size={30} site={t.site==='lyon'?'lyon':'idf'}/><span>BRÉVANE <small style={{fontSize:'.55em',color:'var(--ai-ink)'}}>Sentinel</small></span></header>
<h1 className={s.title}>The app your technicians actually open</h1>
<p className={s.lead}>A technician has no computer. Everything they need fits in their pocket, on Brévane’s real data.</p>

{techs.length>1&&<div className={s.who} role="radiogroup" aria-label="Technician shown">
{techs.map((x,i)=><button key={x.id} type="button" role="radio" aria-checked={i===who} onClick={()=>go(step,i)}>
<b>{x.first}</b><small>{siteName(x.site)}</small></button>)}
</div>}

<ol className={s.steps}>
{STEPS.map((st,i)=><li key={st.key}>
<button type="button" className={s.step} aria-current={i===step?'step':undefined} onClick={()=>go(i)}>
<span className={s.num} aria-hidden>{i+1}</span>
<span className={s.stepText}><b><st.Icon aria-hidden/>{st.title}</b>
<span className={s.benefit}>{st.benefit(t)}</span>
{i===step&&proof&&<small className={s.proof}>{proof}</small>}</span>
</button></li>)}
</ol>

<div className={s.viewSwitch} role="group" aria-label="Phone view">
<button type="button" aria-pressed="true" title="The app in a 2.5D phone, with the guided tour"><Box aria-hidden/>2.5D</button>
<button type="button" title="The full app in the browser" onClick={()=>{setView('full');const l=frame.current?.contentWindow?.location;location.href=l&&l.pathname.startsWith('/m')?l.pathname+l.search+l.hash:urlOf(t,cur)}}><Maximize2 aria-hidden/>Full</button>
</div>
<nav className={s.links} aria-label="Go further"><Link href={'/terrain/'+encodeURIComponent(t.id)}><Monitor aria-hidden/>{t.first}’s desktop view</Link></nav>
</section>

<div className={s.stage}>
<div className={s.device}>
<div className={s.screen} ref={screen}>
<div className={s.status} aria-hidden><span className={s.island}/></div>
<iframe ref={frame} className={s.iframe} src={urlOf(techs[startTech]??t,STEPS[start]??STEPS[0])} title={t.name+'’s app'} onLoad={synced}/>
<div className={s.home} aria-hidden><span/></div>
<div className={s.loader} data-on={loading} aria-hidden={!loading}><Logo size={44} mode="busy"/><span>Opening the app…</span></div>
</div>
</div>
<p className={s.caption}>{t.name} · {siteName(t.site)} · real, clickable app</p>
</div>
</div>}
