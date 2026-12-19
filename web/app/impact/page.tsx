import {ChevronRight,Wallet,Workflow,ArrowUpRight,Building2} from 'lucide-react'
import {type Props,scope,siteName,n,large} from '@/lib/format'
import {impact,type Impact} from '@/lib/queries/impact'
import {agentCounts} from '@/lib/queries/actions'
import {AGENT} from '@/lib/labels'
import {ImpactKpis,NoJobLost,ImpactTeams,ImpactSources} from '@/components/Impact'
import Tiles from '@/components/admin/Tiles'
import Evidence from '@/components/Evidence'
import PageHero from '@/components/PageHero'
import {cashTiles} from '../argent/data'
export const metadata={title:'Impact · Brévane Sentinel'}
// Accueil de l'espace Admin (patron, data analysts) : 4 KPI en grand, puis trois blocs repliables.
const name=(a:string)=>(AGENT as Record<string,string>)[a]?.replace(/^Agent /,'')??a
function Fold({id,Icon,title,hint,open=false,children}:{id:string,Icon:typeof Wallet,title:string,hint:React.ReactNode,open?:boolean,children:React.ReactNode}){
return <details id={id} open={open} className="group scroll-mt-20 rounded-[10px] border border-line bg-surface">
<summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[var(--ink)] hover:no-underline"><span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1"><b className="flex items-center gap-2 text-[17px] font-semibold text-[var(--ink)]!"><Icon size={18} aria-hidden/>{title}</b><small className="text-sm text-muted">{hint}</small></span><ChevronRight size={18} className="shrink-0 transition-transform group-open:rotate-90" aria-hidden/></summary>
<div className="grid gap-4 border-t border-line px-5 py-5">{children}</div></details>}
export default async function ImpactPage({searchParams}:Props){
const s=scope(await searchParams)
const [d,counts,money,paris,lyon]=await Promise.all([impact(s),agentCounts(s),cashTiles(s),impact('idf'),impact('lyon')])
const link=(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const agents=Object.entries(counts).sort((a,b)=>b[1].total-a[1].total)
const total=agents.reduce((v,[,c])=>v+c.total,0),pending=agents.reduce((v,[,c])=>v+c.pending,0)
const rows:[string,(x:Impact)=>string][]=[['Heures rendues',x=>n(x.hours,0)+' h'],['Argent sécurisé',x=>large(Math.round(x.secured))],['Argent identifié, à valider',x=>large(Math.round(x.identified))],['Actions préparées',x=>n(x.prepared)],['En attente de décision',x=>n(x.pending)],['Décisions humaines',x=>n(x.humanPct,0)+' %']]
return <>
<PageHero art="cockpit" eyebrow="Espace Admin" title="Ce que Sentinel rapporte" sub={<>Temps et argent rendus à vos équipes · {siteName(s??'')} · au 1er décembre 2026</>}/>
<ImpactKpis d={d} hero/>
<NoJobLost/>
<Fold id="argent" Icon={Wallet} title="Où va l’argent" hint={<>Non facturé, impayés, garanties, F-gas</>} open>
<Tiles items={money}/>
<p className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium"><a href={link('/argent?tab=cash')}>Cash</a><a href={link('/argent?tab=devis')}>Devis</a><a href={link('/argent?tab=commercial')}>Commercial</a><a href={link('/')}>Plan de sauvegarde</a></p>
</Fold>
<Fold id="agents" Icon={Workflow} title="Ce que font les agents" hint={<>{n(total)} actions préparées · {n(pending)} à valider</>}>
<ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">{agents.map(([a,c])=><li key={a}><a href={link('/agents?agent='+a)} className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5 text-sm no-underline hover:bg-[var(--sunken)]"><span className="truncate font-medium text-[var(--ink)]">{name(a)}</span><span className="shrink-0 tabular-nums text-muted"><b className="font-semibold text-[var(--ink)]">{n(c.total)}</b>{c.pending?<> · {n(c.pending)} à valider</>:null}</span></a></li>)}</ul>
<ImpactTeams d={d}/>
<ImpactSources d={d}/>
<a href={link('/agents')} className="flex items-center gap-1.5 text-sm font-medium">Ouvrir le journal des décisions<ArrowUpRight size={15} aria-hidden/></a>
</Fold>
<Fold id="sites" Icon={Building2} title="Paris contre Lyon" hint={<>Les mêmes indicateurs, agence par agence</>}>
<div><table className="w-full text-sm">
<thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 pr-3 font-medium">Indicateur</th><th className="px-3 py-2 text-right font-medium">Paris</th><th className="px-3 py-2 text-right font-medium">Lyon</th></tr></thead>
<tbody>{rows.map(([label,f])=><tr key={label} className="border-b border-[var(--line-soft)] last:border-0"><td className="py-2.5 pr-3">{label}</td><td className="px-3 py-2.5 text-right font-medium tabular-nums">{f(paris)}</td><td className="px-3 py-2.5 text-right font-medium tabular-nums">{f(lyon)}</td></tr>)}
<tr><td className="py-2.5 pr-3">Délai du bon à la facture <Evidence kind="mesure" note="Lyon : saisie du bon papier. Paris : visite → facture rattachée."/></td><td className="px-3 py-2.5 text-right font-medium tabular-nums">{n(d.paris.days,1)} j</td><td className="px-3 py-2.5 text-right font-medium tabular-nums">{n(d.lyon.days,1)} j</td></tr></tbody></table></div>
<a href="/?vue=agences#analyse" className="flex items-center gap-1.5 text-sm font-medium">Comparer les agences en détail (non facturé, premier passage, renouvellements…)<ArrowUpRight size={15} aria-hidden/></a>
</Fold>
</>}
