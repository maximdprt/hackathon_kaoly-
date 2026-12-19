'use client'
import Phone from './Phone'
import Decision,{Action} from './Decision'
import {post,useAgent} from '@/lib/service'
import {useRouter} from 'next/navigation'
import {useState,useTransition} from 'react'
import {RotateCcw,ArrowRight} from 'lucide-react'
export default function Demo({team,example,list,rows}:{team:Action[],example:Action,list:Action[],rows:Action[]}){
const [ids,track]=useState<string[]>([]),[version,reset]=useState(0),[busy,wait]=useState(false),[error,set]=useState(''),[pending,start]=useTransition()
const router=useRouter(),ready=useAgent('demo/reset')
const job=list.find(j=>j.planned_id===example.planned_id)!
const history=rows.filter(a=>a.source_table==='bon_vocal'&&a.source_id===job.planned_id&&(!ids.length||ids.includes(a.id))).sort((a,b)=>Number(b.agent==='facturation')-Number(a.agent==='facturation'))
async function replay(){
wait(true);set('')
try{await post('demo/reset',{});track([]);reset(x=>x+1);start(()=>router.refresh())}catch{set('La remise à zéro a échoué. Réessayez.')}finally{wait(false)}}
return <><div className="row"><h1>Du camion au bureau</h1>{ready&&<button disabled={busy||pending} onClick={replay}><RotateCcw size={16}/>Rejouer la démo</button>}</div>{error&&<p role="alert">{error}</p>}
<div className="split"><Phone key={version} split initial={list} team={team} example={example} onSent={track}/>
<section className="stack"><div className="card stack"><div className="row"><small>Bureau · Lyon</small><a className="flex items-center gap-2" href={'/clients/'+job.client_id}>Fiche client <ArrowRight size={16}/></a></div>
<h2>{job.client_name}</h2><p>{job.equipment_type} {job.brand} {job.model}<br/>{job.refrigerant} · {job.under_contract?job.contract_tier:'Hors contrat'} · {job.city}</p></div>
<div className="row"><h2>Journal du bureau</h2><a href="/agents">Tout voir ↗</a></div>
{!history.length&&<div className="card stack"><b>{ids.length?'Réception du bon…':'En attente du bon de '+team[0].full_name}</b><p>Ouvrez l’intervention, puis choisissez « Dicter mon bon ». Vous pouvez aussi utiliser le texte de Manon.</p><small>La facture et la garantie apparaîtront ici après validation du bon. Aucun document ne sera envoyé au client.</small></div>}
{history.map(a=><Decision key={a.id} a={a}/>)}<a className="btn" href="/">Voir le cockpit de Marion →</a></section></div></>}