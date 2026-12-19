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
{key:'jour',title:'Ma journée',Icon:Sun,tab:'jour',job:true,
 benefit:t=>'En ouvrant l’app, '+t.first+' voit sa prochaine intervention en grand : adresse, machine, contrat, pièce, et le contact à appeler. Plus besoin d’appeler le bureau pour savoir où aller.',
 proof:t=>t.pannes>=3?'Alerte sur '+t.client+' : '+plural(t.pannes,'dépannage')+' en 6 mois sur cette machine.':null},
{key:'brief',title:'Le brief audio',Icon:Headphones,tab:'jour',hash:'brief',job:true,
 benefit:t=>'Au volant, '+t.first+' écoute son brief sans toucher l’écran : historique de la machine, garantie, points d’attention. Il arrive en sachant déjà quoi chercher.'},
{key:'bon',title:'Le bon dicté ou photo',Icon:Mic,tab:'bon',job:true,
 benefit:()=>'Il raconte sa visite comme à un collègue ou photographie la plaque : l’IA remplit le bon, la facture, la garantie et chiffre le devis. Plus aucune ressaisie le soir.'},
{key:'pieces',title:'Mes pièces',Icon:Package,tab:'pieces',job:false,
 benefit:()=>'Avant de partir, il sait ce qui manque dans son camion et où le trouver : magasin de l’agence ou camion d’un collègue. Moins de deuxième passage.',
 proof:t=>t.parts?plural(t.missing,'pièce')+' à récupérer sur '+plural(t.parts,'pièce')+' attendue'+(t.parts>1?'s':'')+' cette semaine.':null},
{key:'messages',title:'Les messages automatiques',Icon:Mail,tab:'moi',hash:'messages',job:false,
 benefit:()=>'Le compte rendu part au client par e-mail, la relance du devis est prête à J+2, le client suit l’arrivée en direct. Le bureau valide, le technicien n’écrit rien.',
 proof:t=>t.suivi?plural(t.suivi,'appel')+' « il arrive quand ? » reçus par le bureau '+(t.site==='idf'?'de Paris':'de Lyon')+' en 12 mois.':null},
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
<h1 className={s.title}>L’app que vos techniciens ouvrent vraiment</h1>
<p className={s.lead}>Un technicien n’a pas d’ordinateur. Tout ce dont il a besoin tient dans sa poche, sur les vraies données de Brévane.</p>

{techs.length>1&&<div className={s.who} role="radiogroup" aria-label="Technicien affiché">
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

<div className={s.viewSwitch} role="group" aria-label="Version téléphone">
<button type="button" aria-pressed="true" title="L’app dans un téléphone 2.5D, avec le parcours guidé"><Box aria-hidden/>2.5D</button>
<button type="button" title="L’app complète dans le navigateur" onClick={()=>{setView('full');const l=frame.current?.contentWindow?.location;location.href=l&&l.pathname.startsWith('/m')?l.pathname+l.search+l.hash:urlOf(t,cur)}}><Maximize2 aria-hidden/>Complète</button>
</div>
<nav className={s.links} aria-label="Aller plus loin"><Link href={'/terrain/'+encodeURIComponent(t.id)}><Monitor aria-hidden/>Interface ordinateur de {t.first}</Link></nav>
</section>

<div className={s.stage}>
<div className={s.device}>
<div className={s.screen} ref={screen}>
<div className={s.status} aria-hidden><span className={s.island}/></div>
<iframe ref={frame} className={s.iframe} src={urlOf(techs[startTech]??t,STEPS[start]??STEPS[0])} title={'Application de '+t.name} onLoad={synced}/>
<div className={s.home} aria-hidden><span/></div>
<div className={s.loader} data-on={loading} aria-hidden={!loading}><Logo size={44} mode="busy"/><span>Ouverture de l’app…</span></div>
</div>
</div>
<p className={s.caption}>{t.name} · {siteName(t.site)} · application réelle, cliquable</p>
</div>
</div>}
