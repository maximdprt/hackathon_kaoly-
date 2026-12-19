import {n,date,siteName} from '@/lib/format'
import {WARRANTY_STATUS,label} from '@/lib/labels'
import Proof from '@/components/Proof'
import {Row,money,cents,sourceHref,Source,Amount,State,Countdown,Empty} from './ui'
const status=(s:string)=>s==='acceptée'?'gain':s==='en attente'?'pending':s.startsWith('refusée')?'loss':''
const grid='lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_minmax(150px,1fr)_96px_120px_62px]'
const cgrid='lg:grid-cols-[96px_minmax(0,1fr)_minmax(0,2fr)_88px_120px_120px_120px_62px]'
/** Onglet Garanties : pièces encore réclamables, liste filtrée (6 colonnes). */
export default function Warranty({open}:{open:Row[]}){
return open.length?<div className="overflow-hidden rounded-[10px] border border-line bg-surface" role="table" aria-label="Garanties à réclamer">
<div role="row" className={'hidden gap-3 border-b border-line bg-[var(--sunken)] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+grid}>
{['Pièce','Client','Délai restant','État','Valeur HT',''].map((h,i)=><span role="columnheader" key={i} className={i===4?'text-right':''}>{h}</span>)}</div>
{open.map(r=><div role="row" key={r.intervention_id+r.part_ref} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 border-b border-[var(--line-soft)] px-4 py-3 text-sm last:border-b-0 hover:bg-subtle lg:items-center '+grid}>
<span role="cell" className="min-w-0"><span className="block truncate font-medium">{r.part_label}</span><span className="block text-[13px] text-muted">{r.brand} · avant le {date(r.claim_deadline)}</span></span>
<span role="cell" className="text-right lg:hidden"><Amount value={r.claim_value_eur} tax="HT"/></span>
<span role="cell" className="col-span-2 min-w-0 lg:col-span-1"><span className="block truncate">{r.client_id?<a className="text-[var(--ink)]!" href={'/clients/'+encodeURIComponent(r.client_id)}>{r.client_name||'Client sans nom'}</a>:'Client non relié'}</span><span className="block text-[13px] text-muted">{siteName(r.site)} · visite du {date(r.visit_date)}</span></span>
<span role="cell" className="col-span-2 lg:col-span-1"><Countdown days={Number(r.days_left)}/></span>
<span role="cell" className="flex items-center justify-end gap-3 lg:block"><State status={r.status}/><span className="lg:hidden"><Source href={sourceHref('garanties',r.intervention_id)}/></span></span>
<span role="cell" className="hidden text-right lg:block"><Amount value={r.claim_value_eur}/></span>
<span role="cell" className="hidden text-right lg:block"><Source href={sourceHref('garanties',r.intervention_id)}/></span>
</div>)}
</div>:<Empty>Aucune pièce sous garantie ne correspond à ces filtres.</Empty>}

/** Bilan des garanties et réclamations déposées, repliés sous la liste. */
export function Claims({claims,d}:{claims:Row[],d:Row}){
const eligible=Number(d.eligible),claimed=Number(d.claimed)
return <div className="grid gap-5">
<section aria-label="Bilan des garanties" className="grid gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-4">
{[['Remplacements sous garantie',n(eligible),'sur tout l’historique',''],['Réclamés',n(claimed),(eligible?Math.round(100*claimed/eligible):0)+' % des cas',''],['Ratés (délai dépassé)',n(d.missed),money(d.missed_eur)+' HT perdus','text-loss'],['Encore réclamables',n(d.still_open),money(d.warranty_eur)+' HT','text-[var(--pending)]']].map(([t,v,s,c])=>
<div key={t} className="grid gap-1 bg-surface p-4"><span className="text-[13px] text-muted">{t}</span><span className={'text-2xl leading-tight font-semibold tabular-nums '+c}>{v}</span><span className="text-[13px] text-muted">{s}</span></div>)}
</section>
<section className="grid gap-3" aria-label="Réclamations déposées">
<div className="flex flex-wrap items-end justify-between gap-3"><h3 className="text-[15px]">{n(claims.length)} réclamations déposées</h3><Proof keys={['claims','eligible','warranty']}/></div>
<p className="text-[13px] text-muted">Pièce de la marque de la machine, remplacée pendant la garantie fabricant. Valeur : prix d’achat + 65 € de main d’œuvre. Délai compté depuis la visite.</p>
{claims.length?<div className="max-h-[480px] overflow-auto rounded-[10px] border border-line bg-surface" role="table">
<div role="row" className={'hidden gap-3 border-b border-line bg-[var(--sunken)] px-4 py-2.5 text-[13px] font-medium text-muted lg:grid '+cgrid}>
{['Déposée le','Fabricant','Pièce','Délai','Statut','Réclamé HT','Avoir HT',''].map((h,i)=><span role="columnheader" key={i} className={i>4&&i<7?'text-right':''}>{h}</span>)}</div>
{claims.map(r=>{const days=r.days_to_claim==null?null:Number(r.days_to_claim)
return <div role="row" key={r.claim_id} className={'grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-[var(--line-soft)] px-4 py-3 text-sm last:border-b-0 lg:items-center '+cgrid}>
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
