'use client'
import {Mic,Square,FileText,ShieldCheck,FileOutput,Check,CheckCheck,Pencil,Link2,LoaderCircle,CircleCheck,ClipboardList,Snowflake,Camera,X,Copy,ScanLine,TriangleAlert,Gauge,Mail,BellRing,Calculator} from 'lucide-react'
import {useRef,useState,useEffect} from 'react'
import {post,useAgent} from '../lib/service'
import {euro,n,siteName} from '../lib/format'
import {label,OUTCOME,VISIT_TYPE} from '../lib/labels'
import {useRouter} from 'next/navigation'
import s from './phone.module.css'
import {DEMO_TEXT as example} from '../lib/demo'
type Row=Record<string,any>

// Étapes purement visuelles, affichées pendant l'attente réelle de la réponse de l'agent.
const STEPS=['Je retrouve la machine…','Je cherche les pièces…','Je vérifie la garantie…','Je prépare la facture…']
// Arrondi : même valeur au rendu serveur et client (sinon écart d'hydratation)
const BARS=Array.from({length:23},(_,i)=>Math.round((.35+.6*Math.abs(Math.sin(i*1.7)))*1000)/1000)
const now=()=>new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})
const mmss=(t:number)=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
const duration=(m:number)=>m<60?n(m)+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')
// Photo : redimensionnée à 1280 px max et compressée en JPEG (≤ 1,5 Mo) avant envoi.
const MAX_SIDE=1280,MAX_BYTES=1.5*1024*1024
async function compress(file:File):Promise<Blob>{
  const url=URL.createObjectURL(file)
  try{
    const img=await new Promise<HTMLImageElement>((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=url})
    const k=Math.min(1,MAX_SIDE/Math.max(img.naturalWidth,img.naturalHeight))
    const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k)
    c.getContext('2d')!.drawImage(img,0,0,c.width,c.height)
    for(const q of [.85,.72,.6,.45]){const b=await new Promise<Blob|null>(ok=>c.toBlob(ok,'image/jpeg',q));if(b&&b.size<=MAX_BYTES)return b}
    throw Error('Photo trop lourde, même compressée.')
  }finally{URL.revokeObjectURL(url)}
}
function ScoreRing({value}:{value:number}){
  const r=26,c=2*Math.PI*r,color=value>=85?'var(--gain)':value>=60?'var(--pending)':'var(--loss)'
  return <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={'Score du bon : '+value+' sur 100'} style={{flex:'none'}}>
    <circle cx="32" cy="32" r={r} fill="none" stroke="var(--line)" strokeWidth="6"/>
    <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-value/100)} transform="rotate(-90 32 32)"/>
    <text x="32" y="37" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)">{value}</text>
  </svg>
}
const ddmm=(v:unknown)=>{const d=new Date(String(v));return isNaN(+d)?'':d.toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit'})}

export default function Dictation({job,tech,techName,demo,done,onSent}:{job:Row,tech:string,techName?:string,demo:boolean,done:()=>void,onSent?:(ids:string[])=>void}){
  const [text,write]=useState(''),[preview,show]=useState<Row>(),[error,warn]=useState(''),[busy,wait]=useState(false),[sent,send]=useState(false),[live,record]=useState(false),[seconds,tick]=useState(0),[spoken,speak]=useState(0),[step,advance]=useState(0),[asked,ask]=useState(''),[stamp,mark]=useState(''),[answered,answer]=useState(''),[photo,setPhoto]=useState<{blob:Blob,url:string}>(),[copied,setCopied]=useState(false)
  const recognition=useRef<any>(null),picker=useRef<HTMLInputElement>(null),end=useRef<HTMLDivElement>(null),router=useRouter(),ready=useAgent('bon'),canConfirm=useAgent('bon/confirm')
  const analysing=busy&&!preview

  useEffect(()=>()=>recognition.current?.abort(),[])
  useEffect(()=>{if(!live)return;const t=setInterval(()=>tick(x=>x+1),1000);return()=>clearInterval(t)},[live])
  useEffect(()=>{if(!analysing){advance(0);return};const t=setInterval(()=>advance(x=>Math.min(x+1,STEPS.length-1)),1700);return()=>clearInterval(t)},[analysing])
  useEffect(()=>{
    // Conteneur qui défile vraiment : la zone du téléphone (CRM) ou l'écran entier (app mobile)
    let box=end.current?.parentElement||null
    while(box&&!(/(auto|scroll)/.test(getComputedStyle(box).overflowY)&&box.scrollHeight>box.clientHeight))box=box.parentElement
    if(!box||!(asked||preview||sent||error))return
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
  useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo.url)},[photo])

  async function pick(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];e.target.value=''
    if(!file)return
    try{warn('');const blob=await compress(file);setPhoto({blob,url:URL.createObjectURL(blob)})}
    catch(err){warn(err instanceof Error&&err.message.startsWith('Photo')?err.message:'Impossible de lire cette photo. Réessaie.')}
  }
  async function copyReport(t:string){
    try{await navigator.clipboard.writeText(t);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{warn('Copie impossible : sélectionne le texte à la main.')}
  }

  async function submit(){
    wait(true);warn('')
    const ids={planned_id:job.planned_id,technician_id:tech}
    try{
      if(preview){const confirmed=await post('bon/confirm',{result:preview,...ids});onSent?.(confirmed.actions_creees.map(String));send(true);router.refresh()}
      else{ask(text.trim()||(photo?'Photo envoyée':''));mark(now());const data=new FormData();Object.entries({...ids,text}).forEach(([k,v])=>data.append(k,v));if(photo)data.append('photo',photo.blob,'photo.jpg');show(await post('bon',data));answer(now())}
    }catch(e){warn(e instanceof Error&&!(e instanceof TypeError)?e.message:'Connexion interrompue. Réessaie.');if(!preview)ask('')}
    finally{wait(false)}
  }

  const dv=preview?.devis,est=dv?.estimation,b=preview?.bon,g=preview?.garantie,f=preview?.facture,ph=preview?.photo,sc=preview?.score,cr:string|undefined=preview?.compte_rendu_client
  const context=<div className={s.context}><span className={s.tile}><Snowflake/></span><span><b>{job.client_name}</b><span className={s.muted}>{[job.equipment_type,job.brand,job.model].filter(Boolean).join(' ')}</span></span></div>
  const mine=asked&&<div className={s.bubbleOut}>
    {spoken>0&&<div className={s.wave} aria-hidden="true">{BARS.map((h,i)=><i key={i} style={{transform:`scaleY(${h})`,background:'white'}}/>)}</div>}
    {photo&&<img src={photo.url} alt="Photo jointe" style={{width:120,height:90,objectFit:'cover',borderRadius:10,marginBottom:6,display:'block'}}/>}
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
      {dv?.necessaire&&<div><Calculator/><span><b>{est?'Devis préparé : '+euro(est.montant_ht)+' HT, envoyé au bureau':'Devis à chiffrer, envoyé au bureau'}</b><br/>{est?'Médiane de '+n(est.comparables)+' devis « '+est.work_type+' »':'Aucun devis comparable en base'}</span></div>}
      <div><Mail/><span><b>Compte rendu client prêt</b><br/>{preview?.contact?.email?'Par e-mail à '+preview.contact.email:'Adresse à compléter par le bureau'} · part après validation</span></div>
      {dv?.necessaire&&<div><BellRing/><span><b>Relance du devis prévue à J+2</b><br/>Préparée, envoyée seulement si le bureau valide</span></div>}
      <div><Check/><span><b>Bon d’intervention enregistré</b><br/>{label(OUTCOME,b?.resultat)} · {duration(b?.temps_min||0)}</span></div>
    </div>
    <button className={s.primary+' w-full mt-2'} onClick={done}><ClipboardList size={20}/>Mes interventions</button>
  </div>

  return <>
    {context}
    <span className={s.dateSep}>Aujourd’hui</span>
    <div className={s.bubbleIn}>Raconte-moi ta visite : la panne, ce que tu as fait, les pièces et le temps passé. Ajoute une photo de la plaque si tu peux. Je remplis le bon pour toi.</div>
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
      {g?.eligible&&<div data-fly="garanties" className={s.flag+' '+s.warranty}><ShieldCheck/><span><b>Garantie {g.fabricant} détectée</b><small>{g.pieces?.join(', ')} · {euro(g.montant_eur)} HT à réclamer{g.jours_restants!=null?' · '+n(g.jours_restants)+' jours pour envoyer':''}</small></span></div>}
      <div data-fly={f?.a_facturer?'facturation':undefined} className={s.flag}><FileOutput/><span>
        <b>{f?.a_facturer?'Facture prête · '+euro(f.montant_ht)+' HT':'Rien à facturer'}</b>
        <small>{f?.a_facturer?'Part au bureau pour validation dès que tu valides le bon.':f?.motif}</small>
        {f?.a_facturer&&f.lignes?.length>0&&<span className={s.lines}>{f.lignes.map((l:Row,i:number)=><span key={i} className={s.line}><span>{l.label}</span><b>{euro(l.montant)}</b></span>)}</span>}
      </span></div>
      {dv?.necessaire&&<div className={s.flag}><Calculator/><span>
        <b>{est?'Devis préparé · '+euro(est.montant_ht)+' HT':'Devis à faire'}</b>
        <small>{est?'Médiane de '+n(est.comparables)+' devis « '+est.work_type+' » '+(est.perimetre==='site'?'de ton agence':'du groupe')+' (la moitié entre '+euro(est.bas_ht)+' et '+euro(est.haut_ht)+'). Part au bureau quand tu valides.':dv.motif+' · aucun devis comparable : le bureau le chiffre.'}</small>
      </span></div>}
      {ph?.jointe&&<div className={s.flag}>{ph.correspond===false?<TriangleAlert style={{color:'var(--loss)'}}/>:<ScanLine/>}<span>
        <b>{ph.lue?(ph.correspond===false?'Plaque différente de la machine prévue':'Lu sur ta photo'):'Photo jointe'}</b>
        {ph.lue&&<span className={s.lines}>
          {([['Marque',ph.marque],['Modèle',ph.modele],['N° de série',ph.numero_serie],['Fluide',ph.fluide],['Charge',ph.charge_kg!=null?n(ph.charge_kg,2)+' kg':null],['Pièce visible',ph.piece_visible],['État constaté',ph.etat_constate]] as [string,string|null][]).filter(([,v])=>v).map(([k,v])=><span key={k} className={s.line}><span>{k}</span><b>{v}</b></span>)}
        </span>}
        {ph.ecarts?.length>0&&<small style={{color:'var(--loss)'}}>{ph.ecarts.join(' · ')}</small>}
        {ph.message&&<small>{ph.message}</small>}
      </span></div>}
      {sc&&<div className={s.flag} style={{alignItems:'center'}}>
        <div style={{flex:'none',lineHeight:0}}><ScoreRing value={sc.total}/></div>
        <span><b>Qualité du bon · {sc.total}/100</b><small>{sc.conseil||'Bon complet : facturable et défendable en garantie.'}</small></span>
      </div>}
      {sc&&<details style={{padding:'0 14px 10px'}}><summary style={{cursor:'pointer',fontSize:13,color:'var(--muted)',display:'flex',alignItems:'center',gap:6}}><Gauge size={14}/>Détail du score</summary>
        <ul style={{display:'grid',gap:4,marginTop:6,fontSize:13}}>{sc.criteres.map((c:Row)=><li key={c.id} style={{display:'flex',justifyContent:'space-between',gap:10}}>
          <span style={{display:'flex',gap:6,alignItems:'center'}}>{c.ok?<Check size={14} style={{color:'var(--gain)'}}/>:<X size={14} style={{color:'var(--loss)'}}/>}{c.label}<small style={{color:'var(--muted)'}}>{c.detail}</small></span>
          <b style={{whiteSpace:'nowrap',color:c.ok?'var(--ink)':'var(--muted)'}}>{c.points}/{c.max}</b></li>)}</ul>
      </details>}
      {cr&&<div className={s.flag}><Mail/><span style={{flex:1}}>
        <b>Compte rendu pour le client</b>
        <small style={{whiteSpace:'pre-line',background:'var(--sunken)',borderRadius:10,padding:'10px 12px',marginTop:6,color:'var(--ink)'}}>{cr}</small>
        <button type="button" className={s.ghost} style={{marginTop:8,minHeight:40,justifySelf:'start'}} onClick={()=>copyReport(cr)}>{copied?<><Check size={16}/>Copié</>:<><Copy size={16}/>Copier</>}</button>
      </span></div>}
      <span className={s.stamp}>{answered}</span>
    </div>}

    {error&&<p role="alert" className={s.alert}>{error}</p>}
    <div ref={end}/>

    {b?<div className={s.dock}>
      {canConfirm&&<button className={s.primary} disabled={busy} onClick={submit}>{busy?<><LoaderCircle className={s.spin}/>Envoi au bureau…</>:<><Check size={22}/>Valider le bon</>}</button>}
      <button className={s.ghost} disabled={busy} onClick={()=>{show(undefined);ask('');setCopied(false)}}><Pencil size={18}/>Modifier</button>
    </div>:!analysing&&<>
      <div className={s.micZone}>
        <button className={s.mic+(live?' '+s.live:'')} onClick={dictate} disabled={busy} aria-label={live?'Arrêter la dictée':'Dicter mon bon'} aria-pressed={live}>{live?<Square fill="white"/>:<Mic/>}</button>
        <div className={s.wave+(live?' '+s.on:'')} aria-hidden="true">{BARS.map((h,i)=><i key={i} style={{['--h' as any]:h,animationDelay:(i%7)*-.13+'s'}}/>)}</div>
        <p className={s.micLabel} aria-live="polite">{live?<>Je t’écoute… <span>{mmss(seconds)}</span></>:text?'Appuie pour compléter':'Appuie pour dicter'}</p>
      </div>
      <label className={s.compose}>Ou écris-le ici
        <textarea rows={4} disabled={live||busy} value={text} onChange={e=>write(e.target.value)} placeholder="La panne, ce que tu as fait, les pièces et le temps passé…"/>
      </label>
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={pick}/>
      {photo?<div style={{display:'flex',alignItems:'center',gap:10}}>
        <img src={photo.url} alt="Aperçu de la photo jointe" style={{width:64,height:48,objectFit:'cover',borderRadius:8,border:'1px solid var(--line)'}}/>
        <span className={s.muted} style={{flex:1,fontSize:13}}>Photo jointe · {n(Math.round(photo.blob.size/1024))} Ko</span>
        <button type="button" className={s.quiet} disabled={busy} onClick={()=>setPhoto(undefined)} aria-label="Retirer la photo"><X size={16}/>Retirer</button>
      </div>:<button type="button" className={s.ghost} disabled={live||busy} onClick={()=>picker.current?.click()}><Camera size={18}/>Ajouter une photo</button>}
      {demo&&!text&&<button className={s.quiet} disabled={live||busy} onClick={()=>write(example)}>Utiliser le texte de Manon</button>}
      <div className={s.dock}>
        {ready?<button disabled={busy||live||(!text.trim()&&!photo)} className={s.primary+' '+s.aiBtn} onClick={submit}>Préparer mon bon</button>:<p className={s.muted}>La préparation automatique est momentanément indisponible.</p>}
      </div>
    </>}
  </>
}
