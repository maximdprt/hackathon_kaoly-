import {sql} from '@/lib/db'
import {actions,agentCounts} from '@/lib/queries/actions'
import {Props,scope,n,euro,siteName} from '@/lib/format'
import {AGENT,AGENT_STATUS} from '@/lib/labels'
import {business} from '@/lib/config/business'
import {Wrench,Package,ReceiptText,FileText,Thermometer,Mail,Database,UserCheck,ScrollText,SlidersHorizontal} from 'lucide-react'
import Run from '@/components/Run'
import Decision from '@/components/Decision'
import {AgentIcon} from '@/components/AgentIcon'
import Pager,{pageNumber} from '@/components/Pager'
const day=(v:unknown)=>new Date(String(v instanceof Date?v.toISOString():v)).toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long',year:'numeric'})
const SOURCES=[['Interventions',Wrench],['Pièces',Package],['Factures',ReceiptText],['Contrats',FileText],['Parc machines',Thermometer],['Courriels, appels',Mail]] as const
const PITCH=46,ROW=40
export default async function Journal({searchParams}:Props){
const p=await searchParams,s=scope(p),m=business.minutes,agent=p.agent&&p.agent in AGENT?p.agent:null,status=p.status&&p.status in AGENT_STATUS?p.status:null
const [rows,counts,[stats]]=await Promise.all([actions({site:s,agent,status,offset:(pageNumber(p)-1)*50}),agentCounts(s),sql`
select count(*) filter(where (created_at at time zone 'Europe/Paris')::date=(now() at time zone 'Europe/Paris')::date) today,
count(*) filter(where status='en_attente') pending,
count(*) filter(where status='validee') validated,
sum(amount_eur) filter(where status='validee' and agent<>'relances' and not recurring) ht,
sum(amount_eur) filter(where status='validee' and agent='relances') ttc,
sum(amount_eur) filter(where status='validee' and recurring) annual,
sum(case agent when 'facturation' then ${m.facturation}::int when 'garanties' then ${m.garanties}::int when 'relances' then ${m.relances}::int else 0 end) filter(where status='validee') minutes
from brevane.agent_actions where (${s}::text is null or site=${s})`])
const link=(q:Record<string,string|null>)=>{const u=new URLSearchParams();if(s)u.set('site',s);for(const [k,v] of Object.entries(q))if(v)u.set(k,v);const t=u.toString();return '/agents'+(t?'?'+t:'')}
const tiles:[string,string,string,string?][]=[['Préparées aujourd’hui',n(stats.today),'actions'],['À valider',n(stats.pending),'en attente de décision','pending'],['Validées',n(stats.validated),'par l’équipe','gain'],['Montants validés',euro(stats.ht),'HT, factures et garanties'],['Relances validées',euro(stats.ttc),'TTC'],['Temps estimé gagné',n(stats.minutes)+' min','sur les actions validées']]
const groups:{day:string,items:typeof rows}[]=[]
for(const a of rows){const d=day(a.created_at),g=groups.at(-1);if(g?.day===d)g.items.push(a);else groups.push({day:d,items:[a]})}
const agents=Object.keys(AGENT),H=(agents.length-1)*PITCH+ROW
return <>
<div className="flex flex-wrap items-end justify-between gap-4">
<div><h1 className="text-[30px]! tracking-tight">Journal des agents IA</h1><p className="mt-1 text-[15px] text-muted">{s?siteName(s)+' · ':''}Chaque action est préparée par un agent, rien ne part sans validation humaine.</p></div>
<Run site={s} agent={agent||undefined}/>
</div>
<section aria-label="Compteurs" className="grid grid-cols-2 overflow-hidden rounded-xl border border-line bg-white shadow-[0_1px_2px_rgb(16_24_40/.04)] md:grid-cols-3 xl:grid-cols-6">
{tiles.map(([l,v,sub,tone])=><div key={l} className="border-line px-5 py-4 [&:not(:last-child)]:border-b md:border-r xl:border-b-0">
<p className="text-[13px] text-muted">{l}</p>
<p className={'mt-1 text-[26px] font-semibold leading-tight tracking-tight tabular-nums '+(tone==='pending'&&Number(stats.pending)>0?'text-[#b54708]':tone==='gain'&&Number(stats.validated)>0?'text-[#067647]':'')}>{v}</p>
<p className="mt-0.5 text-xs text-muted">{sub}</p></div>)}
</section>
<div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
<section className="min-w-0 rounded-xl border border-line bg-white shadow-[0_1px_2px_rgb(16_24_40/.04)]">
<div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
<h2 className="text-lg!">Activité <span className="text-sm font-normal text-muted tabular-nums">{n(rows[0]?.total)} actions</span></h2>
<form className="flex flex-wrap items-center gap-2">{s&&<input type="hidden" name="site" value={s}/>}
<select name="agent" aria-label="Agent" defaultValue={agent||''}><option value="">Tous les agents</option>{Object.entries(AGENT).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
<select name="status" aria-label="Statut" defaultValue={status||''}><option value="">Tous les statuts</option>{Object.entries(AGENT_STATUS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
<button><SlidersHorizontal size={15}/>Filtrer</button></form>
</div>
<div className="space-y-6 bg-[#fafbfc] p-3 sm:p-5">
{groups.map(g=><div key={g.day} className="space-y-3"><h3 className="flex items-center gap-3 text-[13px]! font-medium! text-muted"><span className="first-letter:uppercase">{g.day}</span><span className="h-px flex-1 bg-line"/><span className="tabular-nums">{n(g.items.length)}</span></h3>
{g.items.map(a=><Decision key={a.id} a={a}/>)}</div>)}
{!rows.length&&<div className="rounded-xl border border-dashed border-line bg-white px-6 py-10 text-center"><p className="font-medium">Aucune action pour cette sélection.</p><a href={link({})} className="mt-2 inline-block text-sm">Voir toutes les actions</a></div>}
<Pager p={p} total={Number(rows[0]?.total)}/>
</div>
</section>
<section aria-label="Sources et agents" className="flex flex-col self-start rounded-xl border border-line bg-white p-5 shadow-[0_1px_2px_rgb(16_24_40/.04)] lg:sticky lg:top-6">
<h2 className="text-lg!">Sources et agents</h2>
<p className="mt-1 text-[13px] text-muted">Le chemin d’une donnée jusqu’à une action validée.</p>
<p className="mt-4 text-xs font-medium text-muted">Sources Brévane</p>
<ul className="mt-2 grid grid-cols-2 gap-1.5">{SOURCES.map(([l,Icon])=><li key={l} className="flex items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[13px]"><Icon size={15} strokeWidth={1.75} className="shrink-0 text-muted!"/>{l}</li>)}</ul>
<svg aria-hidden viewBox="0 0 300 30" className="block h-[30px] w-full" preserveAspectRatio="none"><path d="M75 0V10H225V0M150 10V28" fill="none" stroke="#9fb6cb" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/></svg>
<div className="flex items-center gap-3 rounded-lg border border-[#c9dbeb] bg-[#eef5fb] px-3 py-2.5"><Database size={18} strokeWidth={1.75}/><div><p className="text-sm font-semibold leading-tight">Base commune Brévane</p><p className="text-xs text-muted">Paris et Lyon réunis, une seule vérité</p></div></div>
<svg aria-hidden width="12" height="26" viewBox="0 0 12 26" className="mx-auto block"><path d="M6 0v22M2 18l4 4 4-4" fill="none" stroke="#9fb6cb" strokeWidth="1.25"/></svg>
<p className="mb-2 flex items-center justify-between text-xs font-medium text-muted"><span>{n(agents.length)} agents IA</span><span>à valider</span></p>
<div className="relative pr-6">
<ul className="space-y-1.5">{agents.map(k=>{const c=counts[k],on=agent===k
return <li key={k}><a href={link({agent:on?null:k,status})} aria-current={on?'true':undefined} className={'flex h-10 items-center gap-2.5 rounded-lg border px-2 text-sm font-medium text-[#14181f]! hover:no-underline! '+(on?'border-[#1f5f99] bg-[#eef5fb]':'border-transparent bg-[#f6f9fc] hover:border-[#c9dbeb]')}>
<AgentIcon agent={k} size={15} className="size-7 rounded-md! bg-white!"/>{AGENT[k as keyof typeof AGENT].replace('Agent ','')}
<span className={'ml-auto rounded-md px-1.5 text-xs tabular-nums '+(c?.pending?'bg-[#fffaeb] font-semibold text-[#b54708]':'text-muted')}>{n(c?.pending)}</span></a></li>})}</ul>
<svg aria-hidden width="24" height={H+22} viewBox={`0 0 24 ${H+22}`} className="absolute right-0 top-0"><path d={agents.map((_,i)=>`M2 ${i*PITCH+ROW/2}H12`).join('')+`M12 ${ROW/2}V${H+20}M8 ${H+16}l4 4 4-4`} fill="none" stroke="#9fb6cb" strokeWidth="1.25"/></svg>
</div>
<div className="mt-[22px] flex items-center gap-3 rounded-lg bg-[#1f5f99] px-3 py-3 text-white"><UserCheck size={20} className="text-white!"/><div><p className="text-sm font-semibold leading-tight">Validation humaine</p><p className="text-xs text-[#d6e6f3]">Valider, modifier ou ignorer</p></div></div>
<svg aria-hidden width="12" height="22" viewBox="0 0 12 22" className="mx-auto block"><path d="M6 0v18M2 14l4 4 4-4" fill="none" stroke="#9fb6cb" strokeWidth="1.25"/></svg>
<div className="flex items-center gap-3 rounded-lg border border-line px-3 py-2.5"><ScrollText size={18} strokeWidth={1.75} className="text-muted!"/><p className="text-sm">Actions consignées dans ce journal</p></div>
<p className="mt-4 text-xs leading-relaxed text-muted">Temps estimé par action validée : facture {m.facturation} min, garantie {m.garanties} min, relance {m.relances} min. Aucun envoi automatique.</p>
</section>
</div></>}
