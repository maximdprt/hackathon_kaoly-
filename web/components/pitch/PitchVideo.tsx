'use client'
import {useEffect,useRef} from 'react'
// Film d'ouverture du pitch (60 s) : démarre seul quand la slide s'affiche. Si le navigateur refuse le son
// avant toute interaction, il part sans le son et le présentateur réactive le son dans les contrôles.
export default function PitchVideo({src,poster}:{src:string,poster?:string}){
  const ref=useRef<HTMLVideoElement>(null)
  useEffect(()=>{const el=ref.current;if(!el)return;el.play().catch(()=>{el.muted=true;el.play().catch(()=>{})});return()=>el.pause()},[])
  return <video ref={ref} src={src} poster={poster} controls playsInline preload="auto" style={{width:'100%',height:'100%',objectFit:'contain',background:'#000',borderRadius:'1cqw',minHeight:0,flex:1}}/>
}
