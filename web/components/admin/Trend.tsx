import {TrendingDown,TrendingUp,ChevronRight,type LucideIcon} from 'lucide-react'
import Evidence,{type Kind} from '@/components/Evidence'
// Carte de suivi d'un KPI de l'espace Admin : valeur actuelle, cible, tendance, courbe mensuelle réelle (SVG natif),
// données et requête SQL dépliables. Une seule mesure par graphique (jamais de double axe).
export type Point={label:string,v:number|null,tip?:string}
export type TrendProps={Icon:LucideIcon,title:string,kind:Kind,note:string,value:string,unit?:string,
  delta?:{text:string,good:boolean},target?:{v:number,label:string},sub:React.ReactNode,points:Point[],fmt:(v:number)=>string,
  caption:string,sql:string,cols?:[string,string][]}
const W=300,H=112,PX=4,PT=10,PB=6
export default function Trend({Icon,title,kind,note,value,unit,delta,target,sub,points,fmt,caption,sql}:TrendProps){
const vals=points.map(p=>p.v).filter((v):v is number=>v!=null)
const max=Math.max(...vals,target?.v??0)*1.12||1
const x=(i:number)=>PX+(points.length<2?0:i*(W-2*PX)/(points.length-1))
const y=(v:number)=>PT+(H-PT-PB)*(1-v/max)
const segs:string[]=[];let cur=''
points.forEach((p,i)=>{if(p.v==null){if(cur)segs.push(cur);cur='';return}cur+=(cur?'L':'M')+x(i).toFixed(1)+' '+y(p.v).toFixed(1)});if(cur)segs.push(cur)
const lastI=points.findLastIndex(p=>p.v!=null),last=points[lastI]
const step=(W-2*PX)/Math.max(1,points.length-1)
return <article className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-line bg-surface p-5">
<header className="flex items-start justify-between gap-3"><h3 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink)]"><span className="grid size-7 shrink-0 place-items-center rounded-md bg-[var(--sunken)]"><Icon size={15} aria-hidden/></span>{title}</h3><Evidence kind={kind} note={note}/></header>
<div className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><b className="text-[30px] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value}</b>{unit&&<span className="text-sm font-medium text-muted">{unit}</span>}
{delta&&<span className={'ml-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium '+(delta.good?'bg-[var(--gain-soft)] text-[var(--gain)]':'bg-[var(--loss-soft)] text-[var(--loss)]')}>{delta.text.startsWith('+')?<TrendingUp size={13} aria-hidden/>:<TrendingDown size={13} aria-hidden/>}{delta.text}<span className="sr-only">{delta.good?' (amélioration)':' (dégradation)'}</span></span>}</div>
<p className="text-[13px] leading-snug text-muted">{sub}</p>
<figure className="m-0" aria-label={title+' : '+caption}>
<svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full overflow-visible" role="img" aria-label={caption}>
<line x1={PX} x2={W-PX} y1={y(0)} y2={y(0)} stroke="var(--accent-line)" strokeWidth={1} vectorEffect="non-scaling-stroke"/>
{target&&<g><line x1={PX} x2={W-PX} y1={y(target.v)} y2={y(target.v)} stroke="var(--action)" strokeWidth={1.25} strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/>
<text x={W-PX} y={y(target.v)-4} textAnchor="end" fontSize={9} fontWeight={500} fill="var(--action)">Cible {target.label}</text></g>}
{segs.map((d,i)=><path key={i} d={d} fill="none" stroke="var(--slate)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>)}
{last&&last.v!=null&&<circle cx={x(lastI)} cy={y(last.v)} r={3.5} fill="var(--ink)" stroke="var(--surface)" strokeWidth={2}/>}
{points.map((p,i)=><g key={p.label} className="group/pt">
<rect x={x(i)-step/2} y={0} width={step} height={H} fill="transparent"><title>{p.label} : {p.v==null?'pas de donnée':fmt(p.v)}{p.tip?' · '+p.tip:''}</title></rect>
{p.v!=null&&<circle cx={x(i)} cy={y(p.v)} r={3} fill="var(--ink)" className="pointer-events-none opacity-0 group-hover/pt:opacity-100"/>}
</g>)}
</svg>
<figcaption className="mt-1 flex justify-between text-[11.5px] text-muted"><span>{points[0]?.label}</span><span>{caption}</span><span>{points.at(-1)?.label}</span></figcaption>
</figure>
<details className="group mt-auto rounded-md border border-[var(--line-soft)]">
<summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-[12.5px] font-medium">Données et source SQL<ChevronRight size={14} aria-hidden className="transition-transform group-open:rotate-90"/></summary>
<div className="grid gap-2 border-t border-[var(--line-soft)] p-3">
<table className="w-full text-[12px]"><thead><tr className="text-left text-muted"><th className="py-1 font-medium">Période</th><th className="py-1 text-right font-medium">Valeur</th><th className="py-1 pl-3 text-right font-medium">Détail</th></tr></thead>
<tbody>{points.map(p=><tr key={p.label} className="border-t border-[var(--line-soft)]"><td className="py-1">{p.label}</td><td className="py-1 text-right tabular-nums">{p.v==null?'—':fmt(p.v)}</td><td className="py-1 pl-3 text-right text-muted tabular-nums">{p.tip??''}</td></tr>)}</tbody></table>
<pre className="soft overflow-x-auto p-3 text-[11px] whitespace-pre-wrap break-all">{sql}</pre>
</div></details>
</article>}
