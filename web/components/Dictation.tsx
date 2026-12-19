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
const STEPS=['Finding the machine…','Looking up the parts…','Checking the warranty…','Preparing the invoice…']
// Arrondi : même valeur au rendu serveur et client (sinon écart d'hydratation)
const BARS=Array.from({length:23},(_,i)=>Math.round((.35+.6*Math.abs(Math.sin(i*1.7)))*1000)/1000)
const now=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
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
    throw Error('Photo too large, even compressed.')
  }finally{URL.revokeObjectURL(url)}
}
function ScoreRing({value}:{value:number}){
  const r=26,c=2*Math.PI*r,color=value>=85?'var(--gain)':value>=60?'var(--pending)':'var(--loss)'
  return <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={'Report score: '+value+' out of 100'} style={{flex:'none'}}>
    <circle cx="32" cy="32" r={r} fill="none" stroke="var(--line)" strokeWidth="6"/>
    <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-value/100)} transform="rotate(-90 32 32)"/>
    <text x="32" y="37" textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--ink)">{value}</text>
  </svg>
}
const ddmm=(v:unknown)=>{const d=new Date(String(v));return isNaN(+d)?'':d.toLocaleDateString('en-GB',{day:'2-digit',month:'2-digit'})}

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
    if(!Speech){warn('Dictation is not available in this browser. Type your report below.');return}
    const mic=recognition.current=new Speech()
    mic.lang='en-GB';mic.continuous=true;mic.interimResults=true
    mic.onresult=(e:any)=>write([text,...Array.from(e.results,(x:any)=>x[0].transcript)].join(' ').trim())
    mic.onend=()=>record(false)
    mic.onerror=()=>{record(false);warn('Microphone unavailable. Check the permission or type your report.')}
    try{warn('');tick(0);mic.start();record(true)}catch{mic.onerror()}
  }
  useEffect(()=>{if(!live&&seconds)speak(seconds)},[live,seconds])
  useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo.url)},[photo])

  async function pick(e:React.ChangeEvent<HTMLInputElement>){
    const file=e.target.files?.[0];e.target.value=''
    if(!file)return
    try{warn('');const blob=await compress(file);setPhoto({blob,url:URL.createObjectURL(blob)})}
    catch(err){warn(err instanceof Error&&err.message.startsWith('Photo')?err.message:'Could not read this photo. Try again.')}
  }
  async function copyReport(t:string){
    try{await navigator.clipboard.writeText(t);setCopied(true);setTimeout(()=>setCopied(false),2000)}catch{warn('Copy failed: select the text manually.')}
  }

  async function submit(){
    wait(true);warn('')
    const ids={planned_id:job.planned_id,technician_id:tech}
    try{
      if(preview){const confirmed=await post('bon/confirm',{result:preview,...ids});onSent?.(confirmed.actions_creees.map(String));send(true);router.refresh()}
      else{ask(text.trim()||(photo?'Photo sent':''));mark(now());const data=new FormData();Object.entries({...ids,text}).forEach(([k,v])=>data.append(k,v));if(photo)data.append('photo',photo.blob,'photo.jpg');show(await post('bon',data));answer(now())}
    }catch(e){warn(e instanceof Error&&!(e instanceof TypeError)?e.message:'Connection lost. Try again.');if(!preview)ask('')}
    finally{wait(false)}
  }

  const dv=preview?.devis,est=dv?.estimation,b=preview?.bon,g=preview?.garantie,f=preview?.facture,ph=preview?.photo,sc=preview?.score,cr:string|undefined=preview?.compte_rendu_client
  const context=<div className={s.context}><span className={s.tile}><Snowflake/></span><span><b>{job.client_name}</b><span className={s.muted}>{[job.equipment_type,job.brand,job.model].filter(Boolean).join(' ')}</span></span></div>
  const mine=asked&&<div className={s.bubbleOut}>
    {spoken>0&&<div className={s.wave} aria-hidden="true">{BARS.map((h,i)=><i key={i} style={{transform:`scaleY(${h})`,background:'white'}}/>)}</div>}
    {photo&&<img src={photo.url} alt="Attached photo" style={{width:120,height:90,objectFit:'cover',borderRadius:10,marginBottom:6,display:'block'}}/>}
    <p>{asked}</p>
    <div className={s.bubbleFoot}>{spoken>0?'Dictated · '+mmss(spoken):'Typed'} · {stamp}<CheckCheck/></div>
  </div>

  if(sent)return <div className={s.done} aria-live="polite">
    <span className={s.doneIcon}><CircleCheck/></span>
    <h2 className={s.title}>Sent to the office.</h2>
    <p className={s.lead}>Drive safe{techName?', '+techName.split(' ')[0]:''}. The office approves everything before it goes to the client.</p>
    <div className={s.sentList}>
      {f?.a_facturer&&<div><Check/><span><b>Invoice ready, sent to the office for approval</b><br/>{euro(f.montant_ht)} excl. VAT</span></div>}
      {g?.eligible&&<div><Check/><span><b>{g.fabricant} warranty claim prepared</b><br/>{euro(g.montant_eur)} excl. VAT to recover from the manufacturer</span></div>}
      {dv?.necessaire&&<div><Calculator/><span><b>{est?'Quote prepared: '+euro(est.montant_ht)+' excl. VAT, sent to the office':'Quote to be priced, sent to the office'}</b><br/>{est?'Median of '+n(est.comparables)+' “'+est.work_type+'” quotes':'No comparable quote in the database'}</span></div>}
      <div><Mail/><span><b>Client report ready</b><br/>{preview?.contact?.email?'By email to '+preview.contact.email:'Address to be filled in by the office'} · sent after approval</span></div>
      {dv?.necessaire&&<div><BellRing/><span><b>Quote follow-up scheduled for D+2</b><br/>Prepared, sent only if the office approves</span></div>}
      <div><Check/><span><b>Job report saved</b><br/>{label(OUTCOME,b?.resultat)} · {duration(b?.temps_min||0)}</span></div>
    </div>
    <button className={s.primary+' w-full mt-2'} onClick={done}><ClipboardList size={20}/>My jobs</button>
  </div>

  return <>
    {context}
    <span className={s.dateSep}>Today</span>
    <div className={s.bubbleIn}>Tell me about your visit: the fault, what you did, the parts and the time spent. Add a photo of the nameplate if you can. I’ll fill in the report for you.</div>
    {mine}

    {analysing&&<div className={s.bubbleIn+' '+s.wide} aria-live="polite">
      <div className={s.steps}>
        {STEPS.slice(0,step+1).map((t,i)=><div key={t} className={s.step+(i<step?' '+s.stepDone:'')}>{i<step?<Check/>:<LoaderCircle className={s.spin}/>}{t}</div>)}
      </div>
    </div>}

    {b&&<div data-bon className={s.bubbleIn+' '+s.doc+' '+s.wide}>
      <p>I filled in the report from your {spoken>0?'voice note':'message'}.</p>
      <div className={s.docHead}>
        <FileText/>
        <span><b>Job report</b><small>{[label(VISIT_TYPE,b.visit_type),siteName(b.site),ddmm(b.visit_date)].filter(Boolean).join(' · ')}</small><span className={s.aiTag}>✦ Filled in by AI</span></span>
        <a className={s.src} href={'/source/scheduled_interventions/'+encodeURIComponent(job.planned_id)} target="_blank" rel="noreferrer"><Link2/>Source</a>
      </div>
      <dl className={s.fields}>
        <dt>Client</dt><dd>{b.client_name||job.client_name}</dd>
        <dt>Machine</dt><dd>{b.equipment_label||job.equipment_type}</dd>
        <dt>Fault</dt><dd>{b.panne}</dd>
        <dt>Work done</dt><dd>{b.travail}</dd>
        <dt>Parts</dt><dd>{b.pieces?.length?b.pieces.map((p:Row,i:number)=><span className={s.part} key={i}>{n(p.quantity)} × {p.label}{p.a_commander?' · to order':''}<small>Ref. {p.part_ref}</small></span>):'None'}</dd>
        <dt>Time spent</dt><dd>{duration(b.temps_min)}</dd>
        <dt>Outcome</dt><dd>{label(OUTCOME,b.resultat)}</dd>
        <dt>Refrigerant</dt><dd>{b.fluide?.manipule?[b.fluide.gaz,b.fluide.kg!=null&&n(b.fluide.kg,2)+' kg'].filter(Boolean).join(' · ')+' · log required':'Not handled'}</dd>
      </dl>
      {g?.eligible&&<div data-fly="garanties" className={s.flag+' '+s.warranty}><ShieldCheck/><span><b>{g.fabricant} warranty detected</b><small>{g.pieces?.join(', ')} · {euro(g.montant_eur)} excl. VAT to claim{g.jours_restants!=null?' · '+n(g.jours_restants)+' days left to submit':''}</small></span></div>}
      <div data-fly={f?.a_facturer?'facturation':undefined} className={s.flag}><FileOutput/><span>
        <b>{f?.a_facturer?'Invoice ready · '+euro(f.montant_ht)+' excl. VAT':'Nothing to bill'}</b>
        <small>{f?.a_facturer?'Goes to the office for approval as soon as you confirm the report.':f?.motif}</small>
        {f?.a_facturer&&f.lignes?.length>0&&<span className={s.lines}>{f.lignes.map((l:Row,i:number)=><span key={i} className={s.line}><span>{l.label}</span><b>{euro(l.montant)}</b></span>)}</span>}
      </span></div>
      {dv?.necessaire&&<div className={s.flag}><Calculator/><span>
        <b>{est?'Quote prepared · '+euro(est.montant_ht)+' excl. VAT':'Quote needed'}</b>
        <small>{est?'Median of '+n(est.comparables)+' “'+est.work_type+'” quotes '+(est.perimetre==='site'?'from your branch':'across the group')+' (half between '+euro(est.bas_ht)+' and '+euro(est.haut_ht)+'). Goes to the office when you confirm.':dv.motif+' · no comparable quote: the office will price it.'}</small>
      </span></div>}
      {ph?.jointe&&<div className={s.flag}>{ph.correspond===false?<TriangleAlert style={{color:'var(--loss)'}}/>:<ScanLine/>}<span>
        <b>{ph.lue?(ph.correspond===false?'Nameplate differs from the planned machine':'Read from your photo'):'Photo attached'}</b>
        {ph.lue&&<span className={s.lines}>
          {([['Brand',ph.marque],['Model',ph.modele],['Serial no.',ph.numero_serie],['Refrigerant',ph.fluide],['Charge',ph.charge_kg!=null?n(ph.charge_kg,2)+' kg':null],['Visible part',ph.piece_visible],['Observed condition',ph.etat_constate]] as [string,string|null][]).filter(([,v])=>v).map(([k,v])=><span key={k} className={s.line}><span>{k}</span><b>{v}</b></span>)}
        </span>}
        {ph.ecarts?.length>0&&<small style={{color:'var(--loss)'}}>{ph.ecarts.join(' · ')}</small>}
        {ph.message&&<small>{ph.message}</small>}
      </span></div>}
      {sc&&<div className={s.flag} style={{alignItems:'center'}}>
        <div style={{flex:'none',lineHeight:0}}><ScoreRing value={sc.total}/></div>
        <span><b>Report quality · {sc.total}/100</b><small>{sc.conseil||'Complete report: billable and defensible for warranty.'}</small></span>
      </div>}
      {sc&&<details style={{padding:'0 14px 10px'}}><summary style={{cursor:'pointer',fontSize:13,color:'var(--muted)',display:'flex',alignItems:'center',gap:6}}><Gauge size={14}/>Score breakdown</summary>
        <ul style={{display:'grid',gap:4,marginTop:6,fontSize:13}}>{sc.criteres.map((c:Row)=><li key={c.id} style={{display:'flex',justifyContent:'space-between',gap:10}}>
          <span style={{display:'flex',gap:6,alignItems:'center'}}>{c.ok?<Check size={14} style={{color:'var(--gain)'}}/>:<X size={14} style={{color:'var(--loss)'}}/>}{c.label}<small style={{color:'var(--muted)'}}>{c.detail}</small></span>
          <b style={{whiteSpace:'nowrap',color:c.ok?'var(--ink)':'var(--muted)'}}>{c.points}/{c.max}</b></li>)}</ul>
      </details>}
      {cr&&<div className={s.flag}><Mail/><span style={{flex:1}}>
        <b>Report for the client</b>
        <small style={{whiteSpace:'pre-line',background:'var(--sunken)',borderRadius:10,padding:'10px 12px',marginTop:6,color:'var(--ink)'}}>{cr}</small>
        <button type="button" className={s.ghost} style={{marginTop:8,minHeight:40,justifySelf:'start'}} onClick={()=>copyReport(cr)}>{copied?<><Check size={16}/>Copied</>:<><Copy size={16}/>Copy</>}</button>
      </span></div>}
      <span className={s.stamp}>{answered}</span>
    </div>}

    {error&&<p role="alert" className={s.alert}>{error}</p>}
    <div ref={end}/>

    {b?<div className={s.dock}>
      {canConfirm&&<button className={s.primary} disabled={busy} onClick={submit}>{busy?<><LoaderCircle className={s.spin}/>Sending to the office…</>:<><Check size={22}/>Confirm report</>}</button>}
      <button className={s.ghost} disabled={busy} onClick={()=>{show(undefined);ask('');setCopied(false)}}><Pencil size={18}/>Edit</button>
    </div>:!analysing&&<>
      <div className={s.micZone}>
        <button className={s.mic+(live?' '+s.live:'')} onClick={dictate} disabled={busy} aria-label={live?'Stop dictation':'Dictate my report'} aria-pressed={live}>{live?<Square fill="white"/>:<Mic/>}</button>
        <div className={s.wave+(live?' '+s.on:'')} aria-hidden="true">{BARS.map((h,i)=><i key={i} style={{['--h' as any]:h,animationDelay:(i%7)*-.13+'s'}}/>)}</div>
        <p className={s.micLabel} aria-live="polite">{live?<>Listening… <span>{mmss(seconds)}</span></>:text?'Tap to add more':'Tap to dictate'}</p>
      </div>
      <label className={s.compose}>Or type it here
        <textarea rows={4} disabled={live||busy} value={text} onChange={e=>write(e.target.value)} placeholder="The fault, what you did, the parts and the time spent…"/>
      </label>
      <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" hidden onChange={pick}/>
      {photo?<div style={{display:'flex',alignItems:'center',gap:10}}>
        <img src={photo.url} alt="Attached photo preview" style={{width:64,height:48,objectFit:'cover',borderRadius:8,border:'1px solid var(--line)'}}/>
        <span className={s.muted} style={{flex:1,fontSize:13}}>Photo attached · {n(Math.round(photo.blob.size/1024))} KB</span>
        <button type="button" className={s.quiet} disabled={busy} onClick={()=>setPhoto(undefined)} aria-label="Remove photo"><X size={16}/>Remove</button>
      </div>:<button type="button" className={s.ghost} disabled={live||busy} onClick={()=>picker.current?.click()}><Camera size={18}/>Add a photo</button>}
      {demo&&!text&&<button className={s.quiet} disabled={live||busy} onClick={()=>write(example)}>Use Manon’s text</button>}
      <div className={s.dock}>
        {ready?<button disabled={busy||live||(!text.trim()&&!photo)} className={s.primary+' '+s.aiBtn} onClick={submit}>Prepare my report</button>:<p className={s.muted}>Automatic preparation is temporarily unavailable.</p>}
      </div>
    </>}
  </>
}
