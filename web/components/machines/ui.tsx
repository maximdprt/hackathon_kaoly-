import type {ReactNode} from 'react'
import {ChevronDown} from 'lucide-react'
import Evidence,{type Kind} from '@/components/Evidence'
import {n} from '@/lib/format'

// Petits blocs partagés par /clients, /machines et leurs fiches (passe concision, spec 10).

// Indicateur cliquable : libellé, étiquette de preuve, chiffre, une ligne de contexte.
export function Kpi({href,label,value,sub,kind,tone,active,source}:{href:string,label:string,value:ReactNode,sub?:ReactNode,kind:Kind,tone?:'loss'|'gain',active?:boolean,source?:ReactNode}){
return <div className={'card tile relative p-0! '+(active?'border-[var(--slate)]! ring-1 ring-[var(--slate)]':'')}>
<a href={href} aria-current={active?'true':undefined} className="flex flex-col gap-1 px-[18px] pt-4 pb-3 text-[var(--ink)]! hover:no-underline!">
<span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13.5px] font-medium text-[var(--muted)]"><span className="[overflow-wrap:normal]">{label}</span><Evidence kind={kind}/></span>
<strong className={'tabular-nums '+(tone==='loss'?'text-[var(--loss)]':tone==='gain'?'text-[var(--gain)]':'')}>{value}</strong>
{sub&&<small className="text-[var(--muted)]">{sub}</small>}
</a>
{source&&<div className="px-[18px] pb-3 text-[13px]">{source}</div>}
</div>}

export function KpiRow({label,children,cols=4}:{label:string,children:ReactNode,cols?:3|4}){
return <section aria-label={label} className={'kpi-row grid grid-cols-2 gap-3 '+(cols===3?'lg:grid-cols-3':'lg:grid-cols-4')}>{children}</section>}

// Onglets pilotés par l'URL (?tab=), sans JavaScript.
export function Tabs({tabs,current,href}:{tabs:{id:string,label:string,count?:number}[],current:string,href:(id:string)=>string}){
return <nav aria-label="Sections de la fiche" className="-mb-px flex gap-1 overflow-x-auto border-b border-line">
{tabs.map(t=>{const on=t.id===current
return <a key={t.id} href={href(t.id)} aria-current={on?'page':undefined} className={'inline-flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-3 text-sm font-medium whitespace-nowrap hover:no-underline! '+(on?'border-[var(--ink)] text-[var(--ink)]!':'border-transparent text-[var(--muted)]! hover:text-[var(--ink)]!')}>
{t.label}{t.count!=null&&<span className={'rounded-full px-1.5 text-xs tabular-nums leading-5 '+(on?'bg-[var(--ink)] text-white':'bg-[var(--sunken)] text-[var(--muted)]')}>{n(t.count)}</span>}</a>})}
</nav>}

// Sélecteur compact de la barre de filtres.
export function Select({name,label,value,options}:{name:string,label:string,value:string,options:[string,string][]}){
return <label className="relative inline-flex"><span className="sr-only">{label}</span>
<select name={name} defaultValue={value} aria-label={label} className={'appearance-none pr-8! '+(value?'border-[var(--slate)]! font-medium text-[var(--ink)]':'text-[var(--ink-2)]')}>
{options.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
<ChevronDown size={15} aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]!"/></label>}

// « Voir plus » : passe de 10 à 50 lignes (puis pagination).
export function More({href,shown,total}:{href:string,shown:number,total:number}){
return total>shown?<div className="border-t border-line px-4 py-3 text-center"><a href={href} className="inline-flex items-center gap-1 text-sm font-medium">Voir plus <span className="text-[var(--muted)] font-normal">· {n(total-shown)} autres</span><ChevronDown size={15} aria-hidden/></a></div>:null}
