import type {ReactNode} from 'react'
import {Search,ChevronDown} from 'lucide-react'
import {n,type Params} from '@/lib/format'

/** Barre de filtres partagée par Cash, Devis, Atelier et Commercial : pastilles en liens (?param=), recherche en GET, 10 lignes par défaut. */
export type Option=readonly [string|null,string]
export type Group={key:string,label:string,options:readonly Option[]}
export const PAGE=10
const RESET=['page','lignes']

/** Valeur choisie d'un groupe, ou la première option (par défaut). */
export function pick(p:Params,g:Group){return g.options.some(o=>o[0]===p[g.key])?p[g.key]:g.options[0][0]}
/** Nombre de lignes affichées : 10, 20, 30… (paramètre ?lignes=). */
export function shown(p:Params){return Math.min(1000,Math.max(PAGE,Math.ceil((parseInt(p.lignes)||PAGE)/PAGE)*PAGE))}
export function link(base:string,p:Params,patch:Record<string,string|null>){
const q=new URLSearchParams()
for(const [k,v] of Object.entries(p))if(v&&!RESET.includes(k)&&!(k in patch))q.set(k,v)
for(const [k,v] of Object.entries(patch))if(v)q.set(k,v)
const s=q.toString();return base+(s?'?'+s:'')}
/** Recherche insensible à la casse et aux accents. */
export const fold=(v:unknown)=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function matches(q:string|undefined,...fields:unknown[]){if(!q?.trim())return true;const t=fold(q.trim());return fields.some(f=>fold(f).includes(t))}

export function Filters({base,p,groups,search,children}:{base:string,p:Params,groups:Group[],search?:string,children?:ReactNode}){
const keep=Object.entries(p).filter(([k,v])=>v&&k!=='q'&&!RESET.includes(k))
const active=groups.some(g=>p[g.key]&&pick(p,g)===p[g.key])||!!p.q
return <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-[10px] border border-line bg-surface px-3 py-2.5">
{groups.map(g=>{const cur=pick(p,g)
return <div key={g.key} role="group" aria-label={g.label} className="flex flex-wrap items-center gap-1.5">
<span className="pr-0.5 text-[13px] text-muted">{g.label}</span>
{g.options.map(([v,l])=>{const on=cur===v
return <a key={l} href={link(base,p,{[g.key]:v})} aria-current={on?'true':undefined}
className={'inline-flex h-8 items-center rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-colors duration-150 hover:no-underline! '+(on?'border-[var(--ink)] bg-[var(--ink)] text-white!':'border-line bg-surface text-[var(--ink-2)]! hover:border-[var(--faint)]')}>{l}</a>})}
</div>})}
{children}
{search!==undefined&&<form action={base} className="flex flex-[1_1_220px] items-center justify-end gap-2" style={{minWidth:220}} role="search">
{keep.map(([k,v])=><input key={k} type="hidden" name={k} value={v}/>)}
<label className="relative w-full max-w-[280px]"><span className="sr-only">{search}</span>
<Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"/>
<input name="q" defaultValue={p.q??''} placeholder={search} className="!min-h-9 w-full !rounded-full !py-1.5 !pl-8 text-[13px]"/></label>
{active&&<a href={link(base,Object.fromEntries(Object.entries(p).filter(([k])=>['site','tab','vue'].includes(k))),{})} className="text-[13px] font-medium whitespace-nowrap">Effacer</a>}
</form>}
</div>}

/** Pied de liste : « 10 sur 523 » et « Voir plus ». */
export function More({base,p,total,count}:{base:string,p:Params,total:number,count:number}){
if(!total)return null
return <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-muted">
<span className="tabular-nums">{n(count)} sur {n(total)}</span>
{count<total&&<a className="btn !min-h-9 !text-[13px]" href={link(base,p,{lignes:String(count+PAGE)})+'#liste'}><ChevronDown size={15} aria-hidden/>Voir plus · {n(Math.min(PAGE,total-count))}</a>}
</div>}

/** Bloc replié « Voir le détail ». */
export function Detail({summary,children}:{summary:ReactNode,children:ReactNode}){
return <details className="group rounded-[10px] border border-line bg-surface">
<summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">{summary}<ChevronDown size={17} aria-hidden className="shrink-0 text-muted transition-transform duration-150 group-open:rotate-180"/></summary>
<div className="grid gap-4 border-t border-line p-4">{children}</div></details>}
