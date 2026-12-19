'use client'
import {useState} from 'react'
import Link from 'next/link'
import {Send} from 'lucide-react'
import {useAgent,post} from '@/lib/service'

// Seul composant client de l'écran : lance l'agent de la campagne, masqué si /api/agents/health ne répond pas ok.
export default function Prepare({agent,site}:{agent:'fgas'|'radar'|'renouvellements',site:string|null}){
const ready=useAgent('run'),[busy,setBusy]=useState(false),[done,setDone]=useState<number|null>(null),[error,setError]=useState('')
if(!ready)return null
const suffix=site?'?site='+site:''
return <div className="flex flex-col gap-2">
<button className="primary w-full !min-h-12 !text-[15px]" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{const r=await post('run',{agents:[agent],limit:20,site});setDone(Number(r.created)||0)}catch{setError('Préparation impossible pour le moment. Réessayez.')}finally{setBusy(false)}}}>
<Send size={17} aria-hidden/>{busy?'Préparation en cours…':'Préparer la campagne'}</button>
<p role="status" className="text-[13px] leading-snug text-[var(--muted)]">
{error?<span className="text-[var(--loss)]">{error}</span>
:done!==null?<>{done===0?'Aucune nouvelle action : la campagne est déjà préparée.':done===1?'1 action préparée.':done.toLocaleString('fr-FR')+' actions préparées.'} <Link href={'/agents'+suffix} className="font-medium">Les valider dans le journal des agents →</Link></>
:'Les courriers sont préparés, rien n’est envoyé sans validation commerciale.'}</p></div>}
