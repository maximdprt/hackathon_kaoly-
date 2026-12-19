'use client'
import {useRouter} from 'next/navigation'
import {useState} from 'react'
import {Play,LoaderCircle} from 'lucide-react'
import {useAgent,post} from '@/lib/service'
export default function Run({site,agent}:{site:string|null,agent?:string}){
const router=useRouter(),ready=useAgent('run'),[busy,wait]=useState(false),[message,set]=useState('')
if(!ready||agent==='bon_vocal')return null
return <div className="flex flex-wrap items-center gap-3"><small role="status" aria-live="polite">{message}</small><button className="primary" disabled={busy} onClick={async()=>{wait(true);set('');try{const r=await post('run',{site,agents:agent?[agent]:undefined,limit:20});set(r.created+' nouvelles actions préparées');router.refresh()}catch{set('Analyse indisponible. Réessayez.')}finally{wait(false)}}}>{busy?<LoaderCircle size={16} className="animate-spin motion-reduce:animate-none"/>:<Play size={15}/>}{busy?'Analyse en cours…':'Lancer une analyse'}</button></div>}
