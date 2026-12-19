import {ArrowUpRight,type LucideIcon} from 'lucide-react'
import Evidence,{type Kind} from '@/components/Evidence'
import Proof from '@/components/Proof'
import type {Query} from '@/lib/queries'
// Tuiles chiffrées de l'espace Admin (Argent, Impact) : un chiffre, une phrase, un lien vers le détail.
export type Tile={href:string,Icon:LucideIcon,title:string,value:string,unit?:string,sub:string,kind:Kind,tone?:'loss'|'gain',src?:Query[]}
export default function Tiles({items}:{items:Tile[]}){
return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{items.map(t=><div key={t.title} className="card flex flex-col gap-2 p-5!">
<a href={t.href} className="group flex items-center justify-between gap-2 text-[13.5px] font-medium text-[var(--muted)] no-underline hover:text-[var(--ink)]"><span className="flex items-center gap-2"><t.Icon size={16} aria-hidden/>{t.title}</span><ArrowUpRight size={16} aria-hidden className="text-[var(--faint)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"/></a>
<p className="flex items-baseline gap-1.5"><b className={'text-[26px] leading-none font-semibold tracking-[-0.02em] tabular-nums '+(t.tone==='loss'?'text-loss':t.tone==='gain'?'text-gain':'')}>{t.value}</b>{t.unit&&<small className="text-sm font-medium text-[var(--muted)]">{t.unit}</small>}</p>
<p className="text-[13px] leading-snug text-[var(--muted)]">{t.sub}</p>
<div className="mt-auto flex items-center justify-between gap-2 pt-1"><Evidence kind={t.kind}/>{t.src&&<Proof keys={t.src}/>}</div>
</div>)}</div>}
