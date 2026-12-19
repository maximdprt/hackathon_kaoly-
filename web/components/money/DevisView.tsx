import {type Params,scope,n,euro,large,siteName,date} from '@/lib/format'
import {QUOTE_STATUS,label} from '@/lib/labels'
import {summary,delay,devisActions,devisQueries as Q} from '@/lib/queries/devis'
import PageHero,{Empty} from '@/components/PageHero'
import Decision from '@/components/Decision'
import Evidence from '@/components/Evidence'
import {Filters,More,Detail,pick,shown,matches,type Group} from '@/components/cash/Filters'
import {Src,pct} from '@/app/atelier/ui'
import {allQuotes} from '@/app/devis/data'
import {Send,Hourglass,Timer,FileText} from 'lucide-react'

const SOURCE:Record<string,string>={commercial:'Commercial',entrant:'Demande entrante',prospection:'Prospection',intervention:'Suite à une intervention'}
const G:Group[]=[
{key:'statut',label:'Statut',options:[[null,'Tous'],['a_envoyer','À envoyer'],['en_attente','En attente'],['sans_reponse','Sans réponse']]},
{key:'periode',label:'Depuis',options:[[null,'Tous'],['7','≤ 7 j'],['30','8–30 j'],['plus','> 30 j']]},
{key:'montant',label:'Montant',options:[[null,'Tous'],['1000','≥ 1 000 €'],['5000','≥ 5 000 €']]},
{key:'tri',label:'Tri',options:[[null,'Priorité'],['montant','Montant'],['age','Ancienneté']]},
]

// Écran Devis, seul (/devis) ou dans l'onglet Devis de la page Argent
export default async function DevisView({p,base='/devis',embedded=false}:{p:Params,base?:string,embedded?:boolean}){
const s=scope(p),[st,per,mt,tri]=G.map(g=>pick(p,g))
const [sum,d,quotes,queue]=await Promise.all([summary(s),delay(s),allQuotes(s),devisActions(s)])
let rows=quotes.filter(q=>{const a=Number(q.age)
return (!st||q.status===st)&&(!per||(per==='7'?a<=7:per==='30'?a>7&&a<=30:a>30))&&(!mt||Number(q.amount_ht)>=Number(mt))&&matches(p.q,q.client_name,q.quote_id,q.work_type)})
if(tri)rows=[...rows].sort((x,y)=>tri==='montant'?Number(y.amount_ht)-Number(x.amount_ht):Number(y.age)-Number(x.age))
const page=rows.slice(0,shown(p))
return <>
{!embedded&&<PageHero art="commercial" eyebrow="Commercial" title="Devis" sub={<>Devis à envoyer, en attente et sans réponse · {siteName(s??'')} · au 1er décembre 2026</>}/>}

<section className="four" aria-label="Indicateurs devis">
<div className="card metric"><span className="label"><FileText/>Montant en jeu <Evidence kind="prouve" note="Somme des devis ouverts : à envoyer, en attente, et sans réponse envoyés depuis moins de 6 mois. Chiffre d’affaires potentiel, pas du résultat."/></span><span className="kpi">{large(Math.round(sum.total))}</span><span className="sub">{n(sum.count)} devis HT ouverts</span></div>
<div className="card metric"><span className="label"><Send/>À envoyer <Evidence kind="prouve"/></span><span className="kpi">{n(sum.a_envoyer.n)}</span><span className="sub" title={n(Math.round(sum.a_envoyer.attente))+' j d’attente en moyenne'}>{large(Math.round(sum.a_envoyer.montant))} HT jamais partis</span></div>
<div className="card metric"><span className="label"><Hourglass/>En attente · sans réponse <Evidence kind="prouve"/></span><span className="kpi">{n(sum.en_attente.n)}<small> · {n(sum.sans_reponse.n)}</small></span><span className="sub">{large(Math.round(sum.en_attente.montant))} en attente · {large(Math.round(sum.sans_reponse.montant))} à relancer</span></div>
<div className="card metric"><span className="label"><Timer/>Délai d’envoi <Evidence kind="mesure" note={<>Moyenne demande → envoi sur les devis envoyés au cours des 12 derniers mois. Acceptés : {pct(d.rapide)} si envoyés sous 2 j, {pct(d.lent)} après 7 j.</>}/></span><span className="kpi">{d.delai==null?'—':n(d.delai,1)}<small> j</small></span><span className="sub">{pct(d.rapide)} acceptés si envoi sous 2 j</span></div>
</section>

<section id="liste" className="grid gap-3" aria-label="Devis ouverts">
<Filters base={base} p={p} groups={G} search="Client, n° de devis, objet"/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted"><b className="text-[var(--ink)] tabular-nums">{n(rows.length)}</b> devis · <b className="text-[var(--ink)] tabular-nums">{euro(Math.round(rows.reduce((v,q)=>v+Number(q.amount_ht),0)))}</b> HT</p><Src sql={Q.summary+'\n\n'+Q.delay+'\n\n'+Q.list}/></div>
{!page.length?<Empty art="contrat" title="Aucun devis ouvert pour ces filtres."/>:
<div className="card !p-0 overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
<thead><tr className="border-b border-line bg-[var(--sunken)] text-left text-[13px] text-muted"><th className="py-2.5 pr-3 pl-4 font-medium">Devis</th><th className="py-2.5 pr-3 font-medium">Client</th><th className="py-2.5 pr-3 font-medium">Objet</th><th className="py-2.5 pr-3 font-medium">Statut</th><th className="py-2.5 pr-3 font-medium">Depuis</th><th className="py-2.5 pr-4 text-right font-medium">Montant HT</th></tr></thead>
<tbody>{page.map(q=><tr key={q.quote_id} className="border-b border-line last:border-0 align-top hover:bg-subtle">
<td className="py-2.5 pr-3 pl-4 whitespace-nowrap"><a href={'/source/quotes/'+encodeURIComponent(q.quote_id)}>{q.quote_id}</a><div className="text-xs text-muted">{siteName(q.site)}</div></td>
<td className="py-2.5 pr-3">{q.client_id?<a href={'/clients/'+q.client_id} className="font-medium">{q.client_name||q.client_id}</a>:'Prospect'}<div className="text-xs text-muted">{SOURCE[q.lead_source]??'Origine non renseignée'}</div></td>
<td className="py-2.5 pr-3">{q.work_type}</td>
<td className="py-2.5 pr-3"><span className={'badge'+(q.status==='a_envoyer'?' pending':'')}>{label(QUOTE_STATUS,q.status)}</span></td>
<td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{n(q.age)} j<div className="text-xs text-muted">{q.sent_on?'envoyé le '+date(q.sent_on):'demandé le '+date(q.requested_on)}</div></td>
<td className="py-2.5 pr-4 text-right font-medium tabular-nums">{euro(Math.round(Number(q.amount_ht)))}</td>
</tr>)}</tbody></table></div>}
<More base={base} p={p} total={rows.length} count={page.length}/>
<Detail summary={<>Voir les propositions de l’agent Devis <span className="count rounded-full bg-[var(--pending-soft)] px-2 text-[13px] text-[var(--pending)] tabular-nums">{n(queue.length)}</span></>}>
{queue.length?queue.map(a=><Decision key={a.id} a={a} compact/>):<p className="text-sm text-muted">Aucune relance ou envoi de devis en attente de validation. Lancez une analyse depuis la page Agents IA.</p>}
<a href={'/agents'+(s?'?site='+s:'')} className="text-sm">Tout le journal des agents</a>
</Detail>
</section>
</>}
