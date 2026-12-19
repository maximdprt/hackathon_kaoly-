import {Mic,Sparkles,UserCheck,Handshake,TrendingUp,Rocket} from 'lucide-react'
import Deck,{type Slide} from '@/components/pitch/Deck'
import PitchVideo from '@/components/pitch/PitchVideo'
import s from '@/components/pitch/pitch.module.css'
import {n} from '@/lib/format'
import {pitchData} from '@/lib/queries/pitch'
import P from '@/lib/config/pitch-numbers.json'

export const dynamic='force-dynamic'
export const metadata={title:'Pitch · Brévane Sentinel'}

// Pitch de la finale (3 min, en anglais, à deux voix) : déroulé et texte dans PITCH.md.
// Chiffres Brévane : calculés en direct sur la base. Business plan, coûts, prix et levée :
// lib/config/pitch-numbers.json, copie de docs/pitch-numbers.json que régénère docs/business-plan.py.
const v=(k:keyof typeof P)=>P[k].value
const en=(x:number,d=0)=>x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d})
const eur=(x:unknown)=>{const a=Number(x),sign=a<0?'−':'';const b=Math.abs(a);return sign+'€'+(b>=1e9?en(b/1e9,2)+'B':b>=1e6?en(b/1e6,b>=1e7?0:2)+'M':b>=1e4?en(b/1e3)+'k':en(b))}
const pct=(x:number)=>en(x*100)+'%'

export default async function Pitch(){
  const d=await pitchData(),g=d.groupe
  const warrantyBase=Number(g.eligible)-Number(g.still_open),claimedPct=warrantyBase?100-Number(g.missed)/warrantyBase*100:0
  const firms=Math.round(v('sam_arr')/v('arr_per_client'))
  const tiers=[
    {name:'Terrain',what:'The technician app: voice job report, invoice the same day',k:'terrain'},
    {name:'Pilotage',what:'+ the agents: cash, quotes, warranties, renewals',k:'pilotage',star:true},
    {name:'Croissance',what:'+ 10% of new money only (F-gas checks, contracts)',k:'croissance'},
  ] as {name:string,what:string,k:string,star?:boolean}[]
  const t=(k:string,f:string)=>v((k+'_'+f) as keyof typeof P)
  const plan=[2027,2028,2029].map(y=>({y,clients:v(`plan_${y}_clients` as keyof typeof P),arr:v(`plan_${y}_arr` as keyof typeof P),ebitda:v(`plan_${y}_ebitda` as keyof typeof P)}))

  const slides:Slide[]=[
    {title:'Opening film',seconds:60,
      say:`MAXIM: "This is Brévane. 150 people, two sites, under court protection. They need one million euros a year. They can't hire. They can't fire." CORENTIN: "So we opened their data. ${en(Number(g.unbilled_count))} jobs done, and never invoiced. ${en(Number(g.missed))} warranty claims missed. Quotes sent within 2 days: ${pct(v('quotes_fast_accept'))} signed. Later: ${pct(v('quotes_slow_accept'))}." MAXIM: "Meet Sentinel. The technician has no PC, just his phone. He talks for thirty seconds. Sentinel writes the report, finds the warranty, prices the invoice, prepares the quote. The office validates in one click. Nobody replaced." CORENTIN: "Every intervention, billed."`,
      body:<PitchVideo src="/video/sentinel-pitch.mp4" poster="/video/sentinel-pitch.jpg"/>},

    {title:'The problem',seconds:25,
      say:`CORENTIN: "Brévane is not an exception. In France, ${en(v('market_firms'))} refrigeration companies work the same way. The technician writes on paper, the invoice lives in another tool, and nobody connects the two. The money leaks between the van and the invoice. We start with refrigeration; every field-service trade has the same leak."`,
      body:<>
        <h1 className={s.title}>The money leaks between the van and the invoice.</h1>
        <p className={s.lead}>Brévane’s own data, Paris + Lyon, as of 1 December 2026.</p>
        <div className={`${s.proofs} ${s.push}`} style={{gridTemplateColumns:'repeat(4,minmax(0,1fr))'}}>
          <div className={s.proof}><span className={`${s.figure} ${s.loss}`}>{en(Number(g.unbilled_count))}</span><span className={s.figureLabel}>jobs done, never invoiced</span><span className={s.small}>{eur(g.unbilled_estimated_eur)} excl. VAT</span></div>
          <div className={s.proof}><span className={`${s.figure} ${s.loss}`}>{en(claimedPct)}%</span><span className={s.figureLabel}>of warranty claims filed</span><span className={s.small}>{en(Number(g.missed))} parts never claimed</span></div>
          <div className={s.proof}><span className={`${s.figure} ${s.loss}`}>{eur(g.overdue_ttc)}</span><span className={s.figureLabel}>overdue, never chased</span><span className={s.small}>{en(Number(g.overdue_count))} invoices incl. VAT</span></div>
          <div className={s.proof}><span className={s.figure}>{eur(v('fgas_overdue_revenue'))}</span><span className={s.figureLabel}>F-gas checks never offered</span><span className={s.small}>per year</span></div>
        </div>
        <div className={s.band}><TrendingUp aria-hidden/>{en(v('market_firms'))} refrigeration companies in France, {eur(v('market_revenue'))} of revenue. Same leak in every field-service trade.</div>
      </>},

    {title:'Business plan',seconds:30,
      say:`MAXIM: "For Brévane, year one: ${eur(v('value_prudent'))} if it goes badly, ${eur(v('value_central'))} in our central case, ${eur(v('value_high'))} if it goes well. That's a third of their target, without a single hire. For us: ${plan[0].clients} clients in 2027, ${plan[2].clients} in 2029, about ${eur(plan[2].arr)} of recurring revenue, profitable in 2029. Every number on our screens opens to the query behind it."`,
      body:<>
        <h1 className={s.title}>A third of Brévane’s target, in year one. Without a single hire.</h1>
        <div className={`${s.model} ${s.push}`}>
          <div className={s.col}><h3>Value for Brévane, year 1</h3>
            <div className={s.line}>Prudent<b>{eur(v('value_prudent'))}</b></div>
            <div className={`${s.line} ${s.total}`}>Central<b>{eur(v('value_central'))}</b></div>
            <div className={s.line}>High<b>{eur(v('value_high'))}</b></div>
            <span className={`${s.ratio} ${s.gain}`}>{pct(v('target_share_central'))}</span>
            <p className={s.small}>of the €1M/year safeguard target · extra operating profit</p>
          </div>
          <div className={s.col}><h3>Our plan</h3>
            {plan.map(p=><div key={p.y} className={`${s.line} ${p.y===2029?s.total:''}`}><span>{p.y} · {p.clients} clients</span><b>{eur(p.arr)} ARR</b></div>)}
            {plan.map(p=><div key={'e'+p.y} className={s.line}><span>Operating result {p.y}</span><b className={p.ebitda<0?s.loss:s.gain}>{eur(p.ebitda)}</b></div>)}
          </div>
          <div className={s.col}><h3>Market</h3>
            <div className={s.line}>Refrigeration firms, France<b>{en(v('market_firms'))}</b></div>
            <div className={s.line}>With 20+ employees<b>{en(firms)}</b></div>
            <div className={`${s.line} ${s.total}`}>Addressable ARR<b>{eur(v('sam_arr'))}</b></div>
            <p className={s.small}>Next: every field-service trade.</p>
          </div>
        </div>
      </>},

    {title:'Costs and pricing',seconds:30,
      say:`CORENTIN: "Running Sentinel for Brévane costs us about ${eur(t('pilotage','cost_month'))} a month: hosting, AI, SMS, and mostly human support. AI is the cheap part: ${en(v('ai_cost_per_report')*100)} cents per job report. We sell three tiers: Terrain, ${eur(t('terrain','price_month'))} a month. Pilotage, ${eur(t('pilotage','price_month'))}. Croissance, ${eur(t('croissance','price_month'))} plus 10% of new money only. Set-up stays under the court's €10k cap. On Pilotage, Brévane gets back ${en(t('pilotage','roi_central'),1)} times what it pays in year one."`,
      body:<>
        <h1 className={s.title}>AI costs {en(v('ai_cost_per_report')*100)} cents per job report. Brévane gets back {en(t('pilotage','roi_central'),1)}× what it pays.</h1>
        <div className={`${s.model} ${s.push}`}>
          {tiers.map(x=><div key={x.k} className={s.col} style={x.star?{outline:'2px solid var(--ink)',outlineOffset:'1cqw',borderRadius:'.4cqw'}:undefined}>
            <h3>{x.name}{x.star?' · recommended':''}</h3>
            <p className={s.small}>{x.what}</p>
            <div className={`${s.line} ${s.total}`}>Price / month<b>{eur(t(x.k,'price_month'))}</b></div>
            <div className={s.line}>One-time set-up<b>{eur(t(x.k,'setup'))}</b></div>
            <div className={s.line}>Our full cost / month<b>{eur(t(x.k,'cost_month'))}</b></div>
            <div className={s.line}>Gross margin<b>{pct(t(x.k,'gross_margin'))}</b></div>
            <span className={`${s.ratio} ${s.gain}`}>{en(t(x.k,'roi_central'),1)}×</span>
            <p className={s.small}>value for Brévane ÷ year-1 fee</p>
          </div>)}
        </div>
        <p className={s.small}>Costs from public prices (Vercel, Supabase, Claude, Twilio, Resend) + support at a loaded engineer day of {eur(v('engineer_day_cost'))}. Set-up always under the €10k court cap.</p>
      </>},

    {title:'The ask',seconds:25,
      say:`MAXIM: "We're raising ${eur(v('raise_amount'))} at ${eur(v('pre_money'))} pre-money. That buys 18 months of runway. Our target is ${plan[2].clients} clients and about ${eur(plan[2].arr)} of recurring revenue in 2029, the year we turn profitable. From Kaoly we're asking for more than money: introductions to the companies in your portfolio that send technicians into the field."`,
      body:<>
        <h1 className={s.title}>We’re raising {eur(v('raise_amount'))}.</h1>
        <div className={`${s.offer} ${s.push}`}>
          <ol>
            <li><span><Rocket aria-hidden/></span><div><b>{eur(v('raise_amount'))} at {eur(v('pre_money'))} pre-money.</b> 18 months of runway.</div></li>
            <li><span><TrendingUp aria-hidden/></span><div><b>{plan[2].clients} clients, {eur(plan[2].arr)} ARR in 2029</b>, the year we turn profitable.</div></li>
            <li><span><Handshake aria-hidden/></span><div><b>Kaoly as a distribution partner:</b> {pct(v('kaoly_share'))} of first-year recurring revenue for each client you bring.</div></li>
          </ol>
          <div className={s.ask}>
            <h3>The ask</h3>
            <span className={s.askFigure}>{eur(v('raise_amount'))}</span>
            <p>and introductions to the field-service companies in your portfolio.</p>
          </div>
        </div>
      </>},

    {title:'Close',seconds:10,
      say:`CORENTIN: "Marion, let's start Monday, in Lyon." MAXIM: "${en(d.volumes.team)} technicians. One phone each. Every intervention, billed."`,
      body:<div className={s.hook} style={{alignItems:'center'}}>
        <div className={s.hookText}>
          <h1 className={s.huge}><span>Marion, let’s start Monday, in Lyon.</span><span className={s.accent}>Every intervention, billed.</span></h1>
          <div className={s.band}><Mic aria-hidden/>{en(d.volumes.team)} technicians · one phone each <Sparkles aria-hidden/>agents prepare <UserCheck aria-hidden/>the office validates</div>
          <p className={s.small}>brevane-os.vercel.app</p>
        </div>
      </div>},
  ]
  return <Deck slides={slides}/>
}
