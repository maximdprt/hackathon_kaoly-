'use client'
import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowRight,Mic,ShieldCheck,FileOutput,CircleCheck,Truck,Building2,LayoutDashboard,Check,Clock} from 'lucide-react'
import {VARIANTS} from '../Logo'
import {useScrollProgress,phase} from '@/lib/useScrollProgress'
import {euro,n} from '@/lib/format'
import s from './story.module.css'

type Demo={tech:string,client:string,machine:string,text:string,panne:string,pieces:string[],minutes:number,invoice:number|null,warranty:{brand:string,amount:number,parts:string[]}|null}
type Props={unbilled:{count:number,lyon:number,amount:number},demo:Demo}
const vars=(v:Record<string,number|string>)=>v as React.CSSProperties
const duration=(m:number)=>m<60?n(m)+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')

// Récit à faire défiler (/histoire). Trois scènes, chacune dans une section haute dont l'écran reste collé :
// le défilement fait avancer l'animation (--p de 0 à 1), il ne la déclenche pas.
export default function Story({unbilled,demo}:Props){
  return <div className={s.page}>
    <a className={s.brand} href="/"><span>Sentinel</span></a>
    <LogoScene/>
    <DotsScene {...unbilled}/>
    <BonScene d={demo}/>
    <section className={s.end}>
      <h2>Chez Brévane, une intervention se termine quand elle est prête à être facturée.</h2>
      <p>Tout ce qui précède a été calculé sur la vraie base Brévane, au 1<sup>er</sup> décembre 2026.</p>
      <div className={s.ctas}>
        <a className={s.cta} href="/demo">Voir la démo en direct <ArrowRight/></a>
        <a className={s.ghost} href="/pitch">Le pitch</a>
        <a className={s.ghost} href="/">Le cockpit de Marion</a>
      </div>
    </section>
  </div>
}

// 1 · Le logo se trace avec le défilement : la boucle de Lyon, puis celle de Paris, puis le croisement qui les relie.
// Moment (0 → 1) où le tracé atteint chaque point, dans l'ordre gauche puis droite (mêmes valeurs que Logo.tsx).
const REACH=[.59,.75,.91,.089,.25,.41]
function LogoScene(){
  const ref=useScrollProgress<HTMLElement>(),v=VARIANTS[1],nodes=[...v.left,...v.right]
  return <section ref={ref} className={s.track+' '+s.logoTrack} aria-label="Deux agences, un seul système">
    <div className={s.sticky}>
      <p className={s.kicker}>Brévane Froid & Cuisine · Paris et Lyon</p>
      <div className={s.mark}>
        <span className={s.city} style={vars({'--at':.9})}>Paris</span>
        <svg viewBox={v.vb.join(' ')} aria-hidden>
          <defs><linearGradient id="story-loop" gradientUnits="userSpaceOnUse" x1="8" y1="32" x2="120" y2="32">
            <stop offset="0" style={{stopColor:'var(--ink)'}}/><stop offset=".45" style={{stopColor:'var(--slate)'}}/><stop offset="1" style={{stopColor:'var(--ai)'}}/>
          </linearGradient></defs>
          <path d={v.loop} fill="none" stroke="url(#story-loop)" strokeWidth={v.width} strokeLinejoin="round" pathLength={1} className={s.loop}/>
          <path d={v.halo[0]} strokeWidth={v.halo[1]} className={s.over+' '+s.halo}/>
          <path d={v.over} stroke="url(#story-loop)" strokeWidth={v.width} className={s.over}/>
          {nodes.map(([cx,cy,r],i)=><circle key={i} cx={cx} cy={cy} r={r} strokeWidth={r*.64} className={s.node+(i<v.left.length?'':' '+s.ai)} style={vars({'--at':REACH[i]})}/>)}
        </svg>
        <span className={s.city+' '+s.lyon} style={vars({'--at':.4})}>Lyon</span>
      </div>
      <h1 className={s.swap}>
        <span className={s.before}>Deux agences. Deux CRM. Deux facturations.</span>
        <span className={s.after}>Un seul système, préparé par des agents IA.</span>
      </h1>
      <p className={s.hint}><ArrowDown/>Faites défiler</p>
    </div>
  </section>
}

// 2 · Chaque point est une intervention terminée jamais facturée. Ils apparaissent, puis l'Agent Facturation les prépare (cyan).
// Préparée n'est pas encaissée : aucun point ne passe au vert.
function DotsScene({count,lyon,amount}:Props['unbilled']){
  const canvas=useRef<HTMLCanvasElement>(null),progress=useRef(0),paint=useRef(()=>{})
  const [p,set]=useState(0)
  const ref=useScrollProgress<HTMLElement>(x=>{progress.current=x;set(x);paint.current()})
  const shown=Math.round(count*phase(p,.04,.42)),prepared=Math.round(count*phase(p,.52,.9))

  useEffect(()=>{
    const el=canvas.current,ctx=el?.getContext('2d');if(!el||!ctx||!count)return
    // Ordre d'apparition dispersé (les oublis arrivent partout), toujours le même d'une visite à l'autre.
    const order=Array.from({length:count},(_,i)=>i);let seed=7
    for(let i=count-1;i>0;i--){seed=(seed*16807)%2147483647;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]]}
    const rank=new Int32Array(count);order.forEach((k,r)=>{rank[k]=r})
    const style=getComputedStyle(el),slate=style.getPropertyValue('--slate').trim(),ai=style.getPropertyValue('--ai').trim()
    let cols=0,cell=0,ox=0,oy=0
    const layout=()=>{
      const dpr=devicePixelRatio||1,w=el.clientWidth,h=el.clientHeight
      el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)
      cols=Math.max(1,Math.ceil(Math.sqrt(count*w/h)));const rows=Math.ceil(count/cols)
      cell=Math.min(w/cols,h/rows);ox=(w-cell*cols)/2;oy=(h-cell*rows)/2
    }
    paint.current=()=>{
      const x=progress.current,seen=count*phase(x,.04,.42),done=count*phase(x,.52,.9),rad=cell*.32
      ctx.clearRect(0,0,el.width,el.height)
      for(const [color,test] of [[slate,(i:number)=>i>=done],[ai,(i:number)=>i<done]] as const){
        ctx.fillStyle=color;ctx.beginPath()
        for(let i=0;i<count;i++){
          if(rank[i]>=seen||!test(i))continue
          const cx=ox+(i%cols+.5)*cell,cy=oy+(Math.floor(i/cols)+.5)*cell
          ctx.moveTo(cx+rad,cy);ctx.arc(cx,cy,rad,0,Math.PI*2)
        }
        ctx.fill()
      }
    }
    const resize=()=>{layout();paint.current()}
    resize();const ro=new ResizeObserver(resize);ro.observe(el)
    return()=>ro.disconnect()
  },[count])

  return <section ref={ref} className={s.track+' '+s.dotsTrack} aria-label="Les interventions jamais facturées">
    <div className={s.sticky+' '+s.dotsStage}>
      <div className={s.dotsText}>
        <p className={s.kicker}>Le travail déjà fait</p>
        <h2 className={s.big}><b className={s.loss}>{n(shown)}</b> interventions terminées, jamais facturées</h2>
        <p className={s.lead}>{euro(Math.round(amount))} HT estimés sur la grille 2026, dont {n(lyon)} à Lyon. Chaque point est une intervention.</p>
        <p className={s.aiLine} style={vars({'--at':.5})}><span aria-hidden>✦ </span>Agent Facturation · <b>{n(prepared)}</b> factures préparées</p>
        <p className={s.note} style={vars({'--at':.88})}>Préparées, pas encaissées : chacune attend la validation du bureau.</p>
        <p className="sr-only">{n(count)} interventions terminées jamais facturées, soit {euro(Math.round(amount))} HT estimés. L’Agent Facturation prépare une facture pour chacune ; le bureau valide.</p>
      </div>
      <canvas ref={canvas} className={s.dots} aria-hidden/>
    </div>
  </section>
}

// 3 · La vie d'un bon : dicté dans le camion, rempli par l'agent, facture et garantie préparées, validé au bureau.
function BonScene({d}:{d:Demo}){
  const [p,set]=useState(0),ref=useScrollProgress<HTMLElement>(set)
  const first=d.tech.split(' ')[0]
  const steps=[
    {at:0,icon:Truck,title:`${first} dicte son bon dans le camion`,text:'Elle parle, elle ne tape rien. Pas de bon papier à ressaisir des semaines plus tard.'},
    {at:.2,icon:Mic,ai:true,title:'L’agent remplit le bon',text:`Client, machine, panne, pièces du catalogue et temps passé, tirés de ce qu’elle a dit.`},
    {at:.4,icon:ShieldCheck,ai:true,title:'Garantie et facture préparées',text:[d.warranty&&`Garantie ${d.warranty.brand} détectée : ${euro(d.warranty.amount)} HT à réclamer.`,d.invoice!=null&&`Facture chiffrée sur la grille 2026 : ${euro(d.invoice)} HT.`].filter(Boolean).join(' ')||'Le serveur vérifie la garantie et chiffre la facture.'},
    {at:.58,icon:Building2,title:'Sandrine valide au bureau',text:'Rien ne part sans un humain : Valider, Modifier ou Ignorer.'},
    {at:.8,icon:LayoutDashboard,title:'Facturé le jour même',text:'La facture part le jour de l’intervention, et la garantie est réclamée avant le délai du fabricant.'},
  ]
  const step=steps.reduce((k,x,i)=>p>=x.at?i:k,0)
  const chars=Math.round(d.text.length*phase(p,.02,.17)),validated=p>=.72
  const fields:[string,string][]=[['Client',d.client],['Machine',d.machine],['Panne',d.panne],['Pièces',d.pieces.join(', ')||'Aucune'],['Temps passé',duration(d.minutes)]]

  return <section ref={ref} className={s.track+' '+s.bonTrack} aria-label="La vie d’un bon">
    <div className={s.sticky+' '+s.bonStage} data-step={step}>
      <ol className={s.steps}>
        {steps.map((x,i)=><li key={x.title} className={i===step?s.current:i<step?s.past:undefined} aria-current={i===step?'step':undefined}>
          <span className={s.stepIcon+(x.ai?' '+s.aiIcon:'')}><x.icon/></span>
          <div><b>{x.ai&&<span aria-hidden className={s.spark}>✦ </span>}{x.title}</b><p>{x.text}</p></div>
        </li>)}
      </ol>

      <div className={s.scene} aria-hidden>
        <div className={s.panel+' '+s.phone}>
          <header><Truck/>Camion · {d.tech}</header>
          <div className={s.bubble}><span className={s.mic}><Mic/></span><p>{d.text.slice(0,chars)}{chars<d.text.length&&chars>0&&<i className={s.caret}/>}</p></div>
          <div className={s.bon}>
            <p className={s.aiTag}>✦ Rempli par l’IA</p>
            <dl>{fields.map(([k,val],i)=><div key={k} className={s.field} style={vars({'--at':.21+i*.035})}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
          </div>
          {d.warranty&&<div className={s.flag+' '+s.warranty} style={vars({'--at':.41})}><ShieldCheck/><span><b>Garantie {d.warranty.brand} détectée</b><small>{d.warranty.parts.join(', ')} · {euro(d.warranty.amount)} HT à réclamer</small></span></div>}
          {d.invoice!=null&&<div className={s.flag+' '+s.invoice} style={vars({'--at':.46})}><FileOutput/><span><b>Facture prête · {euro(d.invoice)} HT</b><small>Part au bureau dès que le bon est validé</small></span></div>}
        </div>

        <div className={s.panel+' '+s.desk}>
          <header><Building2/>Bureau · Lyon</header>
          <p className={s.waiting}>En attente du bon de {first}…</p>
          {d.invoice!=null&&<div className={s.card} style={vars({'--at':.6})}>
            <span className={s.fresh}>✦ Nouveau</span>
            <p className={s.agent}>✦ Agent Facturation</p>
            <div className={s.cardRow}><b>Facture {d.client}</b><strong>{euro(d.invoice)} <small>HT</small></strong></div>
            {validated?<p className={s.validated}><CircleCheck/>Validé par Sandrine</p>:<p className={s.actions}><span className={s.validate}><Check/>Valider</span><span className={s.pendingChip}><Clock/>À valider</span></p>}
          </div>}
          {d.warranty&&<div className={s.card} style={vars({'--at':.63})}>
            <span className={s.fresh}>✦ Nouveau</span>
            <p className={s.agent}>✦ Agent Garanties</p>
            <div className={s.cardRow}><b>Réclamer la garantie {d.warranty.brand}</b><strong>{euro(d.warranty.amount)} <small>HT</small></strong></div>
            <p className={s.actions}><span className={s.pendingChip}><Clock/>À valider</span></p>
          </div>}
          {d.invoice!=null&&<div className={s.cockpit} style={vars({'--at':.82})}>
            <LayoutDashboard/><span>Cockpit de Marion<small>Facturé le jour de l’intervention</small></span><strong>+{euro(d.invoice)} HT</strong>
          </div>}
        </div>
      </div>
    </div>
  </section>
}
