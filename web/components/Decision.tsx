'use client'
import {euro,date,n,siteName} from '@/lib/format'
import {AGENT,label} from '@/lib/labels'
import {decide} from '@/app/decide'
import {useState,useEffect} from 'react'
import {post,useAgent} from '@/lib/service'
import {Check,Pencil,X,CircleCheck,Clock,FileText,ArrowUpRight,MapPin,Sparkles} from 'lucide-react'
import {AgentIcon,DueChip,SOURCE_KIND} from './AgentIcon'
import Typed from './Typed'
export type Action=Record<string,any>
function time(v:unknown){return v?new Date(String(v instanceof Date?v.toISOString():v)).toLocaleTimeString('fr-FR',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}):''}
const person=(v:string)=>v.replace(/^demo:/,'')
export default function Decision({a,compact=false,featured=false}:{a:Action,compact?:boolean,featured?:boolean}){
const draftReady=useAgent('draft')
const [editing,edit]=useState(false),[busy,wait]=useState(false),[message,notify]=useState(''),[text,write]=useState<string>(a.draft?.texte||a.detail||a.title),[expanded,expand]=useState(!compact)
// Sur téléphone, la carte s'ouvre repliée : agent, titre, montant, Valider ou Examiner
useEffect(()=>{if(!featured&&matchMedia('(max-width:767px)').matches)expand(false)},[featured])
const [draft,setDraft]=useState<string>(a.draft?.texte||''),[showDraft,setShowDraft]=useState(false),[drafting,setDrafting]=useState(false),[typed,setTyped]=useState(false)
const [decided,setDecided]=useState<{status:string,by:string,at:string}|null>(null)
const status=decided?.status||a.status,by=decided?.by||(a.decided_by?person(a.decided_by):''),at=decided?.at||a.decided_at
const pending=status==='en_attente',valid=status==='validee',ignored=status==='ignoree'
const table=a.source_table==='bon_vocal'?'scheduled_interventions':a.source_table
const sourceId=a.source_id?String(a.source_id).split(':')[0]:''
const src=table&&sourceId?table+'/'+encodeURIComponent(sourceId):'agent_actions/'+a.id
const sourceLabel=table&&sourceId?(SOURCE_KIND[table]||'Pièce')+' '+sourceId:'Action '+a.id
async function fetchDraft(){
const r=await post('draft',{action_id:a.id}),t=r.draft?.texte||''
if(t)setDraft(t);return t as string}
async function toggleDraft(){
if(showDraft){setShowDraft(false);return}
if(!draft){setDrafting(true);notify('');try{if(!await fetchDraft()){notify('Aucun brouillon disponible pour cette action.');return};setTyped(true)}catch{notify('Rédaction impossible. Réessayez.');return}finally{setDrafting(false)}}
setShowDraft(true)}
async function act(next:string){
wait(true);notify('')
try{if(next==='ouvrir'){edit(true);setShowDraft(false);setTyped(false);if(draft)write(draft);else if(draftReady){const t=await fetchDraft();if(t)write(t)}}
else {const role=['Sandrine','Marion'].includes(localStorage.role)?localStorage.role:'Admin',ok=await decide(a.id,next,localStorage.role,text)
if(!ok)notify('Décision déjà traitée ou texte invalide.')
else if(next==='modifier'){setDraft(text);notify('Brouillon enregistré.')}
else setDecided({status:next,by:role,at:new Date().toISOString()})
edit(false)}}
catch{notify('Opération impossible. Réessayez.')}finally{wait(false)}}
const amount=a.amount_eur!=null&&a.amount_eur!==''?euro(a.amount_eur):null
const unit=(a.agent==='relances'?'TTC':'HT')+(a.recurring?'/an':'')
const lines=(Array.isArray(a.draft?.lignes)?a.draft.lignes:[]).map((l:Action)=>({label:l.label||[l.part_ref,l.famille,l.retours!=null&&n(l.retours)+' retours'].filter(Boolean).join(' · '),montant:l.montant??l.cout_ht})).filter((l:Action)=>l.label)
return <article aria-busy={busy} className={'@container rounded-xl border bg-surface transition-[background-color,border-color] duration-200 ease-out motion-reduce:transition-none '
+(valid?'border-[var(--gain-line)] bg-[var(--gain-soft)] ':ignored?'border-line bg-subtle ':featured?'border-[var(--ai-line)] ':'border-line hover:border-[var(--accent-line)] ')
+(featured?'p-5 shadow-[0_1px_2px_rgb(16_24_40/.05),0_8px_24px_-12px_rgb(6_182_212/.35)]':'p-4 shadow-[0_1px_2px_rgb(16_24_40/.04)]')}>
<div className="flex gap-3 @md:gap-4">
<AgentIcon agent={a.agent} className={'max-sm:hidden '+(featured?'size-11':'size-10 @md:size-11')}/>
<div className="min-w-0 flex-1">
<div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
<div className="min-w-0 flex-1 basis-56">
<p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] leading-5 text-muted"><span className="font-semibold text-[var(--ai-ink)]"><Sparkles aria-hidden size={13} strokeWidth={1.75} className="mr-1 inline align-[-2px] text-[var(--ai)]!"/>{label(AGENT,a.agent)}</span>{a.created_at&&<time className="tabular-nums">{time(a.created_at)}</time>}
{pending&&<span className="inline-flex items-center gap-1 rounded-md bg-[var(--pending-soft)] px-1.5 py-px text-xs font-medium text-[var(--pending)] ring-1 ring-inset ring-[var(--pending-line)]"><Clock size={12} className="text-[var(--pending)]!"/>À valider</span>}</p>
<h3 className={'mt-1 text-pretty leading-snug '+(featured?'text-[17px]!':'text-[15px]! @md:text-base!')}>{a.title}</h3>
{a.client_id&&<p className="mt-1 flex items-center gap-1 text-[13px]"><MapPin size={13} className="shrink-0 text-muted!"/><a href={'/clients/'+a.client_id} className="font-medium">{a.client_name||'Fiche client'}</a><span className="text-muted">· {siteName(a.site)}</span></p>}
</div>
{(amount||a.due_on)&&<div className="flex shrink-0 flex-col items-end gap-1 text-right">
{amount&&<p className="whitespace-nowrap text-lg font-semibold leading-6 tabular-nums tracking-tight @md:text-xl">{amount}<span className="ml-1 text-[13px] font-medium text-muted">{unit}</span></p>}
<DueChip due={a.due_on}/>
</div>}
</div>
{expanded&&<>
{a.detail&&<p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--ink-3)]">{a.detail}{a.due_on&&<span className="text-muted"> Échéance le {date(a.due_on)}.</span>}</p>}
{lines.length>0&&<dl className="mt-3 divide-y divide-[var(--line-soft)] rounded-lg border border-line text-sm">{lines.map((l:Action,i:number)=><div className="flex justify-between gap-4 px-3 py-2" key={i}><dt className="text-[var(--ink-3)]">{l.label}</dt><dd className="font-semibold tabular-nums">{l.montant!=null&&euro(l.montant)}</dd></div>)}</dl>}
{showDraft&&draft&&!editing&&<div className="mt-3 rounded-lg border border-[var(--ai-line)] bg-[var(--ai-tint)] transition-opacity duration-200 ease-out starting:opacity-0 motion-reduce:transition-none"><p className="flex items-center gap-2 border-b border-[var(--ai-line)] px-3 py-2 text-xs font-semibold text-[var(--ai-ink)]"><FileText size={14} className="text-[var(--ai)]!"/>✦ Brouillon rédigé par l’agent, rien n’est envoyé sans validation</p>{typed?<Typed text={draft} onDone={()=>setTyped(false)} className="max-h-72 overflow-auto whitespace-pre-line px-3 py-2.5 text-sm leading-relaxed"/>:<p className="max-h-72 overflow-auto whitespace-pre-line px-3 py-2.5 text-sm leading-relaxed">{draft}</p>}</div>}
</>}
{editing&&<textarea rows={7} disabled={busy} aria-label="Brouillon" value={text} onChange={e=>write(e.target.value)} className="mt-3 w-full text-sm leading-relaxed"/>}
<div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
{pending?<div className="flex flex-wrap gap-2">{editing?<><button className="primary" disabled={busy||!text.trim()} onClick={()=>act('modifier')}><Check size={16}/>Enregistrer</button><button disabled={busy} onClick={()=>edit(false)}>Annuler</button></>
:<><button className="primary" disabled={busy} onClick={()=>act('validee')}><Check size={16}/>{busy?'Validation…':'Valider'}</button>{expanded?<><button disabled={busy} onClick={()=>act('ouvrir')}><Pencil size={15}/>Modifier</button><button disabled={busy} onClick={()=>act('ignoree')} className="border-transparent! bg-transparent! text-muted! hover:bg-[var(--sunken)]!"><X size={15} className="text-muted!"/>Ignorer</button></>:<button onClick={()=>expand(true)}>Examiner</button>}</>}</div>
:<p key={status} role="status" className={'inline-flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-opacity duration-200 ease-out starting:opacity-0 motion-reduce:transition-none '+(valid?'bg-[var(--gain-soft)] text-[var(--gain)] ring-1 ring-inset ring-[var(--gain-line)]':'bg-[var(--sunken)] text-muted')}>{valid?<CircleCheck size={16} className="text-[var(--gain)]!"/>:<X size={15} className="text-muted!"/>}{valid?'Validé':'Ignoré'}{by&&' par '+by}{at&&' à '+time(at)}</p>}
<div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
{expanded&&!editing&&(draft||(pending&&draftReady))&&<button onClick={toggleDraft} disabled={drafting} className="min-h-0! border-0! bg-transparent! p-0! text-[13px]! font-medium hover:underline"><FileText size={14}/>{drafting?'Rédaction en cours…':showDraft?'Masquer le brouillon':'Voir le brouillon'}</button>}
<a className={'inline-flex items-center gap-0.5 font-medium '+(expanded?'':'max-sm:hidden')} href={'/source/'+src}>Source · {sourceLabel}<ArrowUpRight size={14}/></a>
</div>
</div>
{message&&<p role="status" className="mt-2 text-[13px] text-muted">{message}</p>}
</div></div></article>}
