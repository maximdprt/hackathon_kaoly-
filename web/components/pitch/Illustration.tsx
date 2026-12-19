'use client'
import {useEffect,useRef,useState} from 'react'
// Affiche l'illustration si le fichier existe dans public/illustrations, sinon rien (la slide reste complète).
export default function Illustration({src,alt,className}:{src:string,alt:string,className?:string}){
  const [ok,set]=useState(true),ref=useRef<HTMLImageElement>(null)
  // L'erreur peut arriver avant l'hydratation : on vérifie aussi au montage.
  useEffect(()=>{const img=ref.current;if(img&&img.complete&&img.naturalWidth===0)set(false)},[])
  // eslint-disable-next-line @next/next/no-img-element
  return ok?<img ref={ref} src={src} alt={alt} className={className} onError={()=>set(false)}/>:null
}
