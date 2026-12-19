'use client'
import {useState} from 'react'
import {business as b} from '@/lib/config/business'
import {euro,n} from '@/lib/format'
import {Printer,Check,UserCheck,Users,FileSearch,HandCoins} from 'lucide-react'
import s from './offer.module.css'
import Evidence from './Evidence'
import {ArtIcon} from './PageHero'

export default function Offer({team,visits,reminders,potential}:{team:number,visits:number,reminders:number,potential:number}){
  const [part,set]=useState(b.capture[0])
  const monthly=team*b.monthly,fixed=b.setup+monthly*12,captured=potential*part/100,price=fixed+captured*b.share,cost=b.hosting*12+b.report*visits+b.reminder*reminders
  const costs:[string,number][]=[['Vercel and Supabase hosting · '+euro(b.hosting)+'/month',b.hosting*12],[n(visits)+' reports analysed × '+euro(b.report),visits*b.report],[n(reminders)+' reminders × '+euro(b.reminder),reminders*b.reminder]]
  return <>
    <section className={s.hero}>
      <div>
        <h1>A pilot in Lyon from Monday, then Paris</h1>
        <p>At Brévane, a job is now finished when it is ready to be billed.</p>
        <ul className={s.gets}>
          <li><Check/>A report dictated or typed, reviewed in the van.</li>
          <li><Check/>Invoices, warranty claims and reminders ready to approve.</li>
          <li><Check/>Contracts to renew and checks to offer.</li>
          <li><Check/>One shared client record for Paris and Lyon.</li>
        </ul>
        <div className={s.actions}><button className={s.print} onClick={()=>window.print()}><Printer size={16}/>Print the offer</button></div>
      </div>
      <ArtIcon art="contrat" className="self-center justify-self-center"/>
    </section>

    <section className={s.price} aria-label="Commercial proposal excluding VAT">
      <div><span className={s.label}>Subscription <Evidence kind="mesure" note="Number of technicians read from the schedule."/></span><span className={s.big}>{euro(monthly)}<small> excl. VAT/month</small></span><span className={s.note}>{n(team)} scheduled technicians × {euro(b.monthly)} per month</span></div>
      <div><span className={s.label}>One-off setup</span><span className={s.mid}>{euro(b.setup)}</span><span className={s.note}>Once only, at the start of the pilot.</span></div>
      <div><span className={s.label}>Success fee</span><span className={s.mid}>{n(100*b.share)}%</span><span className={s.note}>Only on amounts actually collected thanks to approved actions.</span></div>
    </section>

    <div className={s.two}>
      <section className={s.panel}>
        <h2>Our real cost over one year <Evidence kind="simule" note="Assumed unit costs, applied to measured volumes."/></h2>
        <div className={s.table}>
          {costs.map(([l,v])=><div key={l}><span>{l}</span><b>{euro(v)}</b></div>)}
          <div className={s.total}><span>Annual total</span><b>{euro(cost)}</b></div>
          <div className={s.margin}><span>Technical margin excl. success fee</span><b>{euro(monthly*12-cost)}</b></div>
        </div>
        <small>Unit assumptions applied to completed visits and reminders on invoices issued over twelve months. Excludes support and salaries.</small>
      </section>

      <section className={s.panel}>
        <h2>Return on investment, first year</h2>
        <p className={s.note}>{euro(potential)} excl. VAT of annual potential <Evidence kind="mesure"/>: checks, expired contracts and unbilled work. How much will be collected?</p>
        <div className={s.seg} role="group" aria-label="Share collected">{b.capture.map(v=><button key={v} aria-pressed={part===v} onClick={()=>set(v)}>{v}%</button>)}</div>
        <div className={s.table}>
          <div><span>Simulated collections <Evidence kind="simule" note="Depends on the share collected chosen above."/></span><b>{euro(captured)}</b></div>
          <div><span>Annual price, setup and success fee included</span><b>{euro(price)}</b></div>
        </div>
        <div className={s.ratio}><strong>€{n(captured/price,2)}</strong><span>collected per euro paid</span></div>
        <small>Revenue scenario, before job costs. No collection guaranteed.</small>
      </section>
    </div>

    <section className={s.why}>
      <h2>Why Marion signs</h2>
      <ul className={s.reasons}>
        <li><UserCheck/><b>The office keeps the decision</b><p>Every invoice, reminder or claim waits for an approval click. Nothing goes to a client on its own.</p></li>
        <li><Users/><b>No hiring, no jobs cut</b><p>The same team handles more cases, faster.</p></li>
        <li><FileSearch/><b>Evidence for the court administrator</b><p>Every amount links to its source. Marion presents the approvals as they are.</p></li>
        <li><HandCoins/><b>Paid when Brévane gets paid</b><p>Beyond the subscription, we only earn on money actually recovered.</p></li>
      </ul>
    </section>
  </>
}
