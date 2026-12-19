import {Props,scope,n,euro,large,siteName,date} from '@/lib/format'
import {QUOTE_STATUS,label} from '@/lib/labels'
import {summary,delay,quoteList,devisActions,devisQueries as Q} from '@/lib/queries/devis'
import PageHero,{Empty} from '@/components/PageHero'
import Decision from '@/components/Decision'
import Evidence from '@/components/Evidence'
import Pager,{pageNumber} from '@/components/Pager'
import {Src,pct} from '../atelier/ui'
import {Send,Hourglass,MailQuestion,Timer,FileText} from 'lucide-react'

export const metadata={title:'Devis · Sentinel'}
const SOURCE:Record<string,string>={commercial:'Commercial',entrant:'Demande entrante',prospection:'Prospection',intervention:'Suite à une intervention'}
const FILTERS=[[null,'Tous'],['a_envoyer','À envoyer'],['en_attente','En attente'],['sans_reponse','Sans réponse']] as const

export default async function Devis({searchParams}:Props){
const p=await searchParams,s=scope(p),status=FILTERS.some(f=>f[0]===p.statut)?p.statut:null,offset=(pageNumber(p)-1)*50
const [sum,d,rows,queue]=await Promise.all([summary(s),delay(s),quoteList(s,status,offset),devisActions(s)])
const link=(st:string|null)=>'/devis?'+new URLSearchParams({...(s?{site:s}:{}),...(st?{statut:st}:{})}).toString()
return <>
<PageHero art="commercial" eyebrow="Commercial" title="Devis" sub={<>Devis à envoyer, en attente et sans réponse · {siteName(s??'')} · données au 1er décembre 2026</>}/>

<section className="four" aria-label="Indicateurs devis">
<div className="card metric"><span className="label"><FileText/>Montant en jeu <Evidence kind="prouve" note="Somme des devis ouverts : à envoyer, en attente, et sans réponse envoyés depuis moins de 6 mois. Chiffre d’affaires potentiel, pas du résultat."/></span><span className="kpi">{large(Math.round(sum.total))}</span><span className="sub">{n(sum.count)} devis HT ouverts</span></div>
<div className="card metric"><span className="label"><Send/>À envoyer <Evidence kind="prouve"/></span><span className="kpi">{n(sum.a_envoyer.n)}</span><span className="sub">{large(Math.round(sum.a_envoyer.montant))} HT prêts, jamais partis · {n(Math.round(sum.a_envoyer.attente))} j d’attente en moyenne</span></div>
<div className="card metric"><span className="label"><Hourglass/>En attente · sans réponse <Evidence kind="prouve"/></span><span className="kpi">{n(sum.en_attente.n)}<small> · {n(sum.sans_reponse.n)}</small></span><span className="sub">{large(Math.round(sum.en_attente.montant))} en attente · {large(Math.round(sum.sans_reponse.montant))} à relancer</span></div>
<div className="card metric"><span className="label"><Timer/>Délai demande → envoi <Evidence kind="mesure" note="Moyenne sur les devis envoyés au cours des 12 derniers mois."/></span><span className="kpi">{d.delai==null?'—':n(d.delai,1)}<small> j</small></span><span className="sub">Acceptés : {pct(d.rapide)} si envoyés sous 2 j, {pct(d.lent)} après 7 j</span></div>
</section>

<section className="grid gap-3" aria-labelledby="h-agent-devis">
<div className="section-head"><h2 id="h-agent-devis">Propositions de l’agent Devis <span className="count">{n(queue.length)}</span></h2><a href={'/agents'+(s?'?site='+s:'')} className="text-sm">Tout le journal des agents</a></div>
{queue.length?queue.map(a=><Decision key={a.id} a={a} compact/>):<p className="card text-sm text-muted">Aucune relance ou envoi de devis en attente de validation. Lancez une analyse depuis la page Agents IA.</p>}
</section>

<section className="card grid gap-4" aria-labelledby="h-liste">
<div className="section-head"><h2 id="h-liste" className="flex items-center gap-2"><MailQuestion size={20}/>Devis ouverts</h2><Src sql={Q.summary+'\n\n'+Q.delay+'\n\n'+Q.list}/></div>
<div className="segments w-fit" role="group" aria-label="Filtrer par statut">{FILTERS.map(([k,l])=><a key={l} href={link(k)} aria-current={status===k?'page':undefined} className={status===k?'chosen':undefined}>{l}</a>)}</div>
{!rows.length?<Empty art="contrat" title="Aucun devis ouvert pour ce filtre."/>:<>
<div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm">
<thead><tr className="border-b border-line text-left text-[13px] text-muted"><th className="py-2 pr-3 font-medium">Devis</th><th className="py-2 pr-3 font-medium">Client</th><th className="py-2 pr-3 font-medium">Objet</th><th className="py-2 pr-3 font-medium">Statut</th><th className="py-2 pr-3 font-medium">Depuis</th><th className="py-2 text-right font-medium">Montant HT</th></tr></thead>
<tbody>{rows.map(q=><tr key={q.quote_id} className="border-b border-line last:border-0 align-top">
<td className="py-2.5 pr-3 whitespace-nowrap"><a href={'/source/quotes/'+encodeURIComponent(q.quote_id)}>{q.quote_id}</a><div className="text-xs text-muted">{siteName(q.site)}</div></td>
<td className="py-2.5 pr-3">{q.client_id?<a href={'/clients/'+q.client_id} className="font-medium">{q.client_name||q.client_id}</a>:'Prospect'}<div className="text-xs text-muted">{SOURCE[q.lead_source]??'Origine non renseignée'}</div></td>
<td className="py-2.5 pr-3">{q.work_type}</td>
<td className="py-2.5 pr-3"><span className={'badge'+(q.status==='a_envoyer'?' pending':'')}>{label(QUOTE_STATUS,q.status)}</span></td>
<td className="py-2.5 pr-3 tabular-nums whitespace-nowrap">{n(q.age)} j<div className="text-xs text-muted">{q.sent_on?'envoyé le '+date(q.sent_on):'demandé le '+date(q.requested_on)}</div></td>
<td className="py-2.5 text-right font-medium tabular-nums">{euro(Math.round(Number(q.amount_ht)))}</td>
</tr>)}</tbody></table></div>
<Pager total={rows[0]?.total??0} p={p}/></>}
</section>
</>}
