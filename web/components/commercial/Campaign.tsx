import type {ReactNode} from 'react'
import {Mail,Users,ChevronDown} from 'lucide-react'
import {n,siteName} from '@/lib/format'
import {commercialQueries,type CommercialQuery} from '@/lib/queries/commercial'
import Prepare from './Prepare'

export const money=(v:number)=>n(Math.round(v))+' €'

// Lien « source » : déplie la requête SQL exacte qui produit le chiffre.
export function Sql({keys,label='source'}:{keys:CommercialQuery[],label?:string}){
return <details className="source shrink-0 open:basis-full"><summary className="underline underline-offset-2 decoration-1">{label}</summary>
{keys.map(k=><pre key={k} className="soft mt-2 max-h-64 overflow-auto rounded-md p-3 text-xs whitespace-pre-wrap break-all text-[var(--ink)]">{commercialQueries[k]}</pre>)}</details>}

export type Letter={to:string|null,site:string,lines:ReactNode[]}

export default function Campaign({icon,title,potential,potentialKeys,count,countLabel,countKeys,why,letter,list,agent,site}:{
icon:ReactNode,title:string,potential:ReactNode,potentialKeys:CommercialQuery[],count:number,countLabel:string,countKeys:CommercialQuery[],
why:ReactNode,letter:Letter|null,list:ReactNode,agent:'fgas'|'radar'|'renouvellements',site:string|null}){
return <article className="card flex flex-col gap-4 !p-5 shadow-[0_1px_2px_rgba(16,24,40,.04)]">
<h2 className="!gap-3 text-[17px] leading-tight"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">{icon}</span>{title}</h2>

<div className="flex flex-col gap-2">
<p className="-mb-1.5 text-[13px] text-[var(--muted)]">Potentiel annuel</p>
<div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><p className="text-[28px] leading-[1.15] font-semibold tracking-[-.02em] text-[var(--accent)] tabular-nums">{potential}</p><Sql keys={potentialKeys}/></div>
<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"><p className="flex items-center gap-2 text-[15px] font-medium"><Users size={17} className="text-[var(--muted)]" aria-hidden/>{n(count)} {countLabel}</p><Sql keys={countKeys}/></div>
</div>

<div className="mt-auto flex flex-col gap-3">
<Prepare agent={agent} site={site}/>
<details className="group rounded-lg border border-[var(--line)]">
<summary className="flex min-h-11 list-none items-center justify-between gap-2 px-4 text-[14px] font-medium [&::-webkit-details-marker]:hidden"><span className="flex items-center gap-2"><Mail size={16} className="text-[var(--muted)]" aria-hidden/>Pourquoi · aperçu du courrier</span><ChevronDown size={18} aria-hidden className="shrink-0 transition-transform group-open:rotate-180"/></summary>
<section className="flex flex-col gap-3 border-t border-[var(--line)] p-4" aria-label={'Aperçu du courrier · '+title}>
<div className="max-w-prose text-[14px] leading-relaxed text-[var(--ink-3)]">{why}</div>
<span className="badge w-fit !text-[12px]">Modèle, non envoyé</span>
{letter?<div className="flex flex-col gap-2.5 rounded-lg border border-[var(--line)] bg-subtle p-4 text-[14px] leading-relaxed">
<p className="font-semibold">À : {letter.to??'Client sans nom'} <span className="font-normal text-[var(--muted)]">· {siteName(letter.site)}</span></p>
<p>Bonjour,</p>{letter.lines.map((l,i)=><p key={i}>{l}</p>)}<p className="text-[var(--muted)]">L’équipe Brévane</p></div>
:<p className="text-[var(--muted)]">Aucun client ciblé sur ce périmètre.</p>}
</section></details>
{list}
</div></article>}

// Liste dépliable des clients ciblés.
export function Targets({summary,children}:{summary:string,children:ReactNode}){
return <details className="group rounded-lg border border-[var(--line)]">
<summary className="flex min-h-11 list-none items-center justify-between gap-2 px-4 text-[14px] font-medium [&::-webkit-details-marker]:hidden">{summary}<ChevronDown size={18} aria-hidden className="shrink-0 transition-transform group-open:rotate-180"/></summary>
<ul className="max-h-[420px] overflow-auto border-t border-[var(--line)]">{children}</ul></details>}

export function Target({href,name,meta,value}:{href:string|null,name:string|null,meta:ReactNode,value:ReactNode}){
const body=<><span className="flex min-w-0 flex-col"><span className="truncate font-medium text-[var(--ink)]">{name??'Client sans nom'}</span><span className="text-[13px] text-[var(--muted)]">{meta}</span></span><b className="shrink-0 text-right text-[14px] text-[var(--ink)]">{value}</b></>
return <li className="border-b border-[var(--line)] last:border-b-0">{href
?<a href={href} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px] hover:bg-[var(--accent-soft)] hover:no-underline">{body}</a>
:<div className="flex items-center justify-between gap-3 px-4 py-2.5 text-[14px]">{body}</div>}</li>}
