'use client'
import Phone from './Phone'
import Decision,{Action} from './Decision'
import {post,useAgent} from '@/lib/service'
import {useRouter} from 'next/navigation'
import {useLayoutEffect,useRef,useState,useTransition} from 'react'
import {RotateCcw,ArrowRight,Check,Inbox,LoaderCircle,Sparkles} from 'lucide-react'
import s from './demo.module.css'

// Le bon devient la facture : au moment où le technicien valide son bon, les lignes « Facture prête » et
// « Garantie détectée » du téléphone (data-fly) sont copiées ; quand leurs cartes arrivent au bureau (data-land),
// la copie vole de l'une à l'autre puis s'efface. Les cartes arrivent après un aller-retour serveur, d'où ce vol
// plutôt qu'une View Transition (qui figerait la page pendant l'attente).
type Flight={agent:string,rect:DOMRect,ghost:HTMLElement,at:number}
function fly({rect,ghost}:Flight,target:HTMLElement){
  const to=target.getBoundingClientRect()
  if(to.bottom<0||to.top>innerHeight)return
  Object.assign(ghost.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',margin:'0',zIndex:'200',pointerEvents:'none',boxSizing:'border-box',overflow:'hidden',background:'var(--surface)',borderRadius:'10px',boxShadow:'0 0 0 3px var(--ai-line),var(--shadow-lg)'})
  document.body.appendChild(ghost)
  const duration=700
  target.style.animationDelay=duration*.8+'ms'
  target.animate([{opacity:0},{opacity:0,offset:.75},{opacity:1}],{duration})
  ghost.animate([
    {left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',opacity:1},
    {opacity:1,offset:.75},
    {left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px',opacity:0},
  ],{duration,easing:'cubic-bezier(.2,.8,.2,1)',fill:'forwards'}).finished.finally(()=>ghost.remove())
}

export default function Demo({team,example,list,rows}:{team:Action[],example:Action,list:Action[],rows:Action[]}){
  const [ids,track]=useState<string[]>([]),[version,reset]=useState(0),[busy,wait]=useState(false),[error,set]=useState(''),[pending,start]=useTransition()
  const router=useRouter(),ready=useAgent('demo/reset'),flights=useRef<Flight[]>([])
  const job=list.find(j=>j.planned_id===example.planned_id)!
  const name=team[0]?.full_name||'la technicienne'
  const history=rows.filter(a=>a.source_table==='bon_vocal'&&a.source_id===job.planned_id&&(!ids.length||ids.includes(String(a.id)))).sort((a,b)=>Number(b.agent==='facturation')-Number(a.agent==='facturation'))
  const received=history.length>0,validated=history.some(a=>a.agent==='facturation'&&a.status==='validee')
  const stage=validated?3:received?2:ids.length?1:0
  const steps=['Bon dicté dans le camion','Reçu au bureau','Facture validée']

  function sent(next:string[]){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      flights.current=Array.from(document.querySelectorAll<HTMLElement>('[data-fly]'),el=>{const ghost=el.cloneNode(true) as HTMLElement;ghost.removeAttribute('data-fly');ghost.setAttribute('aria-hidden','true');return {agent:el.dataset.fly!,rect:el.getBoundingClientRect(),ghost,at:Date.now()}})
    track(next)
  }
  useLayoutEffect(()=>{
    flights.current=flights.current.filter(f=>Date.now()-f.at<8000)
    for(const f of flights.current){
      const target=document.querySelector<HTMLElement>(`[data-land="${f.agent}"]`)
      if(target){flights.current=flights.current.filter(x=>x!==f);fly(f,target)}
    }
  })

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
      <Phone key={version} split initial={list} team={team} example={example} onSent={sent}/>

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

        {history.map(a=><div key={a.id} data-land={ids.includes(String(a.id))?a.agent:undefined} className={ids.includes(String(a.id))?s.fresh:undefined}>
          {ids.includes(String(a.id))&&<span className={s.badge}><Sparkles aria-hidden size={12} strokeWidth={1.75} className="mr-1 inline align-[-1px] text-[var(--ai-ink)]!"/>Nouveau</span>}
          <Decision a={a}/>
        </div>)}

        <div className={s.foot}><a className={s.cta} href="/">Voir le cockpit de Marion <ArrowRight size={16}/></a></div>
      </section>
    </div>
  </>
}
