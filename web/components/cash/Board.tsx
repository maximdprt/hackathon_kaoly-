import {n,date,siteName} from '@/lib/format'
import {VISIT_TYPE,INVOICE_CATEGORY,OUTCOME,label} from '@/lib/labels'
import Decision from '@/components/Decision'
import Proof from '@/components/Proof'
import {CircleDashed,CircleDot,CircleCheck} from 'lucide-react'
import {KIND,AGENTS,Kind,Row,money,href,sourceHref,Source,Amount,Countdown,Empty} from './ui'
const SHOWN=3
/** Kanban Détecté → Préparé → Validé (pas de colonne Encaissé : décision 07). */
export default function Board({lines,queue,site,base='/cash'}:{lines:Row[],queue:Row[],site:string|null,base?:string}){
const groups=AGENTS.map(k=>{const rows=lines.filter(r=>r.agent===k);return {k,rows,count:Number(rows[0]?.count??0),total:Number(rows[0]?.total??0)}})
const sum=(rows:Row[])=>rows.reduce((v,r)=>v+Number(r.amount_eur??0),0)
const stage=(status:string)=>{const rows=queue.filter(a=>a.status===status);return {rows,parts:AGENTS.map(k=>{const r=rows.filter(a=>a.agent===k);return {k,count:r.length,total:sum(r)}})}}
const prepared=stage('en_attente'),validated=stage('validee')
const journal=(status:string)=>'/agents?'+new URLSearchParams({status,...(site?{site}:{})})
return <div className="grid gap-4 lg:grid-cols-3 lg:items-start">
<Lane icon={CircleDashed} tone="text-muted" title="Détecté" hint="Trouvé dans les données, sans action" total={groups.reduce((v,g)=>v+g.total,0)}
count={groups.reduce((v,g)=>v+g.count,0)} parts={groups} source={<Proof keys={['unbilled','late','eligible']}/>}>
{groups.map(g=>g.count>0&&<div key={g.k} className="grid gap-2">
<div className="flex items-baseline justify-between gap-2 px-1 pt-1 text-[13px]"><span className="font-semibold">{KIND[g.k].plural} · {n(g.count)}</span><a href={href(g.k,site,{},base)} className="font-medium">Tout voir →</a></div>
{g.rows.map(r=><Detected key={r.ref} r={r}/>)}</div>)}
{!groups.some(g=>g.count)&&<Empty>Aucun dossier détecté sans action.</Empty>}
</Lane>
<Lane icon={CircleDot} tone="text-[var(--pending)]" title="Préparé" hint="Rédigé par un agent, attend votre accord" total={sum(prepared.rows)} count={prepared.rows.length} parts={prepared.parts}
source={<Source href={journal('en_attente')} label="Journal"/>}>
{prepared.rows.slice(0,SHOWN).map(a=><Decision key={a.id} a={a} compact/>)}
{prepared.rows.length>SHOWN&&<a className="btn" href={journal('en_attente')}>Voir les {n(prepared.rows.length)} actions à valider</a>}
{!prepared.rows.length&&<Empty>Aucune action en attente. Lancez une analyse pour en préparer.</Empty>}
</Lane>
<Lane icon={CircleCheck} tone="text-gain" title="Validé" hint="Accepté par un humain, prêt à partir" total={sum(validated.rows)} count={validated.rows.length} parts={validated.parts}
source={<Source href={journal('validee')} label="Journal"/>} gain>
{validated.rows.slice(0,SHOWN).map(a=><Decision key={a.id} a={a} compact/>)}
{validated.rows.length>SHOWN&&<a className="btn" href={journal('validee')}>Voir les {n(validated.rows.length)} actions validées</a>}
{!validated.rows.length&&<Empty>Aucune action validée pour l’instant. Validez une carte préparée : elle arrive ici.</Empty>}
</Lane>
</div>}

function Lane({icon:Icon,tone,title,hint,total,count,parts,source,gain=false,children}:{icon:typeof CircleDot,tone:string,title:string,hint:string,total:number,count:number,parts:{k:Kind,count:number,total:number}[],source:React.ReactNode,gain?:boolean,children:React.ReactNode}){
return <section aria-label={title} className="grid gap-3 rounded-xl border border-line bg-[var(--subtle)] p-3">
<div className="grid gap-3 rounded-[9px] border border-line bg-surface p-4">
<div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2.5"><Icon size={22} className={tone} aria-hidden/><div><h2 className="text-[17px] leading-tight">{title}<span className="rounded-full bg-[var(--sunken)] px-2 text-[13px] font-medium text-muted tabular-nums">{n(count)}</span></h2><p className="text-[13px] text-muted">{hint}</p></div></div>{source}</div>
<p className="flex items-baseline gap-2"><span className={'text-[28px] leading-none font-semibold tracking-[-0.03em] tabular-nums '+(gain&&total?'text-gain':'')}>{money(total)}</span><span className="text-[13px] text-muted">en jeu</span></p>
<dl className="grid gap-1 border-t border-line pt-3 text-[13px]">{parts.map(p=>{const K=KIND[p.k];return <div key={p.k} className="flex items-center justify-between gap-2">
<dt className="flex items-center gap-1.5 text-muted"><K.icon size={14} aria-hidden/>{K.plural} <span className="tabular-nums">({n(p.count)})</span></dt><dd className="font-medium tabular-nums whitespace-nowrap">{money(p.total)} <span className="text-xs text-muted">{K.tax}</span></dd></div>})}</dl>
</div>
{children}
</section>}

function Detected({r}:{r:Row}){
const k=r.agent as Kind,K=KIND[k],days=Number(r.days)
const sub=k==='facturation'?label(VISIT_TYPE,r.category)+' du '+date(r.day)+(r.outcome?' · '+label(OUTCOME,r.outcome):'')
:k==='relances'?label(INVOICE_CATEGORY,r.category)+' · échue le '+date(r.day):r.category
return <article className="grid gap-2 rounded-[9px] border border-line bg-surface p-4 transition-colors duration-150 hover:border-[var(--faint)]">
<div className="flex items-center justify-between gap-2 text-[13px]"><span className="flex items-center gap-1.5 font-medium text-accent"><K.icon size={15} aria-hidden/>{K.label}</span><span className="text-muted">{siteName(r.site)}</span></div>
<h3 className="text-[15px] leading-snug">{r.client_id&&r.name?<a className="text-[var(--ink)]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.name}</a>:'Client non relié'}</h3>
<p className="text-[13px] leading-snug text-muted">{sub}</p>
{k==='garanties'?<Countdown days={days}/>:<p className={'text-[13px] font-medium tabular-nums '+(k==='relances'?days>90?'text-loss':'text-[var(--pending)]':'text-muted')}>{k==='relances'?n(days)+' jours de retard':n(days)+' jours sans facture'}</p>}
<div className="flex items-center justify-between gap-2 border-t border-[var(--line-soft)] pt-2"><Amount value={r.amount} tax={K.tax}/><Source href={sourceHref(k,r.ref)}/></div>
</article>}
