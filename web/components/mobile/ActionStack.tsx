'use client'
import {useState} from 'react'
import {Check,X,FileText,CircleCheck,MapPin,Inbox} from 'lucide-react'
import {decide} from '@/app/decide'
import {post} from '@/lib/service'
import {AgentIcon} from '@/components/AgentIcon'
import {euro,siteName} from '@/lib/format'
import {AGENT,label} from '@/lib/labels'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
// Pile de cartes d'actions à valider : même server action que le CRM (app/decide.ts)
export default function ActionStack({items,role,total,heading=true}:{items:Row[],role:'Sandrine'|'Marion',total:number,heading?:boolean}){
const [done,setDone]=useState<Record<string,string>>({})
const left=total-Object.keys(done).length
return <div className={s.stack}>
{heading&&<p className={s.section} aria-live="polite">{left>0?left+' action'+(left>1?'s':'')+' à valider · les plus importantes d’abord':'Tout est traité'}</p>}
{items.length?<div className={s.grid2}>{items.map(a=><Card key={a.id} a={a} role={role} status={done[a.id]} onDone={st=>setDone(d=>({...d,[a.id]:st}))}/>)}</div>
:<div className={s.card+' '+s.empty}><Inbox/>Aucune action en attente. Les agents vous préviendront dès qu’une facture ou une relance est prête.</div>}
</div>}
function Card({a,role,status,onDone}:{a:Row,role:string,status?:string,onDone:(s:string)=>void}){
const [busy,wait]=useState(false),[err,warn]=useState(''),[draft,setDraft]=useState<string>(a.draft?.texte||''),[open,setOpen]=useState(false),[loading,load]=useState(false)
const amount=a.amount_eur!=null&&a.amount_eur!==''?euro(a.amount_eur):null
async function act(next:'validee'|'ignoree'){wait(true);warn('')
try{const ok=await decide(String(a.id),next,role);if(ok)onDone(next);else warn('Déjà traitée par quelqu’un d’autre.')}catch{warn('Connexion impossible. Réessayez.')}finally{wait(false)}}
async function showDraft(){if(open){setOpen(false);return}
if(!draft){load(true);warn('');try{const r=await post('draft',{action_id:a.id}),t=r.draft?.texte||'';if(!t){warn('Aucun brouillon pour cette action.');return}setDraft(t)}catch(e){warn(e instanceof Error?e.message:'Rédaction impossible.');return}finally{load(false)}}
setOpen(true)}
return <article className={s.card+' '+s.stack+(status?' '+s.done:'')} aria-busy={busy}>
<div className="flex items-start gap-3"><AgentIcon agent={a.agent} className="size-11"/>
<div className={s.grow}><small className="text-muted">{label(AGENT,a.agent)}</small><h3 className={s.title}>{a.title}</h3>
{a.client_name&&<span className={s.meta}><MapPin/>{a.client_name} · {siteName(a.site)}</span>}</div></div>
{amount&&<p className={s.amount}>{amount}<small>{(a.agent==='relances'?'TTC':'HT')+(a.recurring?' par an':'')}</small></p>}
{a.detail&&<p className={s.meta} style={{color:'var(--ink-2)'}}>{a.detail}</p>}
{open&&draft&&<pre className={s.draft+' '+s.enter}>{draft}</pre>}
{err&&<p className={s.err} role="alert">{err}</p>}
{status?<p className={s.stamp+' '+s.enter} style={{color:status==='validee'?'var(--gain)':'var(--muted)'}}>{status==='validee'?<><CircleCheck size={18}/>Validée par {role}</>:<><X size={18}/>Ignorée</>}</p>
:<><div className={s.btnRow}><button className={s.btn} disabled={busy} onClick={()=>act('ignoree')} style={{color:'var(--muted)'}}><X/>Ignorer</button><button className={s.btnPrimary} disabled={busy} onClick={()=>act('validee')}><Check/>{busy?'…':'Valider'}</button></div>
<button className={s.btnGhost} onClick={showDraft} disabled={loading} style={{minHeight:44}}><FileText/>{loading?'Rédaction en cours…':open?'Masquer le brouillon':'Voir le brouillon'}</button></>}
</article>}
