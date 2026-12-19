'use client'
import {Mic,Square,FileText,ShieldCheck,FileOutput,Check,CheckCheck,Pencil,Link2,LoaderCircle,CircleCheck,ClipboardList,Snowflake} from 'lucide-react'
import {useRef,useState,useEffect} from 'react'
import {post,useAgent} from '../lib/service'
import {euro,n,siteName} from '../lib/format'
import {label,OUTCOME,VISIT_TYPE} from '../lib/labels'
import {useRouter} from 'next/navigation'
import s from './phone.module.css'
type Row=Record<string,any>

const example="Celtic Nord, la chambre froide Kalda était à 9 degrés au lieu de 3. Le ventilateur de l’évaporateur était mort, je l’ai remplacé, et j’ai changé le joint de porte qui était déchiré. Une heure vingt sur place. Ça refroidit, c’est réglé. Pas touché au gaz."
// Étapes purement visuelles, affichées pendant l'attente réelle de la réponse de l'agent.
const STEPS=['Je retrouve la machine…','Je cherche les pièces…','Je vérifie la garantie…','Je prépare la facture…']
const BARS=Array.from({length:23},(_,i)=>.35+.6*Math.abs(Math.sin(i*1.7)))
const now=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})
const mmss=(t:number)=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const duration=(m:number)=>m<60?n(m)+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')
const ddmm=(v:unknown)=>{const d=new Date(String(v));return isNaN(+d)?'':d.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})}

export default function Dictation({job,tech,techName,demo,done,onSent}:{job:Row,tech:string,techName?:string,demo:boolean,done:()=>void,onSent?:(ids:string[])=>void}){
  const [text,write]=useState(''),[preview,show]=useState<Row>(),[error,warn]=useState(''),[busy,wait]=useState(false),[sent,send]=useState(false),[live,record]=useState(false),[seconds,tick]=useState(0),[spoken,speak]=useState(0),[step,advance]=useState(0),[asked,ask]=useState(''),[stamp,mark]=useState(''),[answered,answer]=useState('')
  const recognition=useRef<any>(null),end=useRef<HTMLDivElement>(null),router=useRouter(),ready=useAgent('bon'),canConfirm=useAgent('bon/confirm')
  const analysing=busy&&!preview

  useEffect(()=>()=>recognition.current?.abort(),[])
  useEffect(()=>{if(!live)return;const t=setInterval(()=>tick(x=>x+1),1000);return()=>clearInterval(t)},[live])
  useEffect(()=>{if(!analysing){advance(0);return};const t=setInterval(()=>advance(x=>Math.min(x+1,STEPS.length-1)),1700);return()=>clearInterval(t)},[analysing])
  useEffect(()=>{
    const box=end.current?.parentElement;if(!box||!(asked||preview||sent||error))return
    const card=preview&&box.querySelector<HTMLElement>('[data-bon]')
    const top=card?card.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-12:box.scrollHeight
    box.scrollTo({top,behavior:'smooth'})
  },[asked,step,preview,sent,error])

  function dictate(){
    if(live){recognition.current.stop();return}
    const w=window as any,Speech=w.SpeechRecognition||w.webkitSpeechRecognition
    if(!Speech){warn('La dictée est indisponible sur ce navigateur. Écris ton bon ci-dessous.');return}
    const mic=recognition.current=new Speech()
    mic.lang='fr-FR';mic.continuous=true;mic.interimResults=true
    mic.onresult=(e:any)=>write([text,...Array.from(e.results,(x:any)=>x[0].transcript)].join(' ').trim())
    mic.onend=()=>record(false)
    mic.onerror=()=>{record(false);warn('Micro indisponible. Vérifie ton autorisation ou écris ton bon.')}
    try{warn('');tick(0);mic.start();record(true)}catch{mic.onerror()}
  }
  useEffect(()=>{if(!live&&seconds)speak(seconds)},[live,seconds])

  async function submit(){
    wait(true);warn('')
    const ids={planned_id:job.planned_id,technician_id:tech}
    try{
      if(preview){const confirmed=await post('bon/confirm',{result:preview,...ids});send(true);onSent?.(confirmed.actions_creees.map(String));router.refresh()}
      else{ask(text.trim());mark(now());const data=new FormData();Object.entries({...ids,text}).forEach(([k,v])=>data.append(k,v));show(await post('bon',data));answer(now())}
    }catch(e){warn(e instanceof Error&&!(e instanceof TypeError)?e.message:'Connexion interrompue. Réessaie.');if(!preview)ask('')}
    finally{wait(false)}
  }

  const b=preview?.bon,g=preview?.garantie,f=preview?.facture
  const context=<div className={s.context}><span className={s.tile}><Snowflake/></span><span><b>{job.client_name}</b><span className={s.muted}>{[job.equipment_type,job.brand,job.model].filter(Boolean).join(' ')}</span></span></div>
  const mine=asked&&<div className={s.bubbleOut}>
    {spoken>0&&<div className={s.wave} aria-hidden="true">{BARS.map((h,i)=><i key={i} style={{transform:`scaleY(${h})`,background:'white'}}/>)}</div>}
    <p>{asked}</p>
    <div className={s.bubbleFoot}>{spoken>0?'Dicté · '+mmss(spoken):'Écrit'} · {stamp}<CheckCheck/></div>
  </div>

  if(sent)return <div className={s.done} aria-live="polite">
    <span className={s.doneIcon}><CircleCheck/></span>
    <h2 className={s.title}>C’est envoyé au bureau.</h2>
    <p className={s.lead}>Bonne route{techName?', '+techName.split(' ')[0]:''}. Le bureau valide avant tout envoi au client.</p>
    <div className={s.sentList}>
      {f?.a_facturer&&<div><Check/><span><b>Facture prête, envoyée au bureau pour validation</b><br/>{euro(f.montant_ht)} HT</span></div>}
      {g?.eligible&&<div><Check/><span><b>Réclamation de garantie {g.fabricant} préparée</b><br/>{euro(g.montant_eur)} HT à récupérer auprès du fabricant</span></div>}
      <div><Check/><span><b>Bon d’intervention enregistré</b><br/>{label(OUTCOME,b?.resultat)} · {duration(b?.temps_min||0)}</span></div>
    </div>
    <button className={s.primary+' w-full mt-2'} onClick={done}><ClipboardList size={20}/>Mes interventions</button>
  </div>

  return <>
    {context}
    <span className={s.dateSep}>Aujourd’hui</span>
    <div className={s.bubbleIn}>Raconte-moi ta visite : la panne, ce que tu as fait, les pièces et le temps passé. Je remplis le bon pour toi.</div>
    {mine}

    {analysing&&<div className={s.bubbleIn+' '+s.wide} aria-live="polite">
      <div className={s.steps}>
        {STEPS.slice(0,step+1).map((t,i)=><div key={t} className={s.step+(i<step?' '+s.stepDone:'')}>{i<step?<Check/>:<LoaderCircle className={s.spin}/>}{t}</div>)}
      </div>
    </div>}

    {b&&<div data-bon className={s.bubbleIn+' '+s.doc+' '+s.wide}>
      <p>J’ai rempli le bon à partir de ton {spoken>0?'vocal':'message'}.</p>
      <div className={s.docHead}>
        <FileText/>
        <span><b>Bon d’intervention</b><small>{[label(VISIT_TYPE,b.visit_type),siteName(b.site),ddmm(b.visit_date)].filter(Boolean).join(' · ')}</small><span className={s.aiTag}>✦ Rempli par l’IA</span></span>
        <a className={s.src} href={'/source/scheduled_interventions/'+encodeURIComponent(job.planned_id)} target="_blank" rel="noreferrer"><Link2/>Source</a>
      </div>
      <dl className={s.fields}>
        <dt>Client</dt><dd>{b.client_name||job.client_name}</dd>
        <dt>Machine</dt><dd>{b.equipment_label||job.equipment_type}</dd>
        <dt>Panne</dt><dd>{b.panne}</dd>
        <dt>Travail</dt><dd>{b.travail}</dd>
        <dt>Pièces</dt><dd>{b.pieces?.length?b.pieces.map((p:Row,i:number)=><span className={s.part} key={i}>{n(p.quantity)} × {p.label}{p.a_commander?' · à commander':''}<small>Réf. {p.part_ref}</small></span>):'Aucune'}</dd>
        <dt>Temps passé</dt><dd>{duration(b.temps_min)}</dd>
        <dt>Résultat</dt><dd>{label(OUTCOME,b.resultat)}</dd>
        <dt>Fluide</dt><dd>{b.fluide?.manipule?[b.fluide.gaz,b.fluide.kg!=null&&n(b.fluide.kg,2)+' kg'].filter(Boolean).join(' · ')+' · registre à tenir':'Pas de manipulation'}</dd>
      </dl>
      {g?.eligible&&<div className={s.flag+' '+s.warranty}><ShieldCheck/><span><b>Garantie {g.fabricant} détectée</b><small>{g.pieces?.join(', ')} · {euro(g.montant_eur)} HT à réclamer{g.jours_restants!=null?' · '+n(g.jours_restants)+' jours pour envoyer':''}</small></span></div>}
      <div className={s.flag}><FileOutput/><span>
        <b>{f?.a_facturer?'Facture prête · '+euro(f.montant_ht)+' HT':'Rien à facturer'}</b>
        <small>{f?.a_facturer?'Part au bureau pour validation dès que tu valides le bon.':f?.motif}</small>
        {f?.a_facturer&&f.lignes?.length>0&&<span className={s.lines}>{f.lignes.map((l:Row,i:number)=><span key={i} className={s.line}><span>{l.label}</span><b>{euro(l.montant)}</b></span>)}</span>}
      </span></div>
      {preview?.devis?.necessaire&&<div className={s.flag}><ClipboardList/><span><b>Devis à faire</b><small>{preview.devis.motif}</small></span></div>}
      <span className={s.stamp}>{answered}</span>
    </div>}

    {error&&<p role="alert" className={s.alert}>{error}</p>}
    <div ref={end}/>

    {b?<div className={s.dock}>
      {canConfirm&&<button className={s.primary} disabled={busy} onClick={submit}>{busy?<><LoaderCircle className={s.spin}/>Envoi au bureau…</>:<><Check size={22}/>Valider le bon</>}</button>}
      <button className={s.ghost} disabled={busy} onClick={()=>{show(undefined);ask('')}}><Pencil size={18}/>Modifier</button>
    </div>:!analysing&&<>
      <div className={s.micZone}>
        <button className={s.mic+(live?' '+s.live:'')} onClick={dictate} disabled={busy} aria-label={live?'Arrêter la dictée':'Dicter mon bon'} aria-pressed={live}>{live?<Square fill="white"/>:<Mic/>}</button>
        <div className={s.wave+(live?' '+s.on:'')} aria-hidden="true">{BARS.map((h,i)=><i key={i} style={{['--h' as any]:h,animationDelay:(i%7)*-.13+'s'}}/>)}</div>
        <p className={s.micLabel} aria-live="polite">{live?<>Je t’écoute… <span>{mmss(seconds)}</span></>:text?'Appuie pour compléter':'Appuie pour dicter'}</p>
      </div>
      <label className={s.compose}>Ou écris-le ici
        <textarea rows={4} disabled={live||busy} value={text} onChange={e=>write(e.target.value)} placeholder="La panne, ce que tu as fait, les pièces et le temps passé…"/>
      </label>
      {demo&&!text&&<button className={s.quiet} disabled={live||busy} onClick={()=>write(example)}>Utiliser le texte de Manon</button>}
      <div className={s.dock}>
        {ready?<button disabled={busy||live||!text.trim()} className={s.primary+' '+s.aiBtn} onClick={submit}>Préparer mon bon</button>:<p className={s.muted}>La préparation automatique est momentanément indisponible.</p>}
      </div>
    </>}
  </>
}
