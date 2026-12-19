'use client'
import {useEffect,useRef,useState} from 'react'
import {ArrowDown,ArrowRight,Mic,ShieldCheck,FileOutput,CircleCheck,Truck,Building2,LayoutDashboard,Check,Clock} from 'lucide-react'
import {TRACES} from '../logo-traces'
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
    <a className={s.brand} href="/"><span>Brévane Sentinel</span></a>
    <LogoScene/>
    <DotsScene {...unbilled}/>
    <BonScene d={demo}/>
    <section className={s.end}>
      <h2>At Brévane, a job is finished when it is ready to invoice.</h2>
      <p>Everything above was calculated on Brévane’s real database, as of 1 December 2026.</p>
      <div className={s.ctas}>
        <a className={s.cta} href="/demo">See the live demo <ArrowRight/></a>
        <a className={s.ghost} href="/pitch">The pitch</a>
        <a className={s.ghost} href="/">Marion’s cockpit</a>
      </div>
    </section>
  </div>
}

// 1 · Le logo (version 2, celle du produit) se trace avec le défilement : un masque suit la ligne médiane de la boucle,
// la boucle de Lyon d'abord, puis celle de Paris. Repères dans logo-traces.ts, forme injectée par <LogoSprite/> (layout).
const T=TRACES[2],mid=T.vb[2]/2
const reached=(left:boolean)=>Math.max(...T.nodes.filter(([x])=>(x<mid)===left).map(x=>x[3]))
function LogoScene(){
  const ref=useScrollProgress<HTMLElement>()
  return <section ref={ref} className={s.track+' '+s.logoTrack} aria-label="Two branches, one system">
    <div className={s.sticky}>
      <p className={s.kicker}>Brévane Froid & Cuisine · Paris and Lyon</p>
      <div className={s.mark}>
        <span className={s.city} style={vars({'--at':reached(true)})}>Paris</span>
        <svg viewBox={T.vb.join(' ')} aria-hidden>
          <defs><mask id="story-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width={T.vb[2]} height={T.vb[3]}>
            <path d={T.center} fill="none" stroke="#fff" strokeWidth={T.band} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className={s.loop}/>
          </mask></defs>
          <use href="#sl2-shape" mask="url(#story-reveal)"/>
        </svg>
        <span className={s.city+' '+s.lyon} style={vars({'--at':reached(false)})}>Lyon</span>
      </div>
      <h1 className={s.swap}>
        <span className={s.before}>Two branches. Two CRMs. Two billing systems.</span>
        <span className={s.after}>One system, prepared by AI agents.</span>
      </h1>
      <p className={s.hint}><ArrowDown/>Scroll down</p>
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

  return <section ref={ref} className={s.track+' '+s.dotsTrack} aria-label="Jobs never invoiced">
    <div className={s.sticky+' '+s.dotsStage}>
      <div className={s.dotsText}>
        <p className={s.kicker}>Work already done</p>
        <h2 className={s.big}><b className={s.loss}>{n(shown)}</b> completed jobs, never invoiced</h2>
        <p className={s.lead}>{euro(Math.round(amount))} excl. VAT estimated on the 2026 price list, including {n(lyon)} in Lyon. Each dot is one job.</p>
        <p className={s.aiLine} style={vars({'--at':.5})}><span aria-hidden>✦ </span>Billing Agent · <b>{n(prepared)}</b> invoices prepared</p>
        <p className={s.note} style={vars({'--at':.88})}>Prepared, not collected: each one waits for office approval.</p>
        <p className="sr-only">{n(count)} completed jobs never invoiced, worth an estimated {euro(Math.round(amount))} excl. VAT. The Billing Agent prepares an invoice for each; the office approves.</p>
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
    {at:0,icon:Truck,title:`${first} dictates the job sheet in the van`,text:'She talks, she types nothing. No paper sheet to re-enter weeks later.'},
    {at:.2,icon:Mic,ai:true,title:'The agent fills in the sheet',text:`Customer, machine, fault, catalogue parts and time spent, taken from what she said.`},
    {at:.4,icon:ShieldCheck,ai:true,title:'Warranty and invoice prepared',text:[d.warranty&&`${d.warranty.brand} warranty detected: ${euro(d.warranty.amount)} excl. VAT to claim.`,d.invoice!=null&&`Invoice priced on the 2026 list: ${euro(d.invoice)} excl. VAT.`].filter(Boolean).join(' ')||'The server checks the warranty and prices the invoice.'},
    {at:.58,icon:Building2,title:'Sandrine approves at the office',text:'Nothing goes out without a human: Approve, Edit or Ignore.'},
    {at:.8,icon:LayoutDashboard,title:'Invoiced the same day',text:'The invoice goes out on the day of the job, and the warranty is claimed before the manufacturer’s deadline.'},
  ]
  const step=steps.reduce((k,x,i)=>p>=x.at?i:k,0)
  const chars=Math.round(d.text.length*phase(p,.02,.17)),validated=p>=.72
  const fields:[string,string][]=[['Customer',d.client],['Machine',d.machine],['Fault',d.panne],['Parts',d.pieces.join(', ')||'None'],['Time spent',duration(d.minutes)]]

  return <section ref={ref} className={s.track+' '+s.bonTrack} aria-label="The life of a job sheet">
    <div className={s.sticky+' '+s.bonStage} data-step={step}>
      <ol className={s.steps}>
        {steps.map((x,i)=><li key={x.title} className={i===step?s.current:i<step?s.past:undefined} aria-current={i===step?'step':undefined}>
          <span className={s.stepIcon+(x.ai?' '+s.aiIcon:'')}><x.icon/></span>
          <div><b>{x.ai&&<span aria-hidden className={s.spark}>✦ </span>}{x.title}</b><p>{x.text}</p></div>
        </li>)}
      </ol>

      <div className={s.scene} aria-hidden>
        <div className={s.panel+' '+s.phone}>
          <header><Truck/>Van · {d.tech}</header>
          <div className={s.bubble}><span className={s.mic}><Mic/></span><p>{d.text.slice(0,chars)}{chars<d.text.length&&chars>0&&<i className={s.caret}/>}</p></div>
          <div className={s.bon}>
            <p className={s.aiTag}>✦ Filled in by AI</p>
            <dl>{fields.map(([k,val],i)=><div key={k} className={s.field} style={vars({'--at':.21+i*.035})}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
          </div>
          {d.warranty&&<div className={s.flag+' '+s.warranty} style={vars({'--at':.41})}><ShieldCheck/><span><b>{d.warranty.brand} warranty detected</b><small>{d.warranty.parts.join(', ')} · {euro(d.warranty.amount)} excl. VAT to claim</small></span></div>}
          {d.invoice!=null&&<div className={s.flag+' '+s.invoice} style={vars({'--at':.46})}><FileOutput/><span><b>Invoice ready · {euro(d.invoice)} excl. VAT</b><small>Sent to the office as soon as the sheet is approved</small></span></div>}
        </div>

        <div className={s.panel+' '+s.desk}>
          <header><Building2/>Office · Lyon</header>
          <p className={s.waiting}>Waiting for {first}’s job sheet…</p>
          {d.invoice!=null&&<div className={s.card} style={vars({'--at':.6})}>
            <span className={s.fresh}>✦ New</span>
            <p className={s.agent}>✦ Billing Agent</p>
            <div className={s.cardRow}><b>Invoice {d.client}</b><strong>{euro(d.invoice)} <small>excl. VAT</small></strong></div>
            {validated?<p className={s.validated}><CircleCheck/>Approved by Sandrine</p>:<p className={s.actions}><span className={s.validate}><Check/>Approve</span><span className={s.pendingChip}><Clock/>To approve</span></p>}
          </div>}
          {d.warranty&&<div className={s.card} style={vars({'--at':.63})}>
            <span className={s.fresh}>✦ New</span>
            <p className={s.agent}>✦ Warranty Agent</p>
            <div className={s.cardRow}><b>Claim the {d.warranty.brand} warranty</b><strong>{euro(d.warranty.amount)} <small>excl. VAT</small></strong></div>
            <p className={s.actions}><span className={s.pendingChip}><Clock/>To approve</span></p>
          </div>}
          {d.invoice!=null&&<div className={s.cockpit} style={vars({'--at':.82})}>
            <LayoutDashboard/><span>Marion’s cockpit<small>Invoiced on the day of the job</small></span><strong>+{euro(d.invoice)} excl. VAT</strong>
          </div>}
        </div>
      </div>
    </div>
  </section>
}
