'use client'
import Phone from './Phone'
import Decision,{Action} from './Decision'
import {post,useAgent} from '@/lib/service'
import {useRouter} from 'next/navigation'
import {useState,useTransition} from 'react'
import {RotateCcw,ArrowRight,Check,Inbox,LoaderCircle} from 'lucide-react'
import s from './demo.module.css'

export default function Demo({team,example,list,rows}:{team:Action[],example:Action,list:Action[],rows:Action[]}){
  const [ids,track]=useState<string[]>([]),[version,reset]=useState(0),[busy,wait]=useState(false),[error,set]=useState(''),[pending,start]=useTransition()
  const router=useRouter(),ready=useAgent('demo/reset')
  const job=list.find(j=>j.planned_id===example.planned_id)!
  const name=team[0]?.full_name||'la technicienne'
  const history=rows.filter(a=>a.source_table==='bon_vocal'&&a.source_id===job.planned_id&&(!ids.length||ids.includes(String(a.id)))).sort((a,b)=>Number(b.agent==='facturation')-Number(a.agent==='facturation'))
  const received=history.length>0,validated=history.some(a=>a.agent==='facturation'&&a.status==='validee')
  const stage=validated?3:received?2:ids.length?1:0
  const steps=['Bon dicté dans le camion','Reçu au bureau','Facture validée']

  async function replay(){
    wait(true);set('')
    try{await post('demo/reset',{});track([]);reset(x=>x+1);start(()=>router.refresh())}catch{set('La remise à zéro a échoué. Réessayez.')}finally{wait(false)}
  }

  return <>
    <div className={s.head}>
      <div><h1>Du camion au bureau</h1><p>À gauche, le téléphone de {name}. À droite, le bureau de Lyon reçoit le bon, la facture et la garantie à valider.</p></div>
      {ready&&<button className={s.replay} disabled={busy||pending} onClick={replay}>{busy||pending?<LoaderCircle size={14} className="animate-spin"/>:<RotateCcw size={14}/>}Rejouer la démo</button>}
    </div>
    {error&&<p role="alert" className="loss p-3 rounded-lg">{error}</p>}

    <div className={s.grid}>
      <Phone key={version} split initial={list} team={team} example={example} onSent={track}/>

      <section className={s.desk} aria-label="Bureau de Lyon">
        <div className={s.window}>
          <div className={s.winBar}><span><b>Bureau · Lyon</b> · intervention suivie</span><span className={s.live}>En direct</span></div>
          <div className={s.job}>
            <img src="/illustrations/chambre-froide.webp" alt="" width={84} height={84} loading="lazy"/>
            <div><h2>{job.client_name}</h2><p>{[job.equipment_type,job.brand,job.model].filter(Boolean).join(' ')}<br/>{[job.refrigerant,job.under_contract?'Contrat '+job.contract_tier:'Hors contrat',job.city].filter(Boolean).join(' · ')}</p></div>
            <a className={s.link} href={'/clients/'+job.client_id}>Fiche client <ArrowRight size={16}/></a>
          </div>
          <ol className={s.steps}>
            {steps.map((t,i)=><li key={t} className={s.step+(stage>i?' '+s.on:stage===i?' '+s.now:'')}><span className={s.dot}>{stage>i?<Check/>:i+1}</span>{t}</li>)}
          </ol>
        </div>

        <div className={s.title}><h2>Journal du bureau</h2><a className={s.link} href="/agents">Tout le journal <ArrowRight size={16}/></a></div>

        {!received&&<div className={s.wait} aria-live="polite">
          {ids.length?<LoaderCircle className="animate-spin"/>:<Inbox/>}
          <b>{ids.length?'Réception du bon…':'En attente du bon de '+name}</b>
          <p>Sur le téléphone, ouvrez l’intervention puis « Dicter mon bon ». Le texte de Manon est disponible en secours.</p>
          <small>La facture et la réclamation de garantie apparaîtront ici après « Valider le bon ». Rien n’est envoyé au client sans validation.</small>
        </div>}

        {history.map(a=><div key={a.id} className={ids.includes(String(a.id))?s.fresh:undefined}>
          {ids.includes(String(a.id))&&<span className={s.badge}>✦ Nouveau</span>}
          <Decision a={a}/>
        </div>)}

        <div className={s.foot}><a className={s.cta} href="/">Voir le cockpit de Marion <ArrowRight size={16}/></a></div>
      </section>
    </div>
  </>
}
