import Logo from '@/components/Logo'
import {business as b} from '@/lib/config/business'
import {n,euro,date} from '@/lib/format'
import {volumes} from '@/lib/queries/offer'
import {indicators,potential,REFERENCE_DATE} from '@/lib/queries/dashboard'
import Proof from '@/components/Proof'
import PrintButton from '@/components/contrat/PrintButton'
import {terms as t} from '@/components/contrat/terms'
import s from './contrat.module.css'

export const metadata={title:'Draft contract · Brévane Sentinel'}

// Amounts rounded to the euro for the contract text
const eur=(v:unknown)=>n(v)+' €'
const hours=(minutes:number)=>n(minutes/60)+' h'

export default async function Page(){
const [[group],[lyon],all]=await Promise.all([volumes(null),volumes('lyon'),indicators()])
const g=all.groupe,l=all.lyon
const monthlyLyon=lyon.team*b.monthly,monthlyGroup=group.team*b.monthly
const cap=b.target*b.share
const recurring=potential(g),recurringLyon=potential(l)
const yearMax=b.setup+monthlyGroup*12+cap
const cost={hosting:b.hosting*12,reports:b.report*group.visits,reminders:b.reminder*group.reminders}
const costTotal=cost.hosting+cost.reports+cost.reminders
const saved={reports:group.visits*b.minutes.facturation,reminders:group.reminders*b.minutes.relances,claims:Number(g.still_open)*b.minutes.garanties}
const scenarios=b.capture.map(p=>{const cashed=recurring*p/100,fee=Math.min(cashed*b.share,cap),price=b.setup+monthlyGroup*12+fee;return {p,cashed,fee,price,ratio:cashed/price}})

return <>
<div className={s.toolbar}><p>Draft for signature. Figures computed from Brévane data as of {date(REFERENCE_DATE)}.</p><div className={s.actions}><Proof keys={['unbilled','due','gas','overdue','warranty']}/><PrintButton/></div></div>

<article className={s.sheet}>
<header className={s.masthead}>
<div className={s.mark}><Logo size={20}/>Brévane Sentinel</div>
<div className={s.ref}>{t.provider} for {t.client}<br/>Draft submitted for signature, non-binding until signed<br/>Data as of {date(REFERENCE_DATE)}</div>
</header>

<h1 className={s.title}>Commercial proposal and draft contract — Sentinel</h1>
<p className={s.lede}>One tool for Paris and Lyon, in which AI agents prepare work orders, invoices, reminders and renewals, and a Brévane employee approves every action. Pilot in Lyon from the Monday after signature, then rollout to Paris.</p>

<div className={s.parties}>
<div className={s.party}><small>The provider</small><strong>{t.provider}</strong><span>AI consulting and integration agency</span><span>Hereinafter “the Provider”</span></div>
<div className={s.party}><small>The client</small><strong>{t.client}</strong><span>Represented by {t.ceo}, President</span><span>Under safeguard proceedings since {t.procedureSince}, court-appointed administrator: {t.administrator}</span><span>Hereinafter “Brévane”</span></div>
</div>

<section className={s.article}>
<h2><span>Article 1.</span>Purpose</h2>
<p>The Provider sets up and runs the Sentinel tool for Brévane, which includes:</p>
<ul>
<li><b>Technicians’ voice work order</b>: the technician dictates or types the report from their phone; the tool extracts the machine, parts, warranty and the day’s invoice.</li>
<li><b>The cash hunter</b>: forgotten invoices prepared as drafts, pre-filled warranty claims, overdue payment reminders, contract renewal proposals.</li>
<li><b>The client radar</b>: alerts on clients to follow up (repeated breakdowns without a contract, F-gas check due, contract expiring) with a priced offer.</li>
<li><b>Paris and Lyon unified</b>: one client record, one machine list and one billing tracker shared by both branches, built from Sellsy, Sage 100 and EBP.</li>
</ul>
</section>

<section className={s.article}>
<h2><span>Article 2.</span>What Brévane gets the Monday after signature</h2>
<ul>
<li>The {n(lyon.team)} scheduled Lyon technicians receive a link on their phone. The paper work order is replaced by a dictated one, reviewed in the van and approved in one click.</li>
<li>The Lyon office sees the actions prepared by the agents every morning (invoices, reminders, warranties) and approves, edits or rejects them.</li>
<li>{t.ceo} gets a cockpit that quantifies what has been approved, with the source of every amount, ready to show the court-appointed administrator.</li>
</ul>
<p>Paris joins the tool after the pilot review (article 4), without changing its data entry habits on the existing mobile app.</p>
</section>

<section className={s.article}>
<h2><span>Article 3.</span>Pricing</h2>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Item</th><th className={s.num}>Amount excl. VAT</th></tr></thead>
<tbody>
<tr><td>One-off setup<small>Import of both branches’ data, technician accounts, agent configuration, on-site training.</small></td><td className={s.num}>{euro(b.setup)}</td></tr>
<tr><td>Monthly subscription per scheduled active technician<small>Hosting, AI model, maintenance and support included.</small></td><td className={s.num}>{euro(b.monthly)}</td></tr>
<tr><td>During the Lyon pilot<small>{n(lyon.team)} technicians × {euro(b.monthly)}</small></td><td className={s.num}>{euro(monthlyLyon)} / month</td></tr>
<tr><td>After rollout to Paris<small>{n(group.team)} scheduled group technicians × {euro(b.monthly)}</small></td><td className={s.num}>{euro(monthlyGroup)} / month</td></tr>
<tr><td>Success fee<small>Only on amounts actually collected by Brévane from an action prepared by the tool and approved by a Brévane employee: invoices created by the tool, warranty credits obtained, contracts signed or renewed, invoices chased. For a contract, only the first year counts.</small></td><td className={s.num}>{n(100*b.share)} %</td></tr>
<tr><td>Annual success fee cap<small>{n(100*b.share)} % of the {eur(b.target)} yearly target set for the safeguard plan. Anything above stays with Brévane.</small></td><td className={s.num}>{euro(cap)}</td></tr>
</tbody>
<tfoot><tr><td>Maximum amount in year one, cap reached</td><td className={s.num}>{euro(yearMax)}</td></tr></tfoot>
</table></div>
<p>The success fee is calculated monthly on payments matched in Brévane’s accounts and invoiced the following month, with the list of actions concerned. No uncollected amount and no action rejected by Brévane is ever charged.</p>
<p className={s.clause}><strong>Safeguard proceedings.</strong> The total setup commitment, the only capital expense, is set at {euro(b.setup)} excl. VAT and the Provider undertakes to keep it below {eur(t.threshold)} excl. VAT, the threshold above which the court-appointed administrator’s authorisation would be required. No additional setup fee can be charged. The subscription is an operating expense, cancellable monthly. This draft is nevertheless sent to {t.administrator} for information.</p>
</section>

<section className={s.article}>
<h2><span>Article 4.</span>Timeline</h2>
<div className={s.weeks}>
<div className={s.week}><b>Week 1</b><strong>Lyon live</strong><p>EBP data import, technician accounts, first dictated work order on Monday. Ride-alongs in the vans.</p></div>
<div className={s.week}><b>Week 2</b><strong>Cash hunter in Lyon</strong><p>Forgotten invoices drafted, reminders and warranties prepared. The office approves every morning.</p></div>
<div className={s.week}><b>Week 3</b><strong>Review with {t.ceo}</strong><p>Approved actions, amounts collected, hours given back to the office. Decision to extend to Paris or stop.</p></div>
<div className={s.week}><b>Week 4</b><strong>Rollout to Paris</strong><p>Sellsy and Sage 100 import, shared client record, client radar across both branches.</p></div>
</div>
</section>

<section className={s.article}>
<h2><span>Article 5.</span>Identified potential and tracked indicators</h2>
<p>The amounts below are computed from Brévane data as of {date(REFERENCE_DATE)}. They describe a <b>potential</b>, not a guaranteed result: what gets collected depends on the actions Brévane approves and on its clients paying. The Provider commits to the means: preparing every listed action, with its source, within the stated time.</p>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Source of value</th><th>Provider commitment</th><th className={s.num}>Lyon</th><th className={s.num}>Group</th></tr></thead>
<tbody>
<tr><td>Completed jobs never invoiced, last 12 months<small>{n(g.unbilled_count)} jobs in the backlog across history</small></td><td>One draft invoice per job, within 24 h of the work order closing</td><td className={s.num}>{eur(l.annual_unbilled)}</td><td className={s.num}>{eur(g.annual_unbilled)}</td></tr>
<tr><td>Express-renewal contracts expired without a proposal, last 12 months<small>{n(g.expired_12m)} contracts</small></td><td>A renewal proposal ready 60 days before each expiry</td><td className={s.num}>{eur(l.expired_12m_eur)}</td><td className={s.num}>{eur(g.expired_12m_eur)}</td></tr>
<tr><td>F-gas leak checks due, clients without a contract, per year<small>{n(g.machines)} machines at {n(g.clients)} clients</small></td><td>One check offer per client concerned, grouped by route</td><td className={s.num}>{eur(l.annual_eur)}</td><td className={s.num}>{eur(g.annual_eur)}</td></tr>
</tbody>
<tfoot><tr><td colSpan={2}>Identified recurring potential, per year</td><td className={s.num}>{eur(recurringLyon)}</td><td className={s.num}>{eur(recurring)}</td></tr></tfoot>
</table></div>
<p>One-off cash, tracked separately and never added to the recurring potential: {eur(g.overdue_ttc)} incl. VAT of overdue unpaid invoices ({n(g.overdue_count)} invoices), and {eur(g.warranty_eur)} of warranty claims still within the manufacturer deadline ({n(g.still_open)} parts). A reminder or claim is prepared for each.</p>
</section>

<section className={s.article}>
<h2><span>Article 6.</span>Humans decide</h2>
<p className={s.clause}><strong>No action is sent without approval from a Brévane employee.</strong> The agents prepare; a named Brévane person approves, edits or rejects. Every approval is logged with its author, its date and the source of the amounts.</p>
<p>Sentinel cuts no jobs and replaces no employee. It gives teams back the time spent re-typing paper work orders, searching two software systems for information and chasing payments by hand. That time stays with the same people, in line with Brévane’s commitments during the safeguard proceedings.</p>
</section>

<section className={s.article}>
<h2><span>Article 7.</span>Data, GDPR and AI transparency</h2>
<ul>
<li>Brévane’s data is hosted in the European Union and remains its property. It is not used to train any model.</li>
<li>The Provider acts as a processor within the meaning of article 28 of the GDPR; a data processing agreement is appended to the signed contract.</li>
<li>Any text written by AI is flagged as such in the tool. How each amount is calculated can be viewed through a “Source” link.</li>
<li>At the end of the contract, Brévane gets all its data back in a standard format, then the Provider deletes it.</li>
</ul>
</section>

<section className={s.article}>
<h2><span>Article 8.</span>Term and termination</h2>
<p>The contract takes effect on signature, with no minimum commitment period. Either party may terminate it at the end of any month, in writing, with one month’s notice. The success fee remains due on payments recorded before the end date. The setup fee is non-refundable.</p>
</section>

<section className={s.article}>
<h2><span>Signatures</span></h2>
<p>Made in two original copies.</p>
<div className={s.signatures}>
<div className={s.sign}><small>For the Provider</small><strong>{t.provider}</strong><span className={s.line}>Name and title</span><span className={s.line}>Date</span><div className={s.box}>Signature preceded by “Read and approved”</div></div>
<div className={s.sign}><small>For the client</small><strong>{t.client}</strong><span className={s.line}>{t.ceo}, President</span><span className={s.line}>Date</span><div className={s.box}>Signature preceded by “Read and approved”</div></div>
<div className={`${s.sign} ${s.visa}`}><small>Acknowledgement for information, not required for an expense below the threshold</small><span className={s.line}>{t.administrator}, court-appointed administrator</span></div>
</div>
</section>

<section className={s.annex}>
<h2 className={s.title}>Appendix. Assumptions and real cost</h2>
<p className={s.lede}>What the service really costs the Provider, against the price Brévane pays. Unit costs are the Provider’s assumptions; volumes come from Brévane data over the last twelve months.</p>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Annual cost item</th><th className={s.num}>Amount</th></tr></thead>
<tbody>
<tr><td>App and database hosting<small>{euro(b.hosting)} per month</small></td><td className={s.num}>{euro(cost.hosting)}</td></tr>
<tr><td>AI model for work orders<small>{n(group.visits)} completed visits × {euro(b.report)}</small></td><td className={s.num}>{euro(cost.reports)}</td></tr>
<tr><td>AI model for reminders<small>{n(group.reminders)} reminders × {euro(b.reminder)}</small></td><td className={s.num}>{euro(cost.reminders)}</td></tr>
</tbody>
<tfoot><tr><td>Total technical cost</td><td className={s.num}>{euro(costTotal)}</td></tr>
<tr><td>Annual subscription paid by Brévane, full group</td><td className={s.num}>{euro(monthlyGroup*12)}</td></tr>
<tr><td>Technical margin excluding success fee, before Provider salaries</td><td className={s.num}>{euro(monthlyGroup*12-costTotal)}</td></tr></tfoot>
</table></div>

<h3 className={s.article}>What Brévane pays depending on what is collected</h3>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Share of recurring potential collected</th><th className={s.num}>Collected by Brévane</th><th className={s.num}>Success fee</th><th className={s.num}>Total price, year 1</th><th className={s.num}>Collected per €1 paid</th></tr></thead>
<tbody>{scenarios.map(x=><tr key={x.p}><td>{n(x.p)} %</td><td className={s.num}>{eur(x.cashed)}</td><td className={s.num}>{eur(x.fee)}</td><td className={s.num}>{eur(x.price)}</td><td className={s.num}>{n(x.ratio,2)} €</td></tr>)}</tbody>
</table></div>
<p>Revenue scenarios before job costs, for the full group. They illustrate the pricing formula; no collection is guaranteed.</p>

<h3 className={s.article}>Time given back to teams, per year</h3>
<div className={s.scroll}><table className={s.table}>
<thead><tr><th>Task prepared by the tool</th><th className={s.num}>Assumption</th><th className={s.num}>Time saved</th></tr></thead>
<tbody>
<tr><td>Invoice drawn from the work order ({n(group.visits)} visits)</td><td className={s.num}>{n(b.minutes.facturation)} min</td><td className={s.num}>{hours(saved.reports)}</td></tr>
<tr><td>Reminder prepared ({n(group.reminders)} reminders)</td><td className={s.num}>{n(b.minutes.relances)} min</td><td className={s.num}>{hours(saved.reminders)}</td></tr>
<tr><td>Pre-filled warranty claim ({n(g.still_open)} open)</td><td className={s.num}>{n(b.minutes.garanties)} min</td><td className={s.num}>{hours(saved.claims)}</td></tr>
</tbody>
<tfoot><tr><td colSpan={2}>Total</td><td className={s.num}>{hours(saved.reports+saved.reminders+saved.claims)}</td></tr></tfoot>
</table></div>
<p className={s.foot}>Safeguard plan target to present before {t.planDeadline}: {eur(b.target)} of additional profit per year. Sources: Sentinel queries on the Brévane database (jobs, contracts, machine fleet, invoices, warranties), available from the “Source” link in the online version.</p>
</section>
</article>
</>}
