import {sql} from '@/lib/db'
import {agentCounts} from '@/lib/queries/actions'
import {Props,Params,scope,n,euro,siteName} from '@/lib/format'
import {AGENT,AGENT_STATUS,CORE_AGENTS,CORE_KEYS} from '@/lib/labels'
import {business} from '@/lib/config/business'
import {Wrench,Package,ReceiptText,FileText,Thermometer,Mail,Database,UserCheck,ScrollText,Search,ChevronLeft,ChevronRight,ChevronDown,X} from 'lucide-react'
import Run from '@/components/Run'
import Decision from '@/components/Decision'
import {AgentIcon} from '@/components/AgentIcon'
import PageHero,{Empty} from '@/components/PageHero'
const day=(v:unknown)=>new Date(String(v instanceof Date?v.toISOString():v)).toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long',year:'numeric'})
const SOURCES=[['Interventions',Wrench],['Pièces',Package],['Factures',ReceiptText],['Contrats',FileText],['Parc machines',Thermometer],['Courriels, appels',Mail]] as const
const PITCH=46,ROW=40,PAGE=10
const PERIODS={'1':'Aujourd’hui','7':'7 derniers jours','30':'30 derniers jours'} as const
const SORTS={date:'Plus récentes',montant:'Montant',echeance:'Échéance'} as const
const pick=<T extends object>(map:T,v?:string)=>(v&&Object.hasOwn(map,v)?v:null) as keyof T|null
export default async function Journal({searchParams}:Props){
const p=await searchParams,s=scope(p),m=business.minutes
const agent=pick(AGENT,p.agent) as string|null,status=pick(AGENT_STATUS,p.status) as string|null,period=pick(PERIODS,p.periode) as string|null,sort=(pick(SORTS,p.tri)||'date') as keyof typeof SORTS
const client=(p.client||'').trim().slice(0,60)||null,page=Math.max(1,Math.min(10000,parseInt(p.page)||1))
const order=sort==='montant'?sql`a.amount_eur desc nulls last, a.id desc`:sort==='echeance'?sql`a.due_on asc nulls last, a.priority desc, a.id desc`
:sql`a.created_at::date desc, row_number() over (partition by a.agent order by a.priority desc, a.id), a.priority desc, a.id desc`
const [rows,counts,[stats]]=await Promise.all([sql`select a.*,c.name as client_name,count(*) over()::int total from brevane.agent_actions a left join brevane.clients c on c.client_id=a.client_id
where (${s}::text is null or a.site=${s}) and (${agent}::text is null or a.agent=${agent}) and a.agent = any(${CORE_KEYS}) and (${status}::text is null or a.status=${status})
and (${period}::int is null or (a.created_at at time zone 'Europe/Paris')::date > (now() at time zone 'Europe/Paris')::date - ${period}::int)
and (${client}::text is null or c.name ilike '%'||${client}::text||'%')
order by ${order} limit ${PAGE} offset ${(page-1)*PAGE}`.then(r=>Array.from(r,x=>({...x,id:String(x.id)}) as Record<string,any>)),agentCounts(s),sql`
select count(*) filter(where (created_at at time zone 'Europe/Paris')::date=(now() at time zone 'Europe/Paris')::date) today,
count(*) filter(where status='en_attente') pending,
count(*) filter(where status='validee') validated,
sum(amount_eur) filter(where status='validee' and agent<>'relances' and not recurring) ht,
sum(amount_eur) filter(where status='validee' and agent='relances') ttc,
sum(amount_eur) filter(where status='validee' and recurring) annual,
sum(case agent when 'facturation' then ${m.facturation}::int when 'garanties' then ${m.garanties}::int when 'relances' then ${m.relances}::int else 0 end) filter(where status='validee') minutes
from brevane.agent_actions where (${s}::text is null or site=${s}) and agent = any(${CORE_KEYS})`])
const current:Params={...(s?{site:s}:{}),...(agent?{agent}:{}),...(status?{status}:{}),...(period?{periode:period}:{}),...(sort!=='date'?{tri:sort}:{}),...(client?{client}:{})}
const link=(q:Record<string,string|null>)=>{const u=new URLSearchParams();for(const [k,v] of Object.entries({...current,...q}))if(v)u.set(k,v);const t=u.toString();return '/agents'+(t?'?'+t:'')}
const total=Number(rows[0]?.total||0),pages=Math.ceil(total/PAGE),filtered=!!(agent||status||period||client||sort!=='date')
const tiles:[string,string,string,string][]=[
['À valider',n(stats.pending),n(stats.today)+' préparées aujourd’hui',Number(stats.pending)>0?'text-[var(--pending)]':''],
['Validées',n(stats.validated),'par l’équipe',Number(stats.validated)>0?'text-gain':''],
['Montants validés',euro(stats.ht),'HT · relances '+euro(stats.ttc)+' TTC',''],
['Temps gagné',n(stats.minutes)+' min','estimé, actions validées','']]
const groups:{day:string,items:typeof rows}[]=[]
for(const a of rows){const d=sort==='date'?day(a.created_at):'',g=groups.at(-1);if(g&&g.day===d)g.items.push(a);else groups.push({day:d,items:[a]})}
const agents=CORE_KEYS,H=(agents.length-1)*PITCH+ROW
const field='fx h-10! min-h-0! py-0! text-sm max-sm:flex-1 max-sm:basis-[calc(50%-4px)]'
return <>
<PageHero art="agents" eyebrow="À valider" title="Ce que les agents ont préparé" sub={<>{s?siteName(s)+' · ':''}6 agents, un par vrai problème du terrain : rapport vocal, facturation, garanties, devis, pièces, service client. Chaque action attend votre accord. Rien ne part sans validation humaine.</>}><Run site={s} agent={agent||undefined}/></PageHero>

<section aria-label="Compteurs" className="m-hide grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-surface shadow-[var(--shadow-xs)] xl:grid-cols-4">
{tiles.map(([l,v,sub,tone],i)=><div key={l} className={'border-line px-5 py-4 '+(i<2?'max-xl:border-b ':'')+(i%2===0?'border-r ':'xl:border-r ')+(i===3?'xl:border-r-0':'')}>
<p className="text-[13px] text-muted">{l}</p>
<p className={'mt-1 text-[26px] font-semibold leading-tight tracking-tight tabular-nums '+tone}>{v}</p>
<p className="mt-0.5 text-xs text-muted">{sub}</p></div>)}
</section>

<section className="min-w-0 rounded-xl border border-line bg-surface shadow-[var(--shadow-xs)]">
<form action="/agents" className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">{s&&<input type="hidden" name="site" value={s}/>}<input type="checkbox" id="fx-agents" className="fx-toggle" defaultChecked={!!(agent||period||client||sort!=='date'||(status&&status!=='en_attente'))}/>
<label className="fx-search relative min-w-[180px] flex-1 basis-[200px]"><span className="sr-only">Rechercher un client</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted!"/>
<input type="search" name="client" defaultValue={client||''} placeholder="Rechercher un client" className="h-10! min-h-0! py-0! text-sm w-full pl-9!"/></label><label htmlFor="fx-agents" className="fx-label btn">Filtres</label>
<select name="agent" aria-label="Agent" defaultValue={agent||''} className={field}><option value="">Tous les agents</option>{Object.entries(AGENT).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
<select name="status" aria-label="Statut" defaultValue={status||''} className={field}><option value="">Tous les statuts</option>{Object.entries(AGENT_STATUS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
<select name="periode" aria-label="Période" defaultValue={period||''} className={field}><option value="">Toute période</option>{Object.entries(PERIODS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
<select name="tri" aria-label="Trier par" defaultValue={sort} className={field}>{Object.entries(SORTS).map(([v,l])=><option key={v} value={v}>{'Tri : '+l}</option>)}</select>
<button className={field+' primary'}>Filtrer</button>
{filtered&&<a href={link({agent:null,status:null,periode:null,tri:null,client:null,page:null})} className="flex items-center gap-1 text-sm"><X size={14}/>Effacer</a>}
</form>
<div className="flex items-center justify-between px-5 pt-4 text-sm text-muted"><span className="tabular-nums">{n(total)} actions{filtered?' pour cette sélection':''}</span>{pages>1&&<span className="tabular-nums">Page {n(page)} sur {n(pages)}</span>}</div>
<div className="space-y-6 p-3 sm:p-5">
{groups.map((g,i)=><div key={g.day+i} className="space-y-3">{g.day&&<h3 className="flex items-center gap-3 text-[13px]! font-medium! text-muted"><span className="first-letter:uppercase">{g.day}</span><span className="h-px flex-1 bg-line"/><span className="tabular-nums">{n(g.items.length)}</span></h3>}
{g.items.map(a=><Decision key={a.id} a={a}/>)}</div>)}
{!rows.length&&<div className="rounded-xl border border-dashed border-line bg-surface"><Empty art="agents" title="Aucune action pour cette sélection."><a href={link({agent:null,status:null,periode:null,tri:null,client:null,page:null})} className="text-sm">Voir toutes les actions</a></Empty></div>}
{pages>1&&<nav className="pager" aria-label="Pagination">{page>1?<a className="btn" href={link({page:String(page-1)})}><ChevronLeft size={16}/>Précédent</a>:<span className="btn off" aria-hidden>Précédent</span>}<small>{n((page-1)*PAGE+1)}–{n(Math.min(total,page*PAGE))} sur {n(total)}</small>{page<pages?<a className="btn" href={link({page:String(page+1)})}>Suivant<ChevronRight size={16}/></a>:<span className="btn off" aria-hidden>Suivant</span>}</nav>}
</div>
</section>

<details className="group rounded-xl border border-line bg-surface shadow-[var(--shadow-xs)]">
<summary className="flex items-center justify-between gap-3 px-5 py-4 text-[15px] font-medium text-[var(--ink)]! hover:no-underline!"><span>Schéma des agents et sources</span><ChevronDown size={18} className="transition-transform group-open:rotate-180 motion-reduce:transition-none"/></summary>
<div className="grid gap-8 border-t border-line p-5 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
<div className="flex flex-col">
<p className="text-xs font-medium text-muted">Sources Brévane</p>
<ul className="mt-2 grid grid-cols-2 gap-1.5">{SOURCES.map(([l,Icon])=><li key={l} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[13px]"><Icon size={15} strokeWidth={1.75} className="shrink-0 text-muted!"/>{l}</li>)}</ul>
<svg aria-hidden viewBox="0 0 300 30" className="block h-[30px] w-full" preserveAspectRatio="none"><path d="M75 0V10H225V0M150 10V28" fill="none" stroke="var(--faint)" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/></svg>
<div className="flex items-center gap-3 rounded-lg border border-[var(--accent-line)] bg-[var(--sunken)] px-3 py-2.5"><Database size={18} strokeWidth={1.75}/><div><p className="text-sm font-semibold leading-tight">Base commune Brévane</p><p className="text-xs text-muted">Paris et Lyon réunis</p></div></div>
<svg aria-hidden width="12" height="26" viewBox="0 0 12 26" className="mx-auto block"><path d="M6 0v22M2 18l4 4 4-4" fill="none" stroke="var(--faint)" strokeWidth="1.25"/></svg>
<p className="mb-2 flex items-center justify-between text-xs font-medium text-muted"><span>{n(agents.length)} agents IA</span><span>à valider</span></p>
<div className="relative pr-6">
<ul className="space-y-1.5">{agents.map(k=>{const c=counts[k],on=agent===k
return <li key={k}><a href={link({agent:on?null:k,page:null})} aria-current={on?'true':undefined} className={'flex h-10 items-center gap-2.5 rounded-lg border px-2 text-sm font-medium text-[var(--ink)]! hover:no-underline! '+(on?'border-[var(--slate)] bg-[var(--sunken)]':'border-transparent bg-[var(--subtle)] hover:border-[var(--accent-line)]')}>
<AgentIcon agent={k} size={15} className="size-7 rounded-md! bg-surface!"/>{CORE_AGENTS.find(c=>c.key===k)?.name}
<span className={'ml-auto rounded-md px-1.5 text-xs tabular-nums '+(c?.pending?'bg-[var(--pending-soft)] font-semibold text-[var(--pending)]':'text-muted')}>{n(c?.pending)}</span></a></li>})}</ul>
<svg aria-hidden width="24" height={H+22} viewBox={`0 0 24 ${H+22}`} className="absolute right-0 top-0"><path d={agents.map((_,i)=>`M2 ${i*PITCH+ROW/2}H12`).join('')+`M12 ${ROW/2}V${H+20}M8 ${H+16}l4 4 4-4`} fill="none" stroke="var(--faint)" strokeWidth="1.25"/></svg>
</div>
<div className="mt-[22px] flex items-center gap-3 rounded-lg bg-[var(--slate)] px-3 py-3 text-white"><UserCheck size={20} className="text-white!"/><div><p className="text-sm font-semibold leading-tight">Validation humaine</p><p className="text-xs text-[var(--accent-line)]">Valider, modifier ou ignorer</p></div></div>
<svg aria-hidden width="12" height="22" viewBox="0 0 12 22" className="mx-auto block"><path d="M6 0v18M2 14l4 4 4-4" fill="none" stroke="var(--faint)" strokeWidth="1.25"/></svg>
<div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5"><ScrollText size={18} strokeWidth={1.75} className="text-muted!"/><p className="text-sm">Actions consignées dans ce journal</p></div>
</div>
<div className="max-w-prose space-y-3 text-sm text-muted">
<p>Chaque action est préparée par un agent à partir des données Paris et Lyon réunies, puis attend une décision humaine. Aucun envoi automatique.</p>
<p>Temps estimé par action validée : facture {m.facturation} min, garantie {m.garanties} min, relance {m.relances} min.</p>
<p>Montants récurrents validés : {euro(stats.annual)} HT/an.</p>
</div>
</div>
</details></>}
