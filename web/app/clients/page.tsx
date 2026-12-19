import {Props,n,scope,siteName,euro} from '@/lib/format'
import {customers} from '@/lib/queries/customers'
import {Search,ChevronRight} from 'lucide-react'
import Pager,{pageNumber} from '@/components/Pager'
const TAGS=[['relancer','À relancer'],['gaz','Obligation F-gas'],['convertir','À convertir'],['renouveler','À renouveler']] as const
const TONE:Record<string,string>={relancer:'bg-[#fef3f2] text-[#b42318] ring-[#fbd3cf]',gaz:'bg-[#eef5fb] text-[#1f5f99] ring-[#c9dbeb]',convertir:'bg-[#fffaeb] text-[#b54708] ring-[#fde3b0]',renouveler:'bg-[#fffaeb] text-[#b54708] ring-[#fde3b0]'}
const COLS='md:grid-cols-[minmax(0,2.4fr)_70px_minmax(0,1.3fr)_76px_92px_96px_minmax(0,1.1fr)_16px]'
export default async function Clients({searchParams}:Props){
const p=await searchParams,s=scope(p),tag=TAGS.some(([k])=>k===p.tag)?p.tag:'',tri=['retard','score'].includes(p.tri)?p.tri:''
const rows=await customers(p.q||'',s,tag,tri,(pageNumber(p)-1)*50),total=rows[0]?.total
const link=(t:string)=>{const u=new URLSearchParams();if(s)u.set('site',s);if(p.q)u.set('q',p.q);if(t)u.set('tag',t);if(tri)u.set('tri',tri);const q=u.toString();return '/clients'+(q?'?'+q:'')}
return <>
<div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-[30px]! tracking-tight"><span className="tabular-nums">{n(total)}</span> fiches clients</h1><p className="mt-1 text-[15px] text-muted">{s?siteName(s):'Paris et Lyon'} · les doublons entre agences restent visibles, la fiche les signale.</p></div></div>
<section className="rounded-xl border border-line bg-white shadow-[0_1px_2px_rgb(16_24_40/.04)]">
<form className="flex flex-wrap items-center gap-2 border-b border-line p-3">{s&&<input name="site" type="hidden" value={s}/>}{tag&&<input name="tag" type="hidden" value={tag}/>}
<label className="relative min-w-[220px] flex-1"><span className="sr-only">Nom du client</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted!"/><input type="search" defaultValue={p.q} placeholder="Rechercher un client" name="q" className="w-full pl-9!"/></label>
<select name="tri" aria-label="Tri" defaultValue={tri}><option value="">Ordre alphabétique</option><option value="retard">Impayés décroissants</option><option value="score">Score décroissant</option></select>
<button className="primary">Rechercher</button></form>
<nav aria-label="Besoin" className="flex flex-wrap gap-2 px-3 py-2.5">{[['','Tous'] as const,...TAGS].map(([k,l])=><a key={k} href={link(k)} aria-current={tag===k?'page':undefined} className={'rounded-full border px-3 py-1 text-[13px] font-medium hover:no-underline! '+(tag===k?'border-[#1f5f99] bg-[#1f5f99] text-white!':'border-line text-[#3d4652]! hover:border-[#b9d1e6] hover:bg-[#f6f9fc]')}>{l}</a>)}</nav>
<div role="table" aria-label="Clients" className="border-t border-line">
<div role="row" className={'hidden gap-3 bg-[#f6f9fc] px-4 py-2.5 text-xs font-medium text-muted md:grid '+COLS}><span role="columnheader">Client</span><span role="columnheader">Agence</span><span role="columnheader">Secteur</span><span role="columnheader" className="text-right">Machines</span><span role="columnheader">Contrat</span><span role="columnheader">Score</span><span role="columnheader" className="text-right">Impayés TTC</span><span/></div>
{rows.map(r=>{const tags=[Number(r.late)>0&&'relancer',r.fgas_due>0&&'gaz',r.breakdowns>=3&&!r.tier&&'convertir',r.contract_at_risk&&'renouveler'].filter(Boolean) as string[]
return <a role="row" key={r.client_id} href={'/clients/'+r.client_id+(s?'?site='+s:'')} className={'group grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-[#eef0f3] px-4 py-3 text-sm text-[#14181f]! hover:bg-[#f6f9fc] hover:no-underline! md:py-2.5 '+COLS}>
<span role="cell" className="min-w-0"><span className="block truncate font-semibold text-[#1f5f99] group-hover:underline">{r.name}</span><span className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">{r.city}{tags.slice(0,2).map(t=><span key={t} className={'rounded px-1.5 text-[11px] font-medium leading-[18px] ring-1 ring-inset '+TONE[t]}>{TAGS.find(([k])=>k===t)![1]}</span>)}</span></span>
<span role="cell" className="hidden text-[#3d4652] md:block">{siteName(r.site)}</span>
<span role="cell" className="hidden truncate text-[#3d4652] md:block">{r.segment||'Secteur inconnu'}</span>
<span role="cell" className="hidden text-right tabular-nums md:block">{n(r.machines)}</span>
<span role="cell" className="hidden md:block">{r.tier?<span className="text-[#3d4652]">{r.tier}</span>:<span className="text-muted">Hors contrat</span>}</span>
<span role="cell" className="hidden items-center gap-2 md:flex" title="Score client sur 100"><span className={'w-6 text-right tabular-nums '+(r.score>=60?'font-semibold':'')}>{n(r.score)}</span><span className="h-1.5 w-12 overflow-hidden rounded-full bg-[#e8edf2]"><span className="block h-full rounded-full bg-[#1f5f99]" style={{width:Math.min(100,r.score)+'%'}}/></span></span>
<span role="cell" className={'text-right tabular-nums '+(Number(r.late)>0?'font-semibold text-[#b42318]':'text-muted')}>{Number(r.late)>0?euro(r.late):'—'}</span>
<ChevronRight size={16} className="hidden text-[#a3acb8]! md:block"/>
<span className="col-span-2 text-[13px] text-muted md:hidden">{siteName(r.site)} · {n(r.machines)} machine{r.machines>1?'s':''} · {r.tier||'Hors contrat'} · score {n(r.score)}</span>
</a>})}
{!rows.length&&<div className="px-6 py-12 text-center"><p className="font-medium">Aucun client trouvé.</p><a href={link('')} className="mt-1 inline-block text-sm">Effacer le filtre</a></div>}
</div></section>
<Pager p={p} total={total}/></>}
