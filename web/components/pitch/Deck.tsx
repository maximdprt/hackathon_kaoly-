'use client'
import {useCallback,useEffect,useState} from 'react'
import {ChevronLeft,ChevronRight,Smartphone} from 'lucide-react'
import s from './pitch.module.css'
import Logo from '../Logo'

export type Slide={title:string,seconds:number,say:string,body:React.ReactNode,sources?:React.ReactNode}

const clock=(t:number)=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')

export default function Deck({slides}:{slides:Slide[]}){
  const [i,setI]=useState(0),[notes,setNotes]=useState(false)
  const last=slides.length-1
  const go=useCallback((k:number)=>setI(Math.max(0,Math.min(last,k))),[last])

  // Reprend la slide indiquée dans l'adresse (#3) et la garde à jour.
  useEffect(()=>{const read=()=>{const k=Number(location.hash.slice(1));if(k>=1&&k<=slides.length)setI(k-1)};read();addEventListener('hashchange',read);return()=>removeEventListener('hashchange',read)},[slides.length])
  useEffect(()=>{history.replaceState(null,'','#'+(i+1))},[i])

  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      if(['ArrowRight','PageDown',' ','Enter'].includes(e.key)){e.preventDefault();go(i+1)}
      else if(['ArrowLeft','PageUp','Backspace'].includes(e.key)){e.preventDefault();go(i-1)}
      else if(e.key==='Home')go(0)
      else if(e.key==='End')go(last)
      else if(e.key==='n'||e.key==='N')setNotes(v=>!v)
      else if(e.key==='f'||e.key==='F'){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()}
    }
    addEventListener('keydown',key);return()=>removeEventListener('keydown',key)
  },[i,go,last])

  const slide=slides[i]
  const before=slides.slice(0,i).reduce((t,x)=>t+x.seconds,0),total=slides.reduce((t,x)=>t+x.seconds,0)

  // Un clic sur la slide avance, sauf sur un lien, un bouton ou un détail.
  const click=(e:React.MouseEvent)=>{if((e.target as HTMLElement).closest('a,button,details,summary'))return;go(i+1)}

  return <div className={s.screen}>
    <p className={s.rotate} aria-hidden><Smartphone/>Tournez le téléphone pour voir le pitch en grand.</p>
    <section className={s.stage} onClick={click} aria-roledescription="présentation" aria-label={`Slide ${i+1} sur ${slides.length} : ${slide.title}`}>
      <div key={i} className={s.slide}>{slide.body}</div>
      <footer className={s.footer} onClick={e=>e.stopPropagation()}>
        <span className={s.brand}><Logo size={18}/>Sentinel</span>
        <span>Chiffres calculés en direct sur la base Brévane · données au 1er décembre 2026</span>
        <nav className={s.dots} aria-label="Slides">{slides.map((x,k)=><button key={k} aria-label={`Aller à la slide ${k+1} : ${x.title}`} aria-current={k===i} onClick={()=>go(k)}/>)}</nav>
        <button className={s.nav} onClick={()=>go(i-1)} disabled={i===0} aria-label="Slide précédente"><ChevronLeft/></button>
        <span className={s.count} aria-live="polite">{i+1} / {slides.length}</span>
        <button className={s.nav} onClick={()=>go(i+1)} disabled={i===last} aria-label="Slide suivante"><ChevronRight/></button>
      </footer>
    </section>
    {notes&&<div role="region" className={s.notes} aria-label="Notes du présentateur">
      <header><b>{slide.title}</b><span>{slide.seconds} s · de {clock(before)} à {clock(before+slide.seconds)} sur {clock(total)}</span><span>N pour masquer</span></header>
      <p>{slide.say}</p>
      {slide.sources&&<details><summary>Requêtes utilisées</summary>{slide.sources}</details>}
    </div>}
  </div>
}
