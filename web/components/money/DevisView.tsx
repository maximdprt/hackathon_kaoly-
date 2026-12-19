import {type Params,scope,n,euro,large,siteName,date} from '@/lib/format'
import {QUOTE_STATUS,label} from '@/lib/labels'
import {summary,delay,devisActions,devisQueries as Q} from '@/lib/queries/devis'
import PageHero,{Empty} from '@/components/PageHero'
import Decision from '@/components/Decision'
import Evidence from '@/components/Evidence'
import {Filters,More,Detail,pick,shown,matches,type Group} from '@/components/cash/Filters'
import {Src,pct} from '@/app/atelier/ui'
import {allQuotes} from '@/app/devis/data'
import {Send,Hourglass,Timer,FileText} from 'lucide-react'

const SOURCE:Record<string,string>={commercial:'Sales',entrant:'Inbound request',prospection:'Prospecting',intervention:'Following a job'}
const G:Group[]=[
{key:'statut',label:'Status',options:[[null,'All'],['a_envoyer','To send'],['en_attente','Pending'],['sans_reponse','No reply']]},
{key:'periode',label:'Age',options:[[null,'All'],['7','≤ 7 d'],['30','8–30 d'],['plus','> 30 d']]},
{key:'montant',label:'Amount',options:[[null,'All'],['1000','≥ €1,000'],['5000','≥ €5,000']]},
{key:'tri',label:'Sort',options:[[null,'Priority'],['montant','Amount'],['age','Age']]},
]

// Écran Devis, seul (/devis) ou dans l'onglet Devis de la page Argent
export default async function DevisView({p,base='/devis',embedded=false}:{p:Params,base?:string,embedded?:boolean}){
const s=scope(p),[st,per,mt,tri]=G.map(g=>pick(p,g))
const [sum,d,quotes,queue]=await Promise.all([summary(s),delay(s),allQuotes(s),devisActions(s)])
let rows=quotes.filter(q=>{const a=Number(q.age)
return (!st||q.status===st)&&(!per||(per==='7'?a<=7:per==='30'?a>7&&a<=30:a>30))&&(!mt||Number(q.amount_ht)>=Number(mt))&&matches(p.q,q.client_name,q.quote_id,q.work_type)})
if(tri)rows=[...rows].sort((x,y)=>tri==='montant'?Number(y.amount_ht)-Number(x.amount_ht):Number(y.age)-Number(x.age))
const page=rows.slice(0,shown(p))
return <>
{!embedded&&<PageHero art="commercial" eyebrow="Sales" title="Quotes" sub={<>Quotes to send, pending and unanswered · {siteName(s??'')} · as of 1 December 2026</>}/>}

<section className="four" aria-label="Quote indicators">
<div className="card metric"><span className="label"><FileText/>Amount at stake <Evidence kind="prouve" note="Sum of open quotes: to send, pending, and unanswered sent within the last 6 months. Potential revenue, not profit."/></span><span className="kpi">{large(Math.round(sum.total))}</span><span className="sub">{n(sum.count)} open quotes excl. VAT</span></div>
<div className="card metric"><span className="label"><Send/>To send <Evidence kind="prouve"/></span><span className="kpi">{n(sum.a_envoyer.n)}</span><span className="sub" title={n(Math.round(sum.a_envoyer.attente))+' d average wait'}>{large(Math.round(sum.a_envoyer.montant))} excl. VAT never sent</span></div>
<div className="card metric"><span className="label"><Hourglass/>Pending · no reply <Evidence kind="prouve"/></span><span className="kpi">{n(sum.en_attente.n)}<small> · {n(sum.sans_reponse.n)}</small></span><span className="sub">{large(Math.round(sum.en_attente.montant))} pending · {large(Math.round(sum.sans_reponse.montant))} to follow up</span></div>
<div className="card metric"><span className="label"><Timer/>Time to send <Evidence kind="mesure" note={<>Average request → sent for quotes sent in the last 12 months. Accepted: {pct(d.rapide)} if sent within 2 d, {pct(d.lent)} after 7 d.</>}/></span><span className="kpi">{d.delai==null?'—':n(d.delai,1)}<small> d</small></span><span className="sub">{pct(d.rapide)} accepted if sent within 2 d</span></div>
</section>

<section id="liste" className="grid gap-3" aria-label="Open quotes">
<Filters base={base} p={p} groups={G} search="Client, quote no., subject"/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted"><b className="text-[var(--ink)] tabular-nums">{n(rows.length)}</b> quotes · <b className="text-[var(--ink)] tabular-nums">{euro(Math.round(rows.reduce((v,q)=>v+Number(q.amount_ht),0)))}</b> excl. VAT</p><Src sql={Q.summary+'\n\n'+Q.delay+'\n\n'+Q.list}/></div>
{!page.length?<Empty art="contrat" title="No open quotes for these filters."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className="py-2.5 pr-3 pl-4 font-medium">Quote</th><th className="py-2.5 pr-3 font-medium">Client</th><th className="py-2.5 pr-3 font-medium">Subject</th><th className="py-2.5 pr-3 font-medium">Status</th><th className="py-2.5 pr-3 font-medium">Age</th><th className="py-2.5 pr-4 text-right font-medium">Amount excl. VAT</th></tr></thead>
<tbody>{page.map(q=><tr key={q.quote_id} className="border-b border-line last:border-0 align-top hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4 whitespace-nowrap"><a href={'/source/quotes/'+encodeURIComponent(q.quote_id)}>{q.quote_id}</a><div className="text-xs text-muted">{siteName(q.site)}</div></td>
<td className="py-2.5 pr-3">{q.client_id?<a href={'/clients/'+q.client_id} className="font-medium">{q.client_name||q.client_id}</a>:'Prospect'}<div className="text-xs text-muted">{SOURCE[q.lead_source]??'Source not recorded'}</div></td>
<td className="py-2.5 pr-3">{q.work_type}</td>
<td className="py-2.5 pr-3"><span className={'badge'+(q.status==='a_envoyer'?' pending':'')}>{label(QUOTE_STATUS,q.status)}</span></td>
<td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{n(q.age)} d<div className="text-xs text-muted">{q.sent_on?'sent '+date(q.sent_on):'requested '+date(q.requested_on)}</div></td>
<td className="py-2.5 pr-4 text-right font-medium tabular-nums">{euro(Math.round(Number(q.amount_ht)))}</td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/>
<Detail summary={<>View the Quotes agent's proposals <span className="count rounded-full bg-[var(--pending-soft)] px-2 text-[13px] text-[var(--pending)] tabular-nums">{n(queue.length)}</span></>}>
{queue.length?queue.map(a=><Decision key={a.id} a={a} compact/>):<p className="text-sm text-muted">No quote follow-ups or sends awaiting approval. Run an analysis from the AI Agents page.</p>}
<a href={'/agents'+(s?'?site='+s:'')} className="text-sm">Full agent log</a>
</Detail>
</section>
</>}
