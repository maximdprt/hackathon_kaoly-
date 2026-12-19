import {Props,n,scope,siteName,euro,large} from '@/lib/format'
import {Search,ChevronRight,List,Map as MapIcon} from 'lucide-react'
import ClientMap from '@/components/map/MapView'
import Pager,{pageNumber} from '@/components/Pager'
import PageHero,{Empty} from '@/components/PageHero'
import {Kpi,KpiRow,Select,More} from '@/components/machines/ui'
import {clientList,clientKpis,clientSegments,clientPoints,SCORES,LIST_SQL,KPI_SQL,POINTS_SQL} from './query'
const TAGS=[['relancer','À relancer'],['gaz','Obligation F-gas'],['convertir','À convertir'],['renouveler','À renouveler']] as const
const TONE:Record<string,string>={relancer:'bg-[var(--loss-soft)] text-[var(--loss)] ring-[var(--loss-line)]',gaz:'bg-[var(--sunken)] text-[var(--slate)] ring-[var(--accent-line)]',convertir:'bg-[var(--pending-soft)] text-[var(--pending)] ring-[var(--pending-line)]',renouveler:'bg-[var(--pending-soft)] text-[var(--pending)] ring-[var(--pending-line)]'}
const COLS='md:grid-cols-[minmax(0,2.4fr)_minmax(0,1.2fr)_96px_104px_minmax(0,1fr)_16px]'
export default async function Clients({searchParams}:Props){
const p=await searchParams,s=scope(p),tag=TAGS.some(([k])=>k===p.tag)?p.tag:'',tri=['retard','score'].includes(p.tri)?p.tri:''
const contrat=['sous','hors'].includes(p.contrat)?p.contrat:null,score=(p.score in SCORES?p.score:null) as keyof typeof SCORES|null
const carte=p.vue==='carte',vue=carte?'carte':''
const plus=!carte&&(p.plus==='1'||pageNumber(p)>1),limit=plus?50:10
const [segments,kpi]=await Promise.all([clientSegments(s),clientKpis(s)])
const segment=segments.some(r=>r.segment===p.segment)?p.segment:null
const [rows,geo]=await Promise.all([carte?Promise.resolve([]):clientList({q:p.q||'',site:s,tag,tri,segment,contrat,score,limit,offset:plus?(pageNumber(p)-1)*50:0}),carte?clientPoints({q:p.q||'',site:s,tag,segment,contrat,score}):Promise.resolve(null)])
const total=geo?geo.total:rows[0]?.total??0
const state:Record<string,string>={};for(const [k,v] of Object.entries({site:s,q:p.q,tag,tri,segment,contrat,score,vue}))if(v)state[k]=v
const link=(over:Record<string,string>)=>{const u=new URLSearchParams({...state,...over});for(const [k,v] of [...u])if(!v)u.delete(k);const q=u.toString();return '/clients'+(q?'?'+q:'')}
const filtered=!!(p.q||tag||segment||contrat||score)
return <>
<PageHero art="clients" eyebrow="Clients" title={<><span className="tabular-nums">{n(kpi.total)}</span> fiches clients</>} sub={<>{s?siteName(s):'Paris et Lyon'} · les doublons entre agences restent signalés sur la fiche.</>}/>
<KpiRow label="Indicateurs clients">
<Kpi href={link({tag:'relancer',tri:'retard'})} active={tag==='relancer'} label="À relancer" kind="prouve" tone="loss" value={large(kpi.late_ttc)} sub={<>{n(kpi.to_chase)} clients en retard de paiement</>}/>
<Kpi href={link({tag:'gaz'})} active={tag==='gaz'} label="Obligation F-gas" kind="mesure" value={n(kpi.fgas)} sub="clients avec un contrôle en retard"/>
<Kpi href={link({contrat:'hors'})} active={contrat==='hors'} label="Sans contrat actif" kind="prouve" value={n(kpi.no_contract)} sub={<>sur {n(kpi.total)} clients</>}/>
<Kpi href={link({score:'haut',tri:'score'})} active={score==='haut'} label="Prioritaires" kind="mesure" value={n(kpi.priority)} sub="score de 60 ou plus" source={<details className="source"><summary>Source ↗</summary><pre className="soft mt-2 max-h-80 overflow-auto rounded-md p-3 whitespace-pre-wrap break-all text-xs">{KPI_SQL}</pre></details>}/>
</KpiRow>
<section className="rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(16_24_40/.04)]">
<form className="flex flex-wrap items-center gap-2 border-b border-line p-3" aria-label="Filtres"><input type="checkbox" id="fx-clients" className="fx-toggle" defaultChecked={!!(segment||contrat||score)}/>{s&&<input name="site" type="hidden" value={s}/>}{tag&&<input name="tag" type="hidden" value={tag}/>}{carte&&<input name="vue" type="hidden" value="carte"/>}
<label className="fx-search relative min-w-[200px] flex-1"><span className="sr-only">Nom du client</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted!"/><input type="search" defaultValue={p.q} placeholder="Rechercher un client" name="q" className="w-full pl-9!"/></label>
<label htmlFor="fx-clients" className="fx-label btn">Filtres</label><div className="fx contents"><Select name="segment" label="Secteur" value={segment||''} options={[['','Tous secteurs'],...segments.map(r=>[r.segment,r.segment+' · '+n(r.n)] as [string,string])]}/>
<Select name="contrat" label="Contrat" value={contrat||''} options={[['','Tout contrat'],['sous','Sous contrat'],['hors','Hors contrat']]}/>
<Select name="score" label="Score" value={score||''} options={[['','Tout score'],...Object.entries(SCORES).map(([k,v])=>[k,'Score '+v[2].toLowerCase()] as [string,string])]}/>
{!carte&&<Select name="tri" label="Tri" value={tri} options={[['','A → Z'],['retard','Impayés décroissants'],['score','Score décroissant']]}/>}
<button className="primary">Filtrer</button>{filtered&&<a className="btn" href={link({q:'',tag:'',segment:'',contrat:'',score:'',tri:''})}>Effacer</a>}</div></form>
<nav aria-label="Étiquette" className="flex flex-wrap items-center gap-2 px-3 py-2.5">{[['','Tous'] as const,...TAGS].map(([k,l])=><a key={k} href={link({tag:k})} aria-current={tag===k?'page':undefined} className={'rounded-full border px-3 py-1 text-[13px] font-medium hover:no-underline! '+(tag===k?'border-[var(--slate)] bg-[var(--slate)] text-white!':'border-line text-[var(--ink-3)]! hover:border-[var(--accent-line)] hover:bg-[var(--subtle)]')}>{l}</a>)}
<span className="ml-auto text-[13px] text-muted tabular-nums">{n(total)} client{total>1?'s':''}{filtered?' filtrés':''}{geo&&geo.unplaced>0?<> · {n(geo.points.length)} sur la carte</>:null}</span>
<span role="group" aria-label="Affichage" className="inline-flex rounded-md bg-[var(--sunken)] p-0.5">{([['','Liste',List],['carte','Carte',MapIcon]] as const).map(([k,l,I])=><a key={k} href={link({vue:k,plus:''})} aria-current={vue===k?'page':undefined} className={'inline-flex min-h-8 items-center gap-1.5 rounded-[5px] px-2.5 text-[13px] font-medium hover:no-underline! '+(vue===k?'bg-[var(--surface)] text-[var(--ink)]! shadow-[0_1px_2px_rgb(15_23_42/.08)]':'text-[var(--muted)]! hover:text-[var(--ink)]!')}><I size={15} aria-hidden/>{l}</a>)}</span></nav>
{geo?<><ClientMap points={geo.points} unplaced={geo.unplaced} tag={tag} site={s} query={link({q:'',tag:'',segment:'',contrat:'',score:''})}/>
<details className="source border-t border-line px-4 py-2.5 text-[13px]"><summary>Source ↗</summary><pre className="soft mt-2 max-h-80 overflow-auto rounded-md p-3 whitespace-pre-wrap break-all text-xs">{POINTS_SQL(tag)}</pre></details></>:<>
<div role="table" aria-label="Clients" className="border-t border-line">
<div role="row" className={'hidden gap-3 bg-[var(--subtle)] px-4 py-2.5 text-xs font-medium text-muted md:grid '+COLS}><span role="columnheader">Client</span><span role="columnheader">Secteur</span><span role="columnheader">Contrat</span><span role="columnheader">Score</span><span role="columnheader" className="text-right">Impayés TTC</span><span/></div>
{rows.map(r=>{const tags=[Number(r.late)>0&&'relancer',r.fgas_due>0&&'gaz',r.breakdowns>=3&&!r.tier&&'convertir',r.contract_at_risk&&'renouveler'].filter(Boolean) as string[]
return <a role="row" key={r.client_id} href={'/clients/'+r.client_id+(s?'?site='+s:'')} className={'group grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-[var(--line-soft)] px-4 py-3 text-sm text-[var(--ink)]! hover:bg-[var(--subtle)] hover:no-underline! md:py-2.5 '+COLS}>
<span role="cell" className="min-w-0"><span className="block truncate font-semibold text-[var(--slate)] group-hover:underline">{r.name}</span><span className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">{r.city} · {siteName(r.site)}{tags.slice(0,2).map(t=><span key={t} className={'rounded px-1.5 text-[11px] font-medium leading-[18px] ring-1 ring-inset '+TONE[t]}>{TAGS.find(([k])=>k===t)![1]}</span>)}</span></span>
<span role="cell" className="hidden truncate text-[var(--ink-3)] md:block">{r.segment||'Secteur inconnu'}</span>
<span role="cell" className="hidden md:block">{r.tier?<span className="text-[var(--ink-3)]">{r.tier}</span>:<span className="text-muted">Hors contrat</span>}</span>
<span role="cell" className="hidden items-center gap-2 md:flex" title="Score client sur 100"><span className={'w-6 text-right tabular-nums '+(r.score>=60?'font-semibold':'')}>{n(r.score)}</span><span className="h-1.5 w-12 overflow-hidden rounded-full bg-[var(--sunken)]"><span className="block h-full rounded-full bg-[var(--slate)]" style={{width:Math.min(100,r.score)+'%'}}/></span></span>
<span role="cell" className={'text-right tabular-nums '+(Number(r.late)>0?'font-semibold text-[var(--loss)]':'text-muted')}>{Number(r.late)>0?euro(r.late):'—'}</span>
<ChevronRight size={16} className="hidden text-[var(--faint)]! md:block"/>
<span className="col-span-2 text-[13px] text-muted md:hidden">{r.tier||'Hors contrat'} · score {n(r.score)} · {n(r.machines)} machine{r.machines>1?'s':''}</span>
</a>})}
{!rows.length&&<Empty art="clients" title="Aucun client trouvé."><a href={s?'/clients?site='+s:'/clients'} className="text-sm">Effacer les filtres</a></Empty>}
</div>
{!plus&&<More href={link({plus:'1'})} shown={rows.length} total={total}/>}
<details className="source border-t border-line px-4 py-2.5 text-[13px]"><summary>Source ↗</summary><pre className="soft mt-2 max-h-80 overflow-auto rounded-md p-3 whitespace-pre-wrap break-all text-xs">{LIST_SQL(tag,tri)}</pre></details></>}
</section>
{plus&&<Pager p={{...state,plus:'1',...(p.page?{page:p.page}:{})}} total={total}/>}</>}
