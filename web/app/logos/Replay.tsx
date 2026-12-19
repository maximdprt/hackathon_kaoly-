'use client'
import {useState} from 'react'
import {RotateCcw} from 'lucide-react'
import Logo,{type LogoVariant} from '@/components/Logo'
// Rejoue l'animation de chargement (remonte le logo)
export default function Replay({variant}:{variant:LogoVariant}){
  const [k,set]=useState(0)
  return <div className="grid justify-items-center gap-3">
    <Logo key={k} variant={variant} size={64} mode="draw"/>
    <button onClick={()=>set(k+1)} className="min-h-0! py-1.5! text-[13px]!"><RotateCcw size={14}/>Rejouer</button>
  </div>
}
