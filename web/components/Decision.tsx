'use client'
import {euro,date,siteName} from '@/lib/format'
import {AGENT,AGENT_STATUS,label} from '@/lib/labels'
import {decide} from '@/app/decide'
import {useState} from 'react'
import {post,useAgent} from '@/lib/service'
import {Check,Mail,ReceiptText,ShieldCheck,RefreshCw,Mic,ScanLine,Snowflake} from 'lucide-react'
export type Action=Record<string,any>
const icons={facturation:ReceiptText,garanties:ShieldCheck,relances:Mail,renouvellements:RefreshCw,bon_vocal:Mic,radar:ScanLine,fgas:Snowflake}
function time(v:string){return new Date(v).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'})}
export default function Decision({a,compact=false}:{a:Action,compact?:boolean}){
const [editing,edit]=useState(false),[busy,wait]=useState(false),[message,notify]=useState(''),[text,write]=useState(a.draft?.texte||a.detail||a.title),[expanded,expand]=useState(!compact)
const pending=a.status==='en_attente',valid=a.status==='validee',Icon=icons[a.agent as keyof typeof icons]||ReceiptText
const table=a.source_table==='bon_vocal'?'scheduled_interventions':a.source_table
const src=table&&a.source_id?table+'/'+encodeURIComponent(a.source_id.split(':')[0]):'agent_actions/'+a.id
async function act(status:string){
wait(true);notify('')
try{if(status==='ouvrir'){edit(true);if(!a.draft?.texte&&process.env.AGENT_ROUTES?.split(',').includes('draft')){const r=await post('draft',{action_id:a.id});write(r.draft.texte||text)}}
else {const ok=await decide(a.id,status,localStorage.role,text)
notify(!ok?'Décision déjà traitée ou texte invalide.':status==='modifier'?'Brouillon enregistré.':status==='validee'?'Action validée.':'Action ignorée.');edit(false)}}
catch{notify('Opération impossible. Réessayez.')}finally{wait(false)}}
return <article className={'card decision '+(valid?'approved':'')}>
<div className="row"><small className="flex items-center gap-2"><Icon size={18}/>{label(AGENT,a.agent)} · {time(a.created_at)}</small><b className="text-lg">{a.amount_eur!=null&&euro(a.amount_eur)+(a.agent==='relances'?' TTC':' HT')+(a.recurring?'/an':'')}</b></div>
<div className="row"><h3>{a.title}</h3>{a.client_id&&<a href={'/clients/'+a.client_id}>{a.client_name} · {siteName(a.site)}</a>}</div>
{expanded&&<><p className="text-sm text-muted">{a.detail}</p>{a.due_on&&<small>Échéance le {date(a.due_on)}</small>}{a.draft?.lignes?.map((l:Action,i:number)=><div className="row text-sm" key={i}>{l.label}<b>{euro(l.montant)}</b></div>)}{a.draft?.texte&&!editing&&<details><summary>Voir le brouillon</summary><p className="whitespace-pre-line">{a.draft.texte}</p></details>}</>}
{editing&&<textarea rows={6} disabled={busy} aria-label="Brouillon" value={text} onChange={e=>write(e.target.value)}/>}
<div className="row"><span className={'badge '+(pending?'pending':valid?'gain':'')}>{label(AGENT_STATUS,a.status)}{a.decided_by&&' par '+a.decided_by.replace(/^demo:/,'')+' à '+time(a.decided_at)}</span><a className="source" href={'/source/'+src}>Source ↗</a>
{pending&&<div className="flex flex-wrap gap-2">{editing?<><button disabled={busy||!text.trim()} onClick={()=>act('modifier')}>Enregistrer</button><button disabled={busy} onClick={()=>edit(false)}>Annuler</button></>:<><button className="primary" disabled={busy} onClick={()=>act('validee')}><Check size={16}/>Valider</button>{expanded?<><button disabled={busy} onClick={()=>act('ouvrir')}>Modifier</button><button disabled={busy} onClick={()=>act('ignoree')}>Ignorer</button></>:<button onClick={()=>expand(true)}>Examiner</button>}</>}</div>}</div>{message&&<small role="status">{message}</small>}</article>}