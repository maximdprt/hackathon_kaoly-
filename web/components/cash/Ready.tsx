import Decision from '@/components/Decision'
import {n,siteName} from '@/lib/format'
import {devisQueries} from '@/lib/queries/devis'
import {ArrowRight} from 'lucide-react'
import {money,Empty,type Row} from './ui'
import {READY_SQL} from './data'
import Prepare from './Prepare'

type Stats={ready:Row[],unsent:{n:number,montant:number},delai:number|null,site:string|null}
function Figure({label,value,sub}:{label:string,value:string,sub:string}){
return <div className="card metric"><span className="label">{label}</span><span className="kpi tabular-nums">{value}</span><span className="sub">{sub}</span></div>}

/** Devis déjà préparés par l'agent devis : un clic et le devis part. */
export default function Ready({ready,unsent,delai,site}:Stats){
const total=ready.reduce((v,r)=>v+Number(r.amount_eur??0),0)
return <section id="liste" className="grid gap-4" aria-label="Devis prêts">
<div className="flex flex-wrap items-center justify-between gap-3 px-1">
<p className="text-sm text-[var(--ink-3)]">Chaque devis est préparé à l’avance avec son message : un clic et il part.</p>
<Prepare site={site}/></div>
<div className="grid gap-3 sm:grid-cols-3">
<Figure label="Devis prêts" value={n(ready.length)} sub={money(total)+' HT à valider'}/>
<Figure label="Jamais envoyés" value={n(unsent.n)} sub={money(unsent.montant)+' HT en attente · '+siteName(site??'')}/>
<Figure label="Délai demande → envoi" value={delai==null?'—':n(Math.round(delai))+' j'} sub="en moyenne, devis envoyés sur 12 mois"/>
</div>
<details className="source px-1"><summary>Source ↗</summary>{[READY_SQL,devisQueries.summary,devisQueries.delay].map((q,i)=><pre key={i} className="soft p-3 whitespace-pre-wrap break-all text-xs">{q}</pre>)}</details>
{ready.length?<div className="grid gap-3">{ready.map(a=><Decision key={a.id} a={a}/>)}</div>
:<Empty>Aucun devis préparé pour l’instant. Lancez « Préparer les devis ».</Empty>}
<a href="/devis" className="inline-flex items-center gap-1 justify-self-end px-1 text-[13px] text-muted">Tous les devis<ArrowRight size={14}/></a>
</section>}
