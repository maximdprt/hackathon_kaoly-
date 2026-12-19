'use client'
import {useRouter} from 'next/navigation'
import {useState} from 'react'
import {useAgent,post} from '@/lib/service'
export default function Run({site,agent}:{site:string|null,agent?:string}){
const router=useRouter(),ready=useAgent('run'),[busy,wait]=useState(false),[message,set]=useState('')
if(!ready||agent==='bon_vocal')return null
return <div className="row"><small role="status">{message}</small><button className="primary" disabled={busy} onClick={async()=>{wait(true);try{const r=await post('run',{site,agents:agent?[agent]:undefined,limit:20});set(r.created+' nouvelles actions');router.refresh()}catch{set('Analyse indisponible. Réessayez.')}finally{wait(false)}}}>{busy?'Analyse en cours…':'Lancer une analyse'}</button></div>}