import {n,large} from '@/lib/format'
import Proof from '@/components/Proof'
import {Query} from '@/lib/queries'
import {ReceiptText,Hourglass,ShieldCheck} from 'lucide-react'
import {money,href,Row} from './ui'
/** Bandeau des trois chiffres de l'écran Cash (indicateurs calculés, mis en cache 1 h). */
export default function Strip({d,site}:{d:Row,site:string|null}){
const share=Number(d.eligible)?Math.round(100*Number(d.claimed)/Number(d.eligible)):0
const cells:{icon:typeof ReceiptText,title:string,value:string,tax:string,tone:string,lines:string[],keys:Query[],tab:string,cta:string}[]=[
{icon:ReceiptText,title:'Interventions non facturées',value:money(d.unbilled_estimated_eur),tax:'HT estimés',tone:'',
lines:[n(d.unbilled_count)+' visites terminées sans facture',money(d.annual_unbilled)+' HT sur les 12 derniers mois'],keys:['unbilled'],tab:'facturation',cta:'Voir les interventions'},
{icon:Hourglass,title:'Impayés en retard',value:large(d.overdue_ttc),tax:'TTC',tone:'text-loss',
lines:[n(d.overdue_count)+' factures échues au 1er décembre 2026','dont '+large(d.over_1y_ttc)+' TTC à plus d’un an'],keys:['overdue'],tab:'relances',cta:'Voir les impayés'},
{icon:ShieldCheck,title:'Garanties encore réclamables',value:money(d.warranty_eur),tax:'HT',tone:'',
lines:[n(d.still_open)+' pièces dans le délai de 60 jours',n(d.missed)+' ratées sur l’historique ('+money(d.missed_eur)+') · '+share+' % réclamées'],keys:['warranty'],tab:'garanties',cta:'Voir les garanties'},
]
return <section aria-label="Chiffres clés" className="grid overflow-hidden rounded-[10px] border border-line bg-white md:grid-cols-3">
{cells.map((c,i)=><div key={c.tab} className={'flex flex-col gap-3 p-5 '+(i?'border-t border-line md:border-t-0 md:border-l':'')}>
<div className="flex items-center gap-2 text-sm font-medium text-muted"><span className="grid size-7 place-items-center rounded-md bg-[#eef5fb]"><c.icon size={15} aria-hidden/></span>{c.title}</div>
<div className="flex items-baseline gap-2"><span className={'text-[32px] leading-none font-semibold tracking-[-0.03em] tabular-nums '+c.tone}>{c.value}</span><span className="text-sm font-medium text-muted">{c.tax}</span></div>
<ul className="grid gap-0.5 text-[13px] text-muted">{c.lines.map(l=><li key={l}>{l}</li>)}</ul>
<div className="mt-auto flex items-start justify-between gap-3 pt-1"><a className="text-sm font-medium" href={href(c.tab,site)}>{c.cta} →</a><Proof keys={c.keys}/></div>
</div>)}
</section>}
