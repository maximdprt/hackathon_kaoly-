import {n,date,siteName,Params} from '@/lib/format'
import {VISIT_TYPE,OUTCOME,label} from '@/lib/labels'
import Pager from '@/components/Pager'
import Proof from '@/components/Proof'
import {Row,money,sourceHref,Source,Amount,State,Empty} from './ui'
const grid='lg:grid-cols-[92px_minmax(0,2fr)_minmax(0,1.5fr)_minmax(0,1fr)_76px_92px_118px_62px]'
/** Onglet Non facturé : v_unbilled_priced, du plus gros montant au plus petit. */
export default function Unbilled({rows,p}:{rows:Row[],p:Params}){
const total=Number(rows[0]?.total??0)
return <section className="grid gap-3" aria-label="Interventions non facturées">
<div className="flex flex-wrap items-end justify-between gap-3"><div><h2>{n(total)} interventions terminées sans facture</h2><p className="text-sm text-muted">{money(rows[0]?.sum)} HT estimés au tarif 2026 · triées par montant · une visite sans facture après 6 semaines n’est en pratique jamais facturée.</p></div><Proof keys={['unbilled']}/></div>
{rows.length?<div className="overflow-hidden rounded-[10px] border border-line bg-white" role="table">
<div role="row" className={'hidden gap-3 border-b border-line bg-[#F1F5F9] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+grid}>
{['Visite','Client','Intervention','Technicien','Délai','État','Estimé HT',''].map((h,i)=><span role="columnheader" key={i} className={i===6?'text-right':''}>{h}</span>)}</div>
{rows.map(r=>{const late=Number(r.days)>42
return <div role="row" key={r.ref} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-[#eef0f3] px-4 py-3 text-sm last:border-b-0 hover:bg-[#fafbfc] lg:items-center '+grid}>
<span role="cell" className="hidden tabular-nums lg:block">{date(r.day)}</span>
<span role="cell" className="min-w-0"><span className="block truncate font-medium">{r.client_id?<a className="text-[#0F172A]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.name||'Client sans nom'}</a>:'Client non relié'}</span><span className="block text-[13px] text-muted">{siteName(r.site)}<span className="lg:hidden"> · {date(r.day)} · {label(VISIT_TYPE,r.category)}</span></span></span>
<span role="cell" className="order-none text-right lg:hidden"><Amount value={r.amount} tax="HT"/></span>
<span role="cell" className="hidden lg:block">{label(VISIT_TYPE,r.category)}<span className="block text-[13px] text-muted">{r.outcome?label(OUTCOME,r.outcome):'Résultat non renseigné'}</span></span>
<span role="cell" className="hidden truncate text-muted lg:block">{r.tech||'Non renseigné'}</span>
<span role="cell" className={'tabular-nums text-[13px] font-medium '+(late?'text-loss':'text-[#b54708]')}>{n(r.days)} j<span className="font-normal text-muted lg:hidden"> depuis la visite</span></span>
<span role="cell" className="flex items-center justify-end gap-3 lg:block"><State status={r.status}/><span className="lg:hidden"><Source href={sourceHref('facturation',r.ref)}/></span></span>
<span role="cell" className="hidden text-right lg:block"><Amount value={r.amount}/></span>
<span role="cell" className="hidden text-right lg:block"><Source href={sourceHref('facturation',r.ref)}/></span>
</div>})}
</div>:<Empty>Aucune intervention non facturée sur ce périmètre.</Empty>}
<Pager p={p} total={total}/>
</section>}
