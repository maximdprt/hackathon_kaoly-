'use client'
import {Mic,Square} from 'lucide-react'
import {useRef,useState,useEffect} from 'react'
import {post,useAgent} from '../lib/service'
import {euro,n} from '../lib/format'
import {label,OUTCOME} from '../lib/labels'
import {useRouter} from 'next/navigation'
type Row=Record<string,any>
const example="Celtic Nord, la chambre froide Kalda était à 9 degrés au lieu de 3. Le ventilateur de l’évaporateur était mort, je l’ai remplacé, et j’ai changé le joint de porte qui était déchiré. Une heure vingt sur place. Ça refroidit, c’est réglé. Pas touché au gaz."
export default function Dictation({job,tech,demo,done,onSent}:{job:Row,tech:string,demo:boolean,done:()=>void,onSent?:(ids:string[])=>void}){
const [text,write]=useState(''),[preview,show]=useState<Row>(),[error,warn]=useState(''),[busy,wait]=useState(false),[sent,send]=useState(false),[live,record]=useState(false),[seconds,tick]=useState(0)
const recognition=useRef<any>(null),router=useRouter(),ready=useAgent('bon'),canConfirm=useAgent('bon/confirm')
useEffect(()=>()=>recognition.current?.abort(),[])
useEffect(()=>{if(!live)return;const t=setInterval(()=>tick(x=>x+1),1000);return()=>clearInterval(t)},[live])
function dictate(){
if(live){recognition.current.stop();return}
const w=window as any,Speech=w.SpeechRecognition||w.webkitSpeechRecognition
if(!Speech){warn('La dictée est indisponible ici. Écris ton bon ci-dessous.');return}
const mic=recognition.current=new Speech()
mic.lang='fr-FR';mic.continuous=true;mic.interimResults=true
mic.onresult=(e:any)=>write([text,...Array.from(e.results,(x:any)=>x[0].transcript)].join(' ').trim())
mic.onend=()=>record(false)
mic.onerror=()=>{record(false);warn('Micro indisponible. Vérifie ton autorisation ou écris ton bon.')}
try{warn('');tick(0);mic.start();record(true)}catch{mic.onerror()}}
async function submit(){
wait(true);warn('')
const ids={planned_id:job.planned_id,technician_id:tech}
try{if(preview){const confirmed=await post('bon/confirm',{result:preview,...ids});send(true);onSent?.(confirmed.actions_creees.map(String));router.refresh()}
else{const data=new FormData();Object.entries({...ids,text}).forEach(([k,v])=>data.append(k,v));show(await post('bon',data))}}
catch(e){warn(e instanceof Error&&!(e instanceof TypeError)?e.message:'Connexion interrompue. Réessaie.')}finally{wait(false)}}
const b=preview?.bon,g=preview?.garantie,f=preview?.facture
if(sent)return <div className="stack"><h2 className="gain p-4">C’est envoyé. Bonne route.</h2><button onClick={done}>Mes interventions</button><a className="btn" href="/agents">Voir le journal du bureau</a></div>
return <><h2>{job.client_name}</h2>
{b?<><p>J’ai rempli le bon. Vérifie-le avant de l’envoyer.</p><div className="card stack"><b>{b.equipment_label}</b><p>{b.panne}</p><p>{b.travail}</p>{b.pieces?.map((p:Row,i:number)=><div key={i}>{p.quantity} × {p.label} {p.a_commander?'· À commander':''}<br/><small>Réf. {p.part_ref}</small></div>)}<b>{n(b.temps_min)} min · {label(OUTCOME,b.resultat)}</b>
{f?.lignes?.map((l:Row,i:number)=><div className="row" key={i}>{l.label}<b>{euro(l.montant)}</b></div>)}{g?.eligible&&<p className="soft p-2">Garantie {g.fabricant} détectée · {g.jours_restants} jours restants · {euro(g.montant_eur)} HT</p>}
<p className="gain p-2">{f?.a_facturer?'Facture prête · '+euro(f.montant_ht)+' HT à valider au bureau':f?.motif||'Rien à facturer'}</p>
{preview?.devis?.necessaire&&<p>Devis à faire</p>}{b.fluide?.manipule&&<p>Registre fluides · {b.fluide.gaz} {b.fluide.kg} kg</p>}</div>
{canConfirm&&<button className="primary" disabled={busy} onClick={submit}>{busy?'Envoi…':'Valider le bon'}</button>}<button disabled={busy} onClick={()=>show(undefined)}>Modifier</button></>:<>
<button className="primary mic" onClick={dictate} disabled={busy}>{live?<><Square/> Arrêter · {seconds} s </>:<><Mic/> Appuie pour dicter</>}</button>
<label>Ou écris-le ici<textarea className="mt-2 w-full" rows={6} disabled={live||busy} value={text} onChange={e=>write(e.target.value)} placeholder="La panne, ce que tu as fait, les pièces et le temps passé…"/></label>
{demo&&<button disabled={live||busy} onClick={()=>write(example)}>Utiliser le texte de Manon</button>}
{ready?<button disabled={busy||live||!text.trim()} className="primary" onClick={submit}>{busy?'Préparation…':'Préparer mon bon'}</button>:<small>La préparation automatique est momentanément indisponible.</small>}</>}
{error&&<p role="alert" className="loss p-3">{error}</p>}</>}