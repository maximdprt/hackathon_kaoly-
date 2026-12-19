'use client'
import {useEffect,useRef} from 'react'

// Progression du défilement dans une section haute : 0 quand son haut touche le haut de l'écran, 1 quand son bas touche le bas.
// Écrite dans la variable CSS --p de la section (le CSS en dérive tout) et passée à onChange pour les compteurs.
// Avec prefers-reduced-motion, la progression vaut 1 d'emblée : l'état final s'affiche.
export function useScrollProgress<T extends HTMLElement>(onChange?:(p:number)=>void){
  const ref=useRef<T>(null),cb=useRef(onChange)
  cb.current=onChange
  useEffect(()=>{
    const el=ref.current;if(!el)return
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.style.setProperty('--p','1');cb.current?.(1);return}
    let frame=0,last=-1
    const update=()=>{
      frame=0
      const r=el.getBoundingClientRect(),run=r.height-innerHeight,p=run>0?Math.min(1,Math.max(0,-r.top/run)):1
      if(Math.abs(p-last)<.0005)return
      last=p;el.style.setProperty('--p',p.toFixed(4));cb.current?.(p)
    }
    const queue=()=>{if(!frame)frame=requestAnimationFrame(update)}
    update()
    addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue)
    return()=>{removeEventListener('scroll',queue);removeEventListener('resize',queue);cancelAnimationFrame(frame)}
  },[])
  return ref
}

// Avancement (0 → 1) d'une étape qui occupe [from, to] de la progression totale.
export const phase=(p:number,from:number,to:number)=>Math.min(1,Math.max(0,(p-from)/(to-from)))
