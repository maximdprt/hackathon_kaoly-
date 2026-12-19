'use client'
import {useEffect,useRef,useState} from 'react'

// Texte qu'un agent vient de rédiger : il s'écrit sous les yeux avec un curseur cyan, une seule fois.
// Durée bornée (0,7 à 2,4 s) ; un clic affiche tout. Les lecteurs d'écran reçoivent le texte complet,
// et prefers-reduced-motion l'affiche d'un coup.
export default function Typed({text,className,onDone}:{text:string,className?:string,onDone?:()=>void}){
  const [shown,show]=useState(0),frame=useRef(0)
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){show(text.length);return}
    const total=Math.min(2400,Math.max(700,text.length*12)),start=performance.now()
    const tick=(t:number)=>{const k=Math.min(1,(t-start)/total);show(Math.round(text.length*k));if(k<1)frame.current=requestAnimationFrame(tick)}
    show(0);frame.current=requestAnimationFrame(tick)
    return()=>cancelAnimationFrame(frame.current)
  },[text])
  const done=shown>=text.length
  useEffect(()=>{if(done&&text)onDone?.()},[done,text,onDone])
  return <p className={className} onClick={()=>{cancelAnimationFrame(frame.current);show(text.length)}}>
    <span className="sr-only">{text}</span>
    <span aria-hidden>{text.slice(0,shown)}{!done&&<span style={{display:'inline-block',width:2,height:'1em',marginLeft:2,verticalAlign:'-2px',background:'var(--ai)'}}/>}</span>
  </p>
}
