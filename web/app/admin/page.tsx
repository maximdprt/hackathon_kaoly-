import {LockKeyhole,ShieldCheck,ReceiptText,FileText,BadgeCheck,RefreshCw,Wallet,Clock,PiggyBank,Timer,ArrowUpRight,Sparkles} from 'lucide-react'
import {type Props,scope,siteName,n,large} from '@/lib/format'
import {admin,ADMIN_SQL} from '@/lib/queries/admin'
import {impact,IMPACT_SQL} from '@/lib/queries/impact'
import {indicators,potential} from '@/lib/queries/dashboard'
import {delay,summary,devisQueries} from '@/lib/queries/devis'
import {AGENT} from '@/lib/labels'
import Trend from '@/components/admin/Trend'
import Evidence,{type Kind} from '@/components/Evidence'
import Proof from '@/components/Proof'
import {ChartSource} from '@/components/charts/ChartFrame'
import type {Query} from '@/lib/queries'
export const metadata={title:'Admin · Brévane Sentinel'}
// Secure Admin area (owner, data analysts): the money losses identified at Brévane, their month-by-month
// trend over the history (Dec 2024 → Nov 2026), the target, and what Sentinel already recovers.
const month=(m:string)=>new Date(m+'T00:00:00').toLocaleDateString('en-GB',{month:'short',year:'2-digit'})
const quarter=(q:string)=>{const d=new Date(q+'T00:00:00');return 'Q'+(Math.floor(d.getMonth()/3)+1)+' '+String(d.getFullYear()).slice(2)}
const pct=(v:number)=>n(v,1)+' %'
const pts=(v:number)=>(v>0?'+':v<0?'−':'')+n(Math.abs(v),1)+' pt'
const ratio=(a:number,b:number)=>b?a/b*100:0
const sum=<T,>(a:T[],f:(x:T)=>number)=>a.reduce((v,x)=>v+f(x),0)
const name=(a:string)=>(AGENT as Record<string,string>)[a]?.replace(/^Agent |\s+agent$/i,'')??a

export default async function AdminPage({searchParams}:Props){
const s=scope(await searchParams),k=(s??'groupe') as 'groupe'|'idf'|'lyon'
const [a,imp,ind,dl,sm]=await Promise.all([admin(s),impact(s),indicators(),delay(s),summary(s)])
const d=ind[k]
// 1. Unbilled: last 12 full months of the series vs the first 12
const U=a.unbilled,u12=U.filter(x=>x.m>='2025-12-01'),u0=U.slice(0,12)
const uNow=ratio(sum(u12,x=>x.unbilled),sum(u12,x=>x.billable)),uThen=ratio(sum(u0,x=>x.unbilled),sum(u0,x=>x.billable))
const uSite=(x:'idf'|'lyon')=>pct(ratio(a.unbilledBySite.u[x],a.unbilledBySite.b[x]))
// 2. Quotes (series by request month; November 2026 incomplete: answers not in yet)
const Q=a.quotes.filter(x=>x.m<'2026-11-01'),q12=Q.slice(-12),q0=Q.slice(0,12)
const avgDelay=(l:typeof Q)=>sum(l,x=>(x.delay??0)*x.n)/Math.max(1,sum(l,x=>x.delay==null?0:x.n))
const acc=(l:typeof Q)=>sum(l,x=>(x.accept??0)*x.answered)/Math.max(1,sum(l,x=>x.answered))
// 3. Warranties: 3-month rolling rate (about ten parts per month)
const G=a.warranty,g12=G.filter(x=>x.m>='2025-12-01'),g0=G.slice(0,12)
const gNow=ratio(sum(g12,x=>x.claimed),sum(g12,x=>x.eligible)),gThen=ratio(sum(g0,x=>x.claimed),sum(g0,x=>x.eligible))
const gRoll=G.map((x,i)=>{const w=G.slice(Math.max(0,i-2),i+1);return {label:month(x.m),v:ratio(sum(w,y=>y.claimed),sum(w,y=>y.eligible)),tip:n(x.claimed)+' / '+n(x.eligible)+' parts'}})
// 4. Renewals by quarter (Q4 2026 = October-November)
const R=a.renewal.map(x=>({...x,rate:ratio(x.renewed,x.renewed+x.lost)}))
const full=R.slice(0,-1).filter(x=>x.renewed+x.lost>=10),best=full.reduce((b,x)=>x.rate>b.rate?x:b,full[0]??{rate:0,q:''})
const rNow=ratio(sum(R.slice(-4),x=>x.renewed),sum(R.slice(-4),x=>x.renewed+x.lost)),rThen=ratio(sum(R.slice(0,4),x=>x.renewed),sum(R.slice(0,4),x=>x.renewed+x.lost))
// 5. Receivables
const P=a.receivables,pNow=P.at(-1),pYear=P.at(-13)
// 6. Sentinel
const ag=a.agents,prep=sum(ag,x=>x.prepared),sec=sum(ag,x=>x.secured),agMax=Math.max(1,...ag.map(x=>x.prepared))
const recover=potential(d)
const link=(p:string)=>p+(s?(p.includes('?')?'&':'?')+'site='+s:'')
const scopeTxt=siteName(s??'')

const hero:{Icon:typeof Clock,label:string,value:string,unit?:string,kind:Kind,note:string,sub:React.ReactNode,src:React.ReactNode,tone?:string}[]=[
{Icon:PiggyBank,label:'Recoverable revenue per year',value:large(Math.round(recover)),unit:'excl. VAT',kind:'mesure',note:'Sum of three annual sources: unbilled work over the last 12 months, express contracts lost over 12 months, overdue F-gas checks for clients without a contract.',
 sub:<>Unbilled {large(Math.round(+d.annual_unbilled))} · lost contracts {large(Math.round(+d.expired_12m_eur))} · F-gas {large(Math.round(+d.annual_eur))}</>,src:<Proof keys={['unbilled','renewal','gas'] as Query[]}/>},
{Icon:ShieldCheck,label:'Revenue secured by Sentinel',value:large(Math.round(imp.secured)),kind:'prouve',tone:imp.secured?'text-[var(--gain)]':'',note:'Sum of agent actions approved by an employee (decided_by filled in).',
 sub:<>{large(Math.round(imp.identified))} prepared, awaiting approval · {n(imp.pending)} actions</>,src:<ChartSource sql={IMPACT_SQL.actions}/>},
{Icon:Clock,label:'Hours given back to teams',value:n(imp.hours,imp.hours<10?1:0),unit:'h',kind:'simule',note:'Prepared actions × minutes saved per action type (assumption from business.ts, to be measured in the pilot).',
 sub:<>≈ {n(imp.days,1)} working days · {n(imp.prepared)} actions prepared</>,src:<ChartSource sql={IMPACT_SQL.actions}/>},
{Icon:Timer,label:'Work order to invoice',value:n(Math.min(imp.lyon.days,imp.paris.days),0)+' to '+n(Math.max(imp.lyon.days,imp.paris.days),0),unit:'days',kind:'mesure',note:'Lyon: paper work order entry (typed_on − visit). Paris: visit → linked invoice. With Sentinel, the work order reaches the office at the end of the visit.',
 sub:<>Lyon {n(imp.lyon.days,1)} d of data entry · Paris {n(imp.paris.days,1)} d · target: same day</>,src:<ChartSource sql={IMPACT_SQL.lyon+'\n\n'+IMPACT_SQL.paris}/>},
]

return <div className="grid gap-6">
<section className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-line bg-surface px-5 py-4">
<div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--brand)] text-[var(--on-action)]"><LockKeyhole size={19} aria-hidden/></span>
<div className="min-w-0"><p className="text-[13px] font-medium text-muted">Secure Admin area · SSO login planned</p>
<h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em]">Where Brévane loses money, and what Sentinel recovers</h1>
<p className="text-sm text-muted">Management and data · {scopeTxt} · history Dec 2024 → Nov 2026, as of 1 December 2026</p></div></div>
<a href={link('/impact')} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium no-underline hover:bg-[var(--accent-soft)]">Impact details<ArrowUpRight size={15} aria-hidden/></a>
</section>

<section aria-label="Key indicators" className="grid overflow-hidden rounded-[10px] border border-line bg-surface md:grid-cols-2 xl:grid-cols-4">
{hero.map((c,i)=><div key={c.label} className={'flex min-w-0 flex-col gap-3 border-line px-6 py-6 '+(i?'border-t md:border-t-0 ':'')+(i%2?'md:border-l ':'')+(i>1?'md:border-t xl:border-t-0 ':'')+(i?'xl:border-l':'')}>
<div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-muted"><span className="grid size-7 shrink-0 place-items-center rounded-md bg-[var(--sunken)]"><c.Icon size={15} aria-hidden/></span>{c.label}</span><Evidence kind={c.kind} note={c.note}/></div>
<div className="flex items-baseline gap-1.5"><span className={'text-[40px] leading-none font-semibold tracking-[-0.03em] tabular-nums '+(c.tone??'')}>{c.value}</span>{c.unit&&<span className="text-sm font-medium text-muted">{c.unit}</span>}</div>
<p className="text-[12.5px] leading-snug text-muted">{c.sub}</p>
<div className="mt-auto">{c.src}</div>
</div>)}
</section>

<section aria-labelledby="suivi" className="grid gap-3">
<div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="suivi" className="text-[19px] font-semibold">Leaks tracked month by month</h2><p className="text-sm text-muted">Hover a curve for the monthly value · cobalt dashes = target</p></div>
<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
<Trend Icon={ReceiptText} title="Jobs never invoiced" kind="mesure" note="Visits billable under 2026 terms with no invoice 6 weeks later (visits up to 20/10/2026). Amount estimated with the price list."
 value={pct(uNow)} unit="of billable visits" delta={{text:pts(uNow-uThen)+' in a year',good:uNow<=uThen}} target={{v:0,label:'0 %'}}
 sub={<>{large(Math.round(+d.annual_unbilled))} excl. VAT unbilled over 12 months · {s?'':<>Paris {uSite('idf')} · Lyon {uSite('lyon')} · </>}target: invoice prepared on the work order day</>}
 points={U.map(x=>({label:month(x.m),v:ratio(x.unbilled,x.billable),tip:n(x.unbilled)+' / '+n(x.billable)+' · '+large(Math.round(x.eur))}))} fmt={pct} caption="% by visit month" sql={ADMIN_SQL.unbilled}/>
<Trend Icon={FileText} title="Quote turnaround time" kind="mesure" note="Days between the client’s request and the quote being sent, by request month (quotes sent)."
 value={dl.delai==null?'—':n(dl.delai,1)} unit="days (12 months)" delta={{text:pts(avgDelay(q12)-avgDelay(q0)).replace(' pt',' d')+' in a year',good:avgDelay(q12)<=avgDelay(q0)}} target={{v:2,label:'2 d'}}
 sub={<>{large(Math.round(sm.a_envoyer.montant))} excl. VAT of quotes never sent ({n(sm.a_envoyer.n)}) · target: draft ready during the visit</>}
 points={Q.map(x=>({label:month(x.m),v:x.delay,tip:n(x.n)+' quotes'}))} fmt={v=>n(v,1)+' d'} caption="days, by request month" sql={ADMIN_SQL.quotes+'\n\n'+devisQueries.delay}/>
<Trend Icon={BadgeCheck} title="Quote acceptance rate" kind="mesure" note="Accepted quotes / quotes with an outcome (accepted, declined, no answer). The target is the rate measured on quotes sent within 2 days."
 value={pct(acc(q12))} unit="over 12 months" delta={{text:pts(acc(q12)-acc(q0))+' in a year',good:acc(q12)>=acc(q0)}} target={dl.rapide==null?undefined:{v:dl.rapide*100,label:pct(dl.rapide*100)}}
 sub={<>Sent in ≤ 2 d: {dl.rapide==null?'—':pct(dl.rapide*100)} accepted ({n(dl.n_rapide)}) · over 7 d: {dl.lent==null?'—':pct(dl.lent*100)} ({n(dl.n_lent)})</>}
 points={Q.map(x=>({label:month(x.m),v:x.accept,tip:n(x.answered)+' quotes with an outcome'}))} fmt={pct} caption="% by request month" sql={ADMIN_SQL.quotes+'\n\n'+devisQueries.delay}/>
<Trend Icon={ShieldCheck} title="Warranty parts claimed" kind="mesure" note="Replacements eligible for manufacturer warranty (brand, duration, excluding consumables) that were claimed. 3-month rolling rate. Lower bound: 46 % of Lyon work orders have no machine ID. October-November 2026: 60-day window still open."
 value={pct(gNow)} unit="over 12 months" delta={{text:pts(gNow-gThen)+' in a year',good:gNow>=gThen}} target={{v:100,label:'100 %'}}
 sub={<>{large(Math.round(sum(g12,x=>x.eur)))} excl. VAT unclaimed over 12 months · {s?'':<>Paris {pct(ratio(a.warrantyBySite.c.idf,a.warrantyBySite.e.idf))} · Lyon {pct(ratio(a.warrantyBySite.c.lyon,a.warrantyBySite.e.lyon))} · </>}{n(+d.still_open)} still claimable</>}
 points={gRoll} fmt={pct} caption="3-month rolling %" sql={ADMIN_SQL.warranty}/>
<Trend Icon={RefreshCw} title="Express contract renewals" kind="mesure" note="By quarter: anniversaries followed by a still-active contract (renewed) vs end dates of expired contracts (lost). Rebuilt from start_date and end_date. Q4 2026 only covers October and November."
 value={pct(+d.renewal_rate_12m_pct)} unit="over 12 months" delta={{text:pts(rNow-rThen)+' vs 2025',good:rNow>=rThen}} target={best?{v:best.rate,label:pct(best.rate)}:undefined}
 sub={<>{n(+d.expired_12m)} contracts lost in 12 months = {large(Math.round(+d.expired_12m_eur))} excl. VAT/yr · target: best quarter observed ({best?quarter(best.q):'—'})</>}
 points={R.map(x=>({label:quarter(x.q),v:x.rate,tip:n(x.renewed)+' renewed · '+n(x.lost)+' lost'}))} fmt={pct} caption="% by quarter" sql={ADMIN_SQL.renewal}/>
<Trend Icon={Wallet} title="Days sales outstanding (DSO)" kind="mesure" note="Unpaid balance incl. VAT at month end / sales incl. VAT over the last 90 days × 90. Series from March 2025 (the export starts in December 2024). Target: the 50 days management thought it was holding."
 value={pNow?n(pNow.dso,0):'—'} unit="days" delta={pNow&&pYear?{text:pts(pNow.dso-pYear.dso).replace(' pt',' d')+' in a year',good:pNow.dso<=pYear.dso}:undefined} target={{v:50,label:'50 d'}}
 sub={<>{large(Math.round(pNow?.overdue??0))} incl. VAT overdue at end of November, of which {large(Math.round(pNow?.over1y??0))} over a year old{s?'':<> · Paris {n(a.lastDso.idf,0)} d · Lyon {n(a.lastDso.lyon,0)} d</>}</>}
 points={P.map(x=>({label:month(x.m),v:x.dso,tip:large(Math.round(x.overdue))+' overdue'}))} fmt={v=>n(v,0)+' d'} caption="days, month end" sql={ADMIN_SQL.receivables}/>
</div>
</section>

<section aria-labelledby="rapporte" className="grid gap-4 rounded-[10px] border border-line bg-surface p-5">
<div className="flex flex-wrap items-start justify-between gap-3">
<div><h2 id="rapporte" className="flex items-center gap-2 text-[19px] font-semibold"><Sparkles size={18} aria-hidden className="text-[var(--ai-ink)]"/>What Sentinel already brings in</h2>
<p className="text-sm text-muted">Actions prepared by the agents since {ag[0]?new Date(ag[0].since+'T00:00:00').toLocaleDateString('en-GB'):'—'} · nothing is sent without an employee</p></div>
<div className="flex flex-wrap gap-6 text-sm"><p><span className="block text-muted">Prepared</span><b className="text-[22px] font-semibold tabular-nums">{large(Math.round(prep))}</b></p><p><span className="block text-muted">Approved</span><b className="text-[22px] font-semibold text-[var(--gain)] tabular-nums">{large(Math.round(sec))}</b></p><p><span className="block text-muted">Hours saved</span><b className="text-[22px] font-semibold tabular-nums">{n(sum(ag,x=>x.hours),0)} h</b></p><Evidence kind="prouve" note="Amounts: sum of agent_actions.amount_eur. Hours: assumed minutes per action (Simulated)."/></div>
</div>
<ul className="flex flex-wrap gap-4 text-[13px]" aria-hidden><li className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[var(--gain)]"/>Approved by an employee</li><li className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[var(--ai)]"/>Prepared by AI, to approve</li></ul>
<table className="w-full text-sm"><caption className="sr-only">Amounts prepared and approved per agent</caption>
<thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 pr-3 font-medium">Agent</th><th className="w-[45%] py-2 font-medium"><span className="sr-only">Bar</span></th><th className="px-3 py-2 text-right font-medium">Prepared</th><th className="px-3 py-2 text-right font-medium">Approved</th><th className="py-2 pl-3 text-right font-medium">Hours</th></tr></thead>
<tbody>{ag.map(x=><tr key={x.agent} className="border-b border-[var(--line-soft)] last:border-0 hover:bg-[var(--subtle)]">
<td className="py-2 pr-3"><a href={link('/agents?agent='+x.agent)} className="font-medium text-[var(--ink)] no-underline hover:underline">{name(x.agent)}</a><small className="ml-2 text-xs text-muted">{n(x.n)} actions</small></td>
<td className="py-2"><div className="flex h-3.5 gap-[2px]" title={name(x.agent)+': '+large(Math.round(x.prepared))+' prepared, '+large(Math.round(x.secured))+' approved'}>{x.secured>0&&<i className="h-full rounded-l-[2px] bg-[var(--gain)]" style={{width:x.secured/agMax*100+'%'}}/>}{x.prepared-x.secured>0&&<i className="h-full rounded-r-[4px] bg-[var(--ai)]" style={{width:Math.max(.5,(x.prepared-x.secured)/agMax*100)+'%'}}/>}</div></td>
<td className="px-3 py-2 text-right tabular-nums">{large(Math.round(x.prepared))}</td>
<td className="px-3 py-2 text-right font-medium tabular-nums">{x.secured?large(Math.round(x.secured)):'—'}</td>
<td className="py-2 pl-3 text-right tabular-nums">{n(x.hours,1)} h</td></tr>)}</tbody></table>
<ChartSource sql={ADMIN_SQL.agents}/>
</section>
</div>}
