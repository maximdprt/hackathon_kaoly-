import {sql} from '@/lib/db'
import {agentCounts} from '@/lib/queries/actions'
import {Props,Params,scope,n,siteName} from '@/lib/format'
import {AGENT,AGENT_STATUS,CORE_AGENTS,CORE_KEYS} from '@/lib/labels'
import {business} from '@/lib/config/business'
import {Search,ChevronLeft,ChevronRight,X} from 'lucide-react'
import Run from '@/components/Run'
import Decision from '@/components/Decision'
import PageHero,{Empty} from '@/components/PageHero'
const day=(v:unknown)=>new Date(String(v instanceof Date?v.toISOString():v)).toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long',year:'numeric'})
const PAGE=10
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
const groups:{day:string,items:typeof rows}[]=[]
for(const a of rows){const d=sort==='date'?day(a.created_at):'',g=groups.at(-1);if(g&&g.day===d)g.items.push(a);else groups.push({day:d,items:[a]})}
const field='fx h-10! min-h-0! py-0! text-sm max-sm:flex-1 max-sm:basis-[calc(50%-4px)]'
return <>
<PageHero art="agents" eyebrow={s?siteName(s):'Paris et Lyon'} title="6 agents" sub={<>Un agent par vrai problème du terrain · <b className="tabular-nums">{n(stats.pending)}</b> actions à valider · rien ne part sans vous.</>}><Run site={s} agent={agent||undefined}/></PageHero>

<section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{CORE_AGENTS.map(c=>{const k=counts[c.key];return <a key={c.key} href={link({agent:c.key,page:null})} className={`block rounded-xl border bg-surface p-4 no-underline shadow-[var(--shadow-xs)] hover:border-[var(--action)] ${agent===c.key?'border-[var(--action)]':'border-line'}`}>
<div className="flex items-center justify-between gap-2"><b className="text-[15px] text-ink">{c.name}</b>{k?.pending?<span className="rounded-full bg-[var(--bg)] px-2 py-0.5 text-xs tabular-nums text-ink">{n(k.pending)} à valider</span>:null}</div>
<p className="mt-2 text-sm text-muted"><span className="font-semibold text-ink">Problème · </span>{c.problem}</p>
<p className="mt-1 text-sm text-muted"><span className="font-semibold text-ink">Ce qu'il fait · </span>{c.help}</p></a>})}</section>

<section className="min-w-0 rounded-xl border border-line bg-surface shadow-[var(--shadow-xs)]">
<form action="/agents" className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 sm:px-5">{s&&<input type="hidden" name="site" value={s}/>}<input type="checkbox" id="fx-agents" className="fx-toggle" defaultChecked={!!(agent||period||client||sort!=='date'||(status&&status!=='en_attente'))}/>
<label className="fx-search relative min-w-[180px] flex-1 basis-[200px]"><span className="sr-only">Rechercher un client</span><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted!"/>
<input type="search" name="client" defaultValue={client||''} placeholder="Rechercher un client" className="h-10! min-h-0! py-0! text-sm w-full pl-9!"/></label><label htmlFor="fx-agents" className="fx-label btn">Filtres</label>
<select name="agent" aria-label="Agent" defaultValue={agent||''} className={field}><option value="">Tous les agents</option>{CORE_AGENTS.map(a=><option key={a.key} value={a.key}>{a.name}</option>)}</select>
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

</>}
