'use client'
import {useRouter} from 'next/navigation'
import {useState} from 'react'
import {Play,LoaderCircle} from 'lucide-react'
import {useAgent,post} from '@/lib/service'

// Même appel que components/Run.tsx (POST /api/agents/run), limité à l'agent F-gas, libellé métier.
export default function Prepare({site}:{site:string|null}){
const router=useRouter(),ready=useAgent('run'),[busy,wait]=useState(false),[message,set]=useState('')
if(!ready)return null
return <div className="flex flex-wrap items-center gap-3"><button className="ai" disabled={busy} onClick={async()=>{wait(true);set('');try{const r=await post('run',{site,agents:['fgas'],limit:20});set(r.created+' propositions préparées');router.refresh()}catch{set('Préparation indisponible. Réessayez.')}finally{wait(false)}}}>{busy?<LoaderCircle size={16} className="animate-spin motion-reduce:animate-none"/>:<Play size={15}/>}{busy?'Préparation…':'Préparer les propositions'}</button><small role="status" aria-live="polite" className="text-muted">{message}</small></div>}
