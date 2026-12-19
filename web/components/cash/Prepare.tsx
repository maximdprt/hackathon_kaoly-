'use client'
import {useRouter} from 'next/navigation'
import {useState} from 'react'
import {FileText,LoaderCircle} from 'lucide-react'
import {useAgent,post} from '@/lib/service'
/** Lance l'agent devis (POST /api/agents/run) puis rafraîchit la liste. */
export default function Prepare({site}:{site:string|null}){
const router=useRouter(),ready=useAgent('run'),[busy,wait]=useState(false),[message,set]=useState('')
if(!ready)return null
return <div className="flex flex-wrap items-center gap-3"><small role="status" aria-live="polite">{message}</small><button className="ai" disabled={busy} onClick={async()=>{wait(true);set('');try{const r=await post('run',{site,agents:['devis'],limit:20});set((r.created??0)+' devis préparés');router.refresh()}catch{set('Préparation indisponible. Réessayez.')}finally{wait(false)}}}>{busy?<LoaderCircle size={16} className="animate-spin motion-reduce:animate-none"/>:<FileText size={15}/>}{busy?'Préparation…':'Préparer les devis'}</button></div>}
