import Comparison,{type View} from '@/components/Comparison'
import Decision from '@/components/Decision'
import {actions} from '@/lib/queries/actions'
import {impact} from '@/lib/queries/impact'
import {FileText,ReceiptText,ShieldCheck,Mail,RefreshCw,ArrowRight,ArrowUpRight,Mic,Sparkles,CheckCheck,MonitorPlay,ListChecks,Smartphone,LineChart,TrendingUp,ChartPie,Building2,Quote,ChevronRight,CircleCheck} from 'lucide-react'
import {business} from '../lib/config/business'
import {Props,scope,n,euro,large,siteName} from '../lib/format'
import {indicators,plan,REFERENCE_DATE} from '../lib/queries/dashboard'
import Proof from '../components/Proof'
import {Money,Count} from '../components/Flow'
import Evidence from '../components/Evidence'
const today=new Date(REFERENCE_DATE+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
// Expandable analysis (?vue=): nothing is rendered until a view is requested
const VIEWS={agences:['Paris vs Lyon',Building2],graphiques:['Charts',ChartPie],declarations:['What we’re told vs what the data shows',Quote]} as const

// Home: Brévane's problem in one sentence, the money chain and its leaks, then what Sentinel does and what awaits a decision.
export default async function Home({searchParams}:Props){
const p=await searchParams,s=scope(p),view=(p.vue&&Object.hasOwn(VIEWS,p.vue)?p.vue:null) as View|null
const [all,r,imp,queue]=await Promise.all([indicators(),plan(s),impact(s),actions({site:s,status:'en_attente',priority:true,limit:3})])
const d=all[s||'groupe'],pct=Number(r.annual)/business.target*100,pending=Number(r.pending)
const q=(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const where=s?siteName(s)+' branch':'Paris and Lyon'
const claimed=Number(d.claimed),eligible=Number(d.eligible)

// The money chain: each step between the visit and payment, and what leaks there
const chain=[
{Icon:FileText,step:'Work order',title:'The work order reaches the office',href:q('/admin'),value:<>{n(imp.lyon.days,1)}<small>days</small></>,
 leak:<>to re-type a paper work order in Lyon. In Paris, {n(imp.paris.days,1)} days from visit to invoice.</>,kind:'mesure' as const},
{Icon:ReceiptText,step:'Invoice',title:'The invoice goes to the client',href:q('/cash?tab=facturation'),value:<><Money value={d.unbilled_estimated_eur} large/><small>excl. VAT</small></>,
 leak:<>{n(d.unbilled_count)} jobs completed and never invoiced.</>,kind:'mesure' as const},
{Icon:ShieldCheck,step:'Warranty',title:'The manufacturer refunds the part',href:q('/cash?tab=garanties'),value:<><Money value={d.missed_eur} large/><small>excl. VAT</small></>,
 leak:<>lost: {n(d.missed)} warranty parts never claimed. {eligible?'Only '+n(claimed/eligible*100,0)+' % claimed.':''}</>,kind:'mesure' as const},
{Icon:Mail,step:'Payment',title:'The client pays on time',href:q('/cash?tab=relances'),value:<><Money value={d.overdue_ttc} large/><small>incl. VAT</small></>,
 leak:<>stuck in {n(d.overdue_count)} overdue invoices, most never chased.</>,kind:'prouve' as const},
{Icon:RefreshCw,step:'Contract',title:'The contract is renewed',href:q('/clients?tag=renouveler'),value:<><Money value={d.expired_12m_eur} large/><small>excl. VAT/yr</small></>,
 leak:<>lost: {n(d.expired_12m)} contracts lapsed in twelve months because no proposal was sent.</>,kind:'prouve' as const},
]

return <>
<section className="hello" aria-labelledby="hello-title">
<div className="hello-text">
<p className="eyebrow">Brévane Froid &amp; Cuisine · {where} · as of {today}</p>
<h1 id="hello-title">The work gets done. <em>The money doesn’t come in.</em></h1>
<p className="lead">Your technicians fix things every day. But between the van and the bank account, work orders get lost, warranties expire and invoices are never chased. Sentinel recovers every euro, without hiring anyone.</p>
<div className="hello-cta">
<a className="btn primary" href={q('/agents?status=en_attente')}><ListChecks size={18} aria-hidden/>Approve {n(pending)} decision{pending>1?'s':''}</a>
<a className="btn" href="/demo"><MonitorPlay size={18} aria-hidden/>Watch the 60-second demo</a>
</div>
</div>
<aside className="leak-meter" aria-label="What is leaking today">
<span className="tag"><i aria-hidden/>Live leak</span>
<div><small>Work done, never invoiced</small>
<p className="big"><Money value={d.unbilled_estimated_eur} large/><small>excl. VAT</small></p>
<p>{n(d.unbilled_count)} jobs by your technicians never turned into an invoice.</p></div>
<hr/>
<div className="goal">
<div className="row"><span>Safeguard plan: target <b>+{large(business.target)}/yr</b></span><span><b><Count value={pct} digits={1} suffix=" %"/></b></span></div>
<div className="track" role="progressbar" aria-label="Safeguard plan progress" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><i style={{width:Math.min(100,pct)+'%'}}/></div>
<small>Already secured by approved decisions: {euro(r.annual)}/yr</small>
</div>
<div className="meter-figs">
<div><small>Prepared by the agents</small><b>{large(Math.round(imp.identified))}</b><small>{n(imp.pending)} actions to approve</small></div>
<div><small>Hours saved</small><b>{n(imp.hours,0)} h</b><small>≈ {n(imp.days,1)} working days</small></div>
</div>
</aside>
</section>

<a className="tech-banner m-hide" href="/m"><Smartphone size={24} aria-hidden/><span><b>Are you a technician?</b><small>Your day and your dictated work order, in the app.</small></span><span className="go"><ArrowRight size={20} aria-hidden/></span></a>

<section className="stack" aria-labelledby="chain-title">
<div className="chain-head">
<div className="stack gap-1!"><h2 id="chain-title">Where the money slips away</h2>
<p>From visit to payment, five steps. At each one, a leak your data measures.</p></div>
<Proof keys={['unbilled','warranty','overdue','due']}/>
</div>
<div className="chain">{chain.map((c,i)=><a key={c.step} href={c.href} className={'station'+(i>0?' hot':'')} style={{['--i' as string]:i}}>
<span className="step"><c.Icon aria-hidden/>{n(i+1)} · {c.step}</span>
<h3>{c.title}</h3>
<span className="leak"><b>{c.value}</b><span>{c.leak}</span></span>
<span className="flex items-center justify-between gap-2"><Evidence kind={c.kind}/><span className="go">Fix it<ArrowRight aria-hidden/></span></span>
</a>)}</div>
</section>

<section className="stack m-hide" aria-labelledby="fix-title">
<div className="chain-head"><div className="stack gap-1!"><h2 id="fix-title">How Sentinel plugs the leak</h2>
<p>Not one more piece of software nobody opens: the technician talks, the agents prepare, the office approves.</p></div></div>
<div className="fix">
<article className="fix-step"><span className="num" aria-hidden>1</span><span className="ico"><Mic aria-hidden/></span>
<h3>The technician talks</h3><p>In the van, they dictate the work order. AI fills it in, spots the warranty and prices the invoice.</p>
<p className="stat"><b>Same day</b>instead of {n(Math.max(imp.lyon.days,imp.paris.days),0)} days</p>
<a href="/m">Open the technician app<ArrowUpRight aria-hidden/></a></article>
<article className="fix-step ai"><span className="num" aria-hidden>2</span><span className="ico"><Sparkles aria-hidden/></span>
<h3>The agents prepare</h3><p>They read Paris and Lyon: forgotten invoices, warranties, reminders, renewals, F-gas checks. Every action is priced.</p>
<p className="stat"><b>{n(imp.prepared)}</b>actions prepared</p>
<a href={q('/agents')}>See what they prepared<ArrowUpRight aria-hidden/></a></article>
<article className="fix-step ok"><span className="num" aria-hidden>3</span><span className="ico"><CheckCheck aria-hidden/></span>
<h3>You approve in one click</h3><p>Nothing goes out without a human. Every decision is dated, signed and linked to its source row.</p>
<p className="stat"><b>{large(Math.round(imp.secured))}</b>secured to date</p>
<a href={q('/agents?status=en_attente')}>Approve now<ArrowUpRight aria-hidden/></a></article>
</div>
</section>

<section className="stack" aria-labelledby="queue-title">
<div className="section-head"><h2 id="queue-title"><ListChecks aria-hidden/>To approve now</h2><a href={q('/agents?status=en_attente')} className="flex items-center gap-1 font-semibold">See all {n(pending)}<ArrowUpRight size={16} aria-hidden/></a></div>
<div className="queue">{queue.map(a=><Decision a={a} compact key={a.id}/>)}{!queue.length&&<div className="card flex items-center gap-3"><CircleCheck aria-hidden/>All approved. The agents are preparing the next actions.</div>}</div>
</section>

<section id="analyse" className="stack scroll-mt-24 m-hide" aria-labelledby="dig-title">
<h2 id="dig-title" className="text-[17px]!">Dig deeper</h2>
<nav className="dig" aria-label="Analyses">
<a href={q('/admin')}><LineChart aria-hidden/>Losses month by month</a>
<a href={q('/impact')}><TrendingUp aria-hidden/>What Sentinel brings in</a>
{(Object.keys(VIEWS) as View[]).map(v=>{const [label,Icon]=VIEWS[v];const u=new URLSearchParams();if(s)u.set('site',s);if(view!==v)u.set('vue',v);const t=u.toString()
return <a key={v} href={'/'+(t?'?'+t:'')+'#analyse'} aria-current={view===v?'page':undefined} className={view===v?'border-[var(--action-line)]! bg-[var(--action-soft)]!':''}><Icon aria-hidden/>{label}<ChevronRight size={14} className={'transition-transform '+(view===v?'rotate-90':'')} aria-hidden/></a>})}
</nav>
{view&&<Comparison all={all} site={s} view={view}/>}
</section>
</>}
