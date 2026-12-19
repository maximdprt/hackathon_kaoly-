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
<button className="primary w-full !min-h-12 !text-[15px]" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{const r=await post('run',{agents:[agent],limit:20,site});setDone(Number(r.created)||0)}catch{setError('Unable to prepare right now. Please try again.')}finally{setBusy(false)}}}>
<Send size={17} aria-hidden/>{busy?'Preparing…':'Prepare campaign'}</button>
<p role="status" className="text-[13px] leading-snug text-[var(--muted)]">
{error?<span className="text-[var(--loss)]">{error}</span>
:done!==null?<>{done===0?'No new actions: the campaign is already prepared.':done===1?'1 action prepared.':done.toLocaleString('en-GB')+' actions prepared.'} <Link href={'/agents'+suffix} className="font-medium">Approve them in the agent log →</Link></>
:'Letters are prepared; nothing is sent without sales approval.'}</p></div>}
