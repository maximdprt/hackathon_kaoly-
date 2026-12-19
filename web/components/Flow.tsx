'use client'
import NumberFlow from '@number-flow/react'
// Compteur qui défile quand la valeur change (filtre Paris / Lyon / Groupe). Même format que euro() et large().
export function Money({value,large=false}:{value:unknown,large?:boolean}){
  const x=Number(value??0)
  if(large&&x>=1e6)return <NumberFlow value={x/1e6} locales="fr-FR" format={{minimumFractionDigits:2,maximumFractionDigits:2}} suffix=" M€"/>
  const d=Number.isInteger(x)?0:2
  return <NumberFlow value={x} locales="fr-FR" format={{minimumFractionDigits:d,maximumFractionDigits:d}} suffix=" €"/>
}
export function Count({value,digits=0,suffix}:{value:unknown,digits?:number,suffix?:string}){
  return <NumberFlow value={Number(value??0)} locales="fr-FR" format={{minimumFractionDigits:digits,maximumFractionDigits:digits}} suffix={suffix}/>
}
