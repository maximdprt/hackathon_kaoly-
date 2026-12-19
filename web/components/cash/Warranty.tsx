import {n,date,siteName} from '@/lib/format'
import {WARRANTY_STATUS,label} from '@/lib/labels'
import Proof from '@/components/Proof'
import {Row,money,cents,sourceHref,Source,Amount,State,Countdown,Empty} from './ui'
const status=(s:string)=>s==='acceptée'?'gain':s==='en attente'?'pending':s.startsWith('refusée')?'loss':''
const grid='lg:grid-cols-[96px_minmax(0,1fr)_minmax(0,2fr)_88px_120px_120px_120px_62px]'
/** Onglet Garanties : pièces encore réclamables (compte à rebours 60 j) puis réclamations déposées. */
export default function Warranty({open,claims,d}:{open:Row[],claims:Row[],d:Row}){
const eligible=Number(d.eligible),claimed=Number(d.claimed)
return <div className="grid gap-5">
<section aria-label="Bilan des garanties" className="grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-4">
{[['Remplacements sous garantie',n(eligible),'sur tout l’historique',''],['Réclamés',n(claimed),(eligible?Math.round(100*claimed/eligible):0)+' % des cas',''],['Ratés (délai dépassé)',n(d.missed),money(d.missed_eur)+' HT perdus','text-loss'],['Encore réclamables',n(d.still_open),money(d.warranty_eur)+' HT','text-[#b54708]']].map(([t,v,s,c])=>
<div key={t} className="grid gap-1 bg-white p-4"><span className="text-[13px] text-muted">{t}</span><span className={'text-2xl leading-tight font-semibold tabular-nums '+c}>{v}</span><span className="text-[13px] text-muted">{s}</span></div>)}
</section>
<section className="grid gap-3" aria-label="Garanties à réclamer">
<div className="flex flex-wrap items-end justify-between gap-3"><div><h2>{n(open.length)} pièces à réclamer avant 60 jours</h2><p className="text-sm text-muted">Pièce de la marque de la machine, remplacée pendant la garantie fabricant. Valeur : prix d’achat + 65 € de main d’œuvre.</p></div><Proof keys={['eligible','warranty']}/></div>
{open.length?<ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{open.map(r=>
<li key={r.intervention_id+r.part_ref} className="grid gap-2.5 rounded-[10px] border border-line bg-white p-4 transition-colors duration-150 hover:border-[#9bbbd6]">
<div className="flex items-center justify-between gap-2 text-[13px]"><span className="font-medium text-accent">{r.brand} · à réclamer avant le {date(r.claim_deadline)}</span><State status={r.status}/></div>
<h3 className="text-[15px] leading-snug">{r.part_label}</h3>
<p className="text-[13px] text-muted">{r.client_id?<a className="text-[#14181f]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.client_name||'Client sans nom'}</a>:'Client non relié'} · {siteName(r.site)} · visite du {date(r.visit_date)}</p>
<Countdown days={Number(r.days_left)}/>
<div className="flex items-center justify-between gap-2 border-t border-[#eef0f3] pt-2"><Amount value={r.claim_value_eur} tax="HT" size="lg"/><Source href={sourceHref('garanties',r.intervention_id)}/></div>
</li>)}</ul>:<Empty>Aucune pièce sous garantie à réclamer dans les 60 jours.</Empty>}
</section>
<section className="grid gap-3" aria-label="Réclamations déposées">
<div className="flex flex-wrap items-end justify-between gap-3"><div><h2>{n(claims.length)} réclamations déposées</h2><p className="text-sm text-muted">Les plus récentes d’abord. Le délai de dépôt se compte depuis la visite.</p></div><Proof keys={['claims']}/></div>
{claims.length?<div className="overflow-hidden rounded-[10px] border border-line bg-white" role="table">
<div role="row" className={'hidden gap-3 border-b border-line bg-[#eef5fb] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+grid}>
{['Déposée le','Fabricant','Pièce','Délai','Statut','Réclamé HT','Avoir HT',''].map((h,i)=><span role="columnheader" key={i} className={i>4&&i<7?'text-right':''}>{h}</span>)}</div>
{claims.map(r=>{const days=r.days_to_claim==null?null:Number(r.days_to_claim)
return <div role="row" key={r.claim_id} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-[#eef0f3] px-4 py-3 text-sm last:border-b-0 hover:bg-[#fafbfc] lg:items-center '+grid}>
<span role="cell" className="hidden tabular-nums lg:block">{date(r.claimed_on)}</span>
<span role="cell" className="hidden lg:block">{r.manufacturer}<span className="block text-[13px] text-muted">{siteName(r.site)}</span></span>
<span role="cell" className="min-w-0"><span className="block font-medium lg:font-normal">{r.part_label||r.part_ref}</span><span className="block text-[13px] text-muted lg:hidden">{r.manufacturer} · déposée le {date(r.claimed_on)}</span></span>
<span role="cell" className="text-right lg:hidden"><Amount value={r.claimed_amount_ht} tax="HT"/></span>
<span role="cell" className={'tabular-nums text-[13px] '+(days!=null&&days>60?'font-semibold text-loss':'text-muted')}>{days==null?'Non renseigné':n(days)+' j'}<span className="lg:hidden"> après la visite</span></span>
<span role="cell" className="flex items-center justify-end gap-3 lg:block"><span className={'badge '+status(r.status)}>{label(WARRANTY_STATUS,r.status)}</span><span className="lg:hidden"><Source href={'/source/warranty_claims/'+encodeURIComponent(r.claim_id)}/></span></span>
<span role="cell" className="hidden text-right tabular-nums lg:block">{cents(r.claimed_amount_ht)}</span>
<span role="cell" className={'hidden text-right tabular-nums lg:block '+(Number(r.credit_note_ht)>0?'font-medium text-gain':'text-muted')}>{cents(r.credit_note_ht)}</span>
<span role="cell" className="hidden text-right lg:block"><Source href={'/source/warranty_claims/'+encodeURIComponent(r.claim_id)}/></span>
</div>})}
</div>:<Empty>Aucune réclamation déposée sur ce périmètre.</Empty>}
</section></div>}
