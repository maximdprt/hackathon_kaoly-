import Deck,{type Slide} from '@/components/pitch/Deck'
import PitchVideo from '@/components/pitch/PitchVideo'
import Mark from '@/components/pitch/Mark'
import s from '@/components/pitch/pitch.module.css'
import {pitchData} from '@/lib/queries/pitch'
import P from '@/lib/config/pitch-numbers.json'

export const dynamic='force-dynamic'
export const metadata={title:'Pitch · Brévane Sentinel'}

// Pitch de la finale (3 min, en anglais, à deux voix). Règle : 2-3 chiffres clés par slide, presque aucun texte ;
// tout le reste se dit à l'oral (notes du présentateur : touche N). Comment défendre chaque chiffre : PITCH.md.
// Chiffres Brévane : calculés en direct sur la base. Business plan, prix et levée : lib/config/pitch-numbers.json,
// copie de docs/pitch-numbers.json (docs/business-plan.py).
const v=(k:keyof typeof P)=>P[k].value
const en=(x:number,d=0)=>x.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d})
const eur=(x:unknown)=>{const a=Number(x),sign=a<0?'−':'';const b=Math.abs(a);return sign+'€'+(b>=1e9?en(b/1e9,2)+'B':b>=1e6?en(b/1e6,b>=1e7?1:2)+'M':b>=1e4?en(b/1e3)+'k':en(b))}
const pct=(x:number)=>en(x*100)+'%'

// Coût de production du palier Pilotage pour Brévane (62 techniciens), € par an : docs/business-plan.md § 8.3,
// prix publics vérifiés le 19/12/2026 (Vercel, Supabase, Sentry, Claude, Resend, Twilio) et support à 48,87 €/h.
const COSTS:[string,string,number][]=[
  ['Hosting + database + monitoring','Vercel, Supabase, Sentry',1032],
  ['AI job reports','26,292 reports × €0.03',794],
  ['Voice transcription','2 min per report',158],
  ['AI quotes, reminders, warranties','Claude API',243],
  ['Customer SMS + e-mails','Twilio, Resend',2437],
  ['Safety margin','+20% on usage',933],
  ['Support & maintenance','8 h / month',4692],
]

export default async function Pitch(){
  const d=await pitchData(),g=d.groupe
  // Un seul abonnement : notre coût complet (palier Pilotage, business-plan.md § 8.3) ÷ techniciens ÷ (1 − 70 % de marge visée), arrondi à l'euro supérieur.
 const perTech=Math.ceil(v('pilotage_cost_month')/d.volumes.team/(1-0.7)),monthly=perTech*d.volumes.team,roi=v('pilotage_value_central')/(monthly*12+v('pilotage_setup')),costTech=v('pilotage_cost_month')/d.volumes.team,valueTech=v('pilotage_value_central')/d.volumes.team/12,payback=(monthly*12+v('pilotage_setup'))/(v('pilotage_value_central')/12)
 const eur2=(x:number)=>'€'+en(x,2)
 const costYear=COSTS.reduce((t,c)=>t+c[2],0)
  const roadmap=[
    {when:'6 months',what:'Brévane live',figure:`${en(d.volumes.team)} technicians`,sub:'Lyon, then Paris'},
    {when:'1 year',what:`${v('plan_2027_clients')} clients`,figure:eur(v('plan_2027_arr'))+' ARR',sub:'refrigeration, France'},
    {when:'2 years',what:`${v('plan_2028_clients')} clients`,figure:eur(v('plan_2028_arr'))+' ARR',sub:`break-even 2029 · ${v('plan_2029_clients')} clients`},
  ]

  const slides:Slide[]=[
    {title:'Opening film',seconds:60,
      say:`Film, 60 s. Let it play. It ends on the question: "Great. But what does it really change for Brévane?" → next slide.`,
      body:<PitchVideo src="/video/sentinel-pitch.mp4" poster="/video/sentinel-pitch.jpg"/>},

    {title:'The problem',seconds:25,
      say:`CORENTIN: "Brévane's money is leaking. Three numbers, all from their own database. One: ${en(Number(g.unbilled_count))} jobs were done and never invoiced. That's ${eur(g.unbilled_estimated_eur)} of work given away. Two: quotes. Sent within two days, ${pct(v('quotes_fast_accept'))} get signed. Sent later, ${pct(v('quotes_slow_accept'))}. And most of them are sent late. Three: ${en(Number(g.missed))} parts were under manufacturer warranty, and nobody claimed them, so Brévane paid for them. Nobody is lazy here: the information never gets from the van to the office."`,
      body:<>
        <div className={s.head}><h1 className={s.title}>Brévane’s money is leaking.</h1><Mark/></div>
        <div className={s.keys}>
          <div className={s.key}><strong className={s.loss}>{eur(g.unbilled_estimated_eur)}</strong><span>Never invoiced</span><small>{en(Number(g.unbilled_count))} jobs done</small></div>
          <div className={s.key}><strong className={s.loss}>−{en((v('quotes_fast_accept')-v('quotes_slow_accept'))*100)} pts</strong><span>Quotes sent late</span><small>signed: {pct(v('quotes_fast_accept'))} within 2 days, {pct(v('quotes_slow_accept'))} later</small></div>
          <div className={s.key}><strong className={s.loss}>{en(Number(g.missed))}</strong><span>Warranties missed</span><small>{eur(g.missed_eur)} paid by Brévane</small></div>
        </div>
      </>},

    {title:'Business model',seconds:30,
      say:`MAXIM: "One subscription, priced per technician: ${eur(perTech)} per technician per month, everything included: the technician app, the six agents, SMS, support. Why forty-seven? Our real cost is ${eur2(costTech)} per technician; we add a standard seventy percent software margin. The value for Brévane is ${eur(valueTech)} per technician per month: they keep ${pct(1-perTech/valueTech)} of it. For Brévane's ${en(d.volumes.team)} technicians that's ${eur(monthly)} a month, plus a one-time set-up of ${eur(v('pilotage_setup'))}, under the court's ten-thousand-euro cap. How we priced it: our real cost to run Brévane is ${eur(v('pilotage_cost_month'))} a month, we divide by the technicians and keep a seventy percent software margin. And Brévane gets back ${eur(v('pilotage_value_central'))} of profit in year one, about ${en(roi,1)} times what it pays. Zero hires, zero job cuts."`,
      body:<>
        <div className={s.head}><h1 className={s.title}>One subscription. Zero hires, zero job cuts.</h1><Mark/></div>
        <div className={s.tiers} style={{gridTemplateColumns:'1fr'}}>
          <div className={`${s.tierBox} ${s.on}`}><span>Sentinel · everything included</span><strong>{eur(perTech)}<small> /technician /month</small></strong><small>technician app · 6 AI agents · SMS · support — for Brévane: {eur(monthly)}/month ({en(d.volumes.team)} technicians) + {eur(v('pilotage_setup'))} set-up</small></div>
        </div>
        <div className={s.keys}>
          <div className={s.key}><strong>{eur2(costTech)}</strong><span>Our real cost</span><small>per technician / month · hosting, AI, SMS, support</small></div>
          <div className={s.key}><strong className={s.gain}>{eur(perTech)}</strong><span>Our price = cost ÷ 0.30</span><small>standard 70% software margin</small></div>
          <div className={s.key}><strong>{eur(valueTech)}</strong><span>Value for Brévane</span><small>per technician / month · {eur(v('pilotage_value_central'))} profit in year 1</small></div>
        </div>
        <p style={{marginTop:'1.2rem',fontSize:'1.15rem',opacity:.85}}>Brévane keeps <b>{pct(1-perTech/valueTech)}</b> of the value it gets back, and is paid back in <b>{en(payback,1)} months</b>.</p>
      </>},

    {title:'What it costs to run',seconds:25,
      say:`CORENTIN: "What does Sentinel cost to run for Brévane? About ${eur(costYear)} a year, so ${eur(costYear/12)} a month. Hosting and the database: ${eur(COSTS[0][2])} a year. The AI is the cheap part: three cents per job report. The biggest line is people: eight hours of support a month. Brévane pays ${eur(v('pilotage_price_month'))} a month, so our gross margin is about ${pct(v('pilotage_gross_margin'))}. And the set-up, ${eur(v('pilotage_setup'))}, stays under the ten-thousand-euro limit of the court administrator."`,
      body:<>
        <div className={s.head}><h1 className={s.title}>Running cost for Brévane</h1><Mark/></div>
        <div className={s.split}>
          <table className={s.costs}><tbody>
            {COSTS.map(([l,sub,x])=><tr key={l}><td>{l}<small>{sub}</small></td><td>€{en(x)}/yr</td></tr>)}
            <tr className={s.sum}><td>Total</td><td>€{en(costYear)}/yr</td></tr>
          </tbody></table>
          <div className={s.keys} style={{gridAutoFlow:'row'}}>
            <div className={s.key}><strong>{eur(costYear/12)}</strong><span>per month</span></div>
            <div className={s.key}><strong>€0.03</strong><span>AI per job report</span></div>
          </div>
        </div>
      </>},

    {title:'The ask',seconds:30,
      say:`MAXIM: "Brévane today: ${eur(d.revenue12.ht)} of revenue invoiced in twelve months, and a plan that needs one million euros more a year. With Sentinel: ${eur(v('pilotage_value_central'))} of extra profit in year one. We're raising ${eur(v('raise_amount'))}, at ${eur(v('pre_money'))} pre-money: that's 18 months of runway. The roadmap: in six months, Brévane live with its ${en(d.volumes.team)} technicians. In one year, ${v('plan_2027_clients')} clients. In two years, ${v('plan_2028_clients')} clients and ${eur(v('plan_2028_arr'))} of recurring revenue; we break even in 2029. And from Kaoly: introductions to the field-service companies in your portfolio."`,
      body:<>
        <div className={s.head}><h1 className={s.title}>We’re raising <span className={s.accent}>{eur(v('raise_amount'))}</span></h1><Mark/></div>
        <div className={s.keys} style={{marginTop:0,marginBottom:0}}>
          <div className={s.key}><strong>{eur(d.revenue12.ht)}</strong><span>Brévane revenue today</span><small>12 months, invoiced</small></div>
          <div className={s.key}><strong className={s.gain}>+{eur(v('pilotage_value_central'))}</strong><span>with Sentinel, year 1</span><small>extra profit</small></div>
          <div className={s.key}><strong>{eur(v('pre_money'))}</strong><span>pre-money</span><small>18 months of runway</small></div>
        </div>
        <div className={`${s.road} ${s.push}`}>
          {roadmap.map(r=><div key={r.when} className={s.step}><b>{r.when}</b><strong>{r.figure}</strong><span>{r.what} · {r.sub}</span></div>)}
        </div>
      </>},

    {title:'Close',seconds:10,
      say:`CORENTIN: "Marion, let's start Monday, in Lyon." MAXIM: "Brévane Sentinel. Every intervention, billed."`,
      body:<div className={s.center}><Mark big/></div>},
  ]
  return <Deck slides={slides}/>
}
