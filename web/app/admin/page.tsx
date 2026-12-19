import {LockKeyhole,ShieldCheck,ReceiptText,FileText,BadgeCheck,RefreshCw,Wallet,Clock,PiggyBank,Timer,ArrowUpRight,Sparkles} from 'lucide-react'
import {type Props,scope,siteName,n,large} from '@/lib/format'
import {admin,ADMIN_SQL} from '@/lib/queries/admin'
import {impact,IMPACT_SQL} from '@/lib/queries/impact'
import {indicators,potential} from '@/lib/queries/dashboard'
import {delay,summary,devisQueries} from '@/lib/queries/devis'
import {AGENT} from '@/lib/labels'
import Trend from '@/components/admin/Trend'
import Evidence,{type Kind} from '@/components/Evidence'
import Proof from '@/components/Proof'
import {ChartSource} from '@/components/charts/ChartFrame'
import type {Query} from '@/lib/queries'
export const metadata={title:'Admin · Brévane Sentinel'}
// Espace Admin sécurisé (patron, data analysts) : les pertes d'argent identifiées chez Brévane, leur évolution
// mois par mois sur l'historique (déc. 2024 → nov. 2026), la cible, et ce que Sentinel récupère déjà.
const month=(m:string)=>new Date(m+'T00:00:00').toLocaleDateString('fr-FR',{month:'short',year:'2-digit'})
const quarter=(q:string)=>{const d=new Date(q+'T00:00:00');return 'T'+(Math.floor(d.getMonth()/3)+1)+' '+String(d.getFullYear()).slice(2)}
const pct=(v:number)=>n(v,1)+' %'
const pts=(v:number)=>(v>0?'+':v<0?'−':'')+n(Math.abs(v),1)+' pt'
const ratio=(a:number,b:number)=>b?a/b*100:0
const sum=<T,>(a:T[],f:(x:T)=>number)=>a.reduce((v,x)=>v+f(x),0)
const name=(a:string)=>(AGENT as Record<string,string>)[a]?.replace(/^Agent /,'')??a

export default async function AdminPage({searchParams}:Props){
const s=scope(await searchParams),k=(s??'groupe') as 'groupe'|'idf'|'lyon'
const [a,imp,ind,dl,sm]=await Promise.all([admin(s),impact(s),indicators(),delay(s),summary(s)])
const d=ind[k]
// 1. Non facturé : 12 derniers mois complets de la série contre les 12 premiers
const U=a.unbilled,u12=U.filter(x=>x.m>='2025-12-01'),u0=U.slice(0,12)
const uNow=ratio(sum(u12,x=>x.unbilled),sum(u12,x=>x.billable)),uThen=ratio(sum(u0,x=>x.unbilled),sum(u0,x=>x.billable))
const uSite=(x:'idf'|'lyon')=>pct(ratio(a.unbilledBySite.u[x],a.unbilledBySite.b[x]))
// 2. Devis (série par mois de demande ; novembre 2026 incomplet : réponses pas encore arrivées)
const Q=a.quotes.filter(x=>x.m<'2026-11-01'),q12=Q.slice(-12),q0=Q.slice(0,12)
const avgDelay=(l:typeof Q)=>sum(l,x=>(x.delay??0)*x.n)/Math.max(1,sum(l,x=>x.delay==null?0:x.n))
const acc=(l:typeof Q)=>sum(l,x=>(x.accept??0)*x.answered)/Math.max(1,sum(l,x=>x.answered))
// 3. Garanties : taux glissant sur 3 mois (une dizaine de pièces par mois)
const G=a.warranty,g12=G.filter(x=>x.m>='2025-12-01'),g0=G.slice(0,12)
const gNow=ratio(sum(g12,x=>x.claimed),sum(g12,x=>x.eligible)),gThen=ratio(sum(g0,x=>x.claimed),sum(g0,x=>x.eligible))
const gRoll=G.map((x,i)=>{const w=G.slice(Math.max(0,i-2),i+1);return {label:month(x.m),v:ratio(sum(w,y=>y.claimed),sum(w,y=>y.eligible)),tip:n(x.claimed)+' / '+n(x.eligible)+' pièces'}})
// 4. Renouvellements par trimestre (T4 2026 = octobre-novembre)
const R=a.renewal.map(x=>({...x,rate:ratio(x.renewed,x.renewed+x.lost)}))
const full=R.slice(0,-1).filter(x=>x.renewed+x.lost>=10),best=full.reduce((b,x)=>x.rate>b.rate?x:b,full[0]??{rate:0,q:''})
const rNow=ratio(sum(R.slice(-4),x=>x.renewed),sum(R.slice(-4),x=>x.renewed+x.lost)),rThen=ratio(sum(R.slice(0,4),x=>x.renewed),sum(R.slice(0,4),x=>x.renewed+x.lost))
// 5. Impayés
const P=a.receivables,pNow=P.at(-1),pYear=P.at(-13)
// 6. Sentinel
const ag=a.agents,prep=sum(ag,x=>x.prepared),sec=sum(ag,x=>x.secured),agMax=Math.max(1,...ag.map(x=>x.prepared))
const recover=potential(d)
const link=(p:string)=>p+(s?(p.includes('?')?'&':'?')+'site='+s:'')
const scopeTxt=siteName(s??'')

const hero:{Icon:typeof Clock,label:string,value:string,unit?:string,kind:Kind,note:string,sub:React.ReactNode,src:React.ReactNode,tone?:string}[]=[
{Icon:PiggyBank,label:'Argent récupérable par an',value:large(Math.round(recover)),unit:'HT',kind:'mesure',note:'Somme de trois familles annuelles : non facturé des 12 derniers mois, contrats exprès perdus sur 12 mois, contrôles F-gas hors contrat en retard.',
 sub:<>Non facturé {large(Math.round(+d.annual_unbilled))} · contrats perdus {large(Math.round(+d.expired_12m_eur))} · F-gas {large(Math.round(+d.annual_eur))}</>,src:<Proof keys={['unbilled','renewal','gas'] as Query[]}/>},
{Icon:ShieldCheck,label:'Argent sécurisé par Sentinel',value:large(Math.round(imp.secured)),kind:'prouve',tone:imp.secured?'text-[var(--gain)]':'',note:'Somme des actions d’agent validées par un salarié (decided_by renseigné).',
 sub:<>{large(Math.round(imp.identified))} préparés, en attente de validation · {n(imp.pending)} actions</>,src:<ChartSource sql={IMPACT_SQL.actions}/>},
{Icon:Clock,label:'Heures rendues aux équipes',value:n(imp.hours,imp.hours<10?1:0),unit:'h',kind:'simule',note:'Actions préparées × minutes évitées par type d’action (hypothèse de business.ts, à mesurer en pilote).',
 sub:<>≈ {n(imp.days,1)} jours de travail · {n(imp.prepared)} actions préparées</>,src:<ChartSource sql={IMPACT_SQL.actions}/>},
{Icon:Timer,label:'Du bon à la facture',value:n(Math.min(imp.lyon.days,imp.paris.days),0)+' à '+n(Math.max(imp.lyon.days,imp.paris.days),0),unit:'jours',kind:'mesure',note:'Lyon : saisie du bon papier (typed_on − visite). Paris : visite → facture rattachée. Avec Sentinel, le bon part au bureau à la fin de la visite.',
 sub:<>Lyon {n(imp.lyon.days,1)} j de saisie · Paris {n(imp.paris.days,1)} j · cible : le jour même</>,src:<ChartSource sql={IMPACT_SQL.lyon+'\n\n'+IMPACT_SQL.paris}/>},
]

return <div className="grid gap-6">
<section className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-line bg-surface px-5 py-4">
<div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--brand)] text-[var(--on-action)]"><LockKeyhole size={19} aria-hidden/></span>
<div className="min-w-0"><p className="text-[13px] font-medium text-muted">Espace Admin sécurisé · connexion SSO prévue</p>
<h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em]">Où Brévane perd de l’argent, et ce que Sentinel récupère</h1>
<p className="text-sm text-muted">Direction et data · {scopeTxt} · historique déc. 2024 → nov. 2026, au 1er décembre 2026</p></div></div>
<a href={link('/impact')} className="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm font-medium no-underline hover:bg-[var(--accent-soft)]">Détail de l’impact<ArrowUpRight size={15} aria-hidden/></a>
</section>

<section aria-label="Indicateurs clés" className="grid overflow-hidden rounded-[10px] border border-line bg-surface md:grid-cols-2 xl:grid-cols-4">
{hero.map((c,i)=><div key={c.label} className={'flex min-w-0 flex-col gap-3 border-line px-6 py-6 '+(i?'border-t md:border-t-0 ':'')+(i%2?'md:border-l ':'')+(i>1?'md:border-t xl:border-t-0 ':'')+(i?'xl:border-l':'')}>
<div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-muted"><span className="grid size-7 shrink-0 place-items-center rounded-md bg-[var(--sunken)]"><c.Icon size={15} aria-hidden/></span>{c.label}</span><Evidence kind={c.kind} note={c.note}/></div>
<div className="flex items-baseline gap-1.5"><span className={'text-[40px] leading-none font-semibold tracking-[-0.03em] tabular-nums '+(c.tone??'')}>{c.value}</span>{c.unit&&<span className="text-sm font-medium text-muted">{c.unit}</span>}</div>
<p className="text-[12.5px] leading-snug text-muted">{c.sub}</p>
<div className="mt-auto">{c.src}</div>
</div>)}
</section>

<section aria-labelledby="suivi" className="grid gap-3">
<div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="suivi" className="text-[19px] font-semibold">Les fuites suivies mois par mois</h2><p className="text-sm text-muted">Survolez une courbe pour la valeur du mois · tirets cobalt = cible</p></div>
<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
<Trend Icon={ReceiptText} title="Interventions jamais facturées" kind="mesure" note="Visites facturables selon les conditions 2026 sans facture 6 semaines après (visites jusqu’au 20/10/2026). Montant estimé avec la grille tarifaire."
 value={pct(uNow)} unit="des visites facturables" delta={{text:pts(uNow-uThen)+' en un an',good:uNow<=uThen}} target={{v:0,label:'0 %'}}
 sub={<>{large(Math.round(+d.annual_unbilled))} HT non facturés sur 12 mois · {s?'':<>Paris {uSite('idf')} · Lyon {uSite('lyon')} · </>}cible : facture préparée le jour du bon</>}
 points={U.map(x=>({label:month(x.m),v:ratio(x.unbilled,x.billable),tip:n(x.unbilled)+' / '+n(x.billable)+' · '+large(Math.round(x.eur))}))} fmt={pct} caption="% par mois de visite" sql={ADMIN_SQL.unbilled}/>
<Trend Icon={FileText} title="Délai d’envoi des devis" kind="mesure" note="Jours entre la demande du client et l’envoi du devis, par mois de demande (devis envoyés)."
 value={dl.delai==null?'—':n(dl.delai,1)} unit="jours (12 mois)" delta={{text:pts(avgDelay(q12)-avgDelay(q0)).replace(' pt',' j')+' en un an',good:avgDelay(q12)<=avgDelay(q0)}} target={{v:2,label:'2 j'}}
 sub={<>{large(Math.round(sm.a_envoyer.montant))} HT de devis jamais envoyés ({n(sm.a_envoyer.n)}) · cible : brouillon prêt pendant la visite</>}
 points={Q.map(x=>({label:month(x.m),v:x.delay,tip:n(x.n)+' devis'}))} fmt={v=>n(v,1)+' j'} caption="jours, par mois de demande" sql={ADMIN_SQL.quotes+'\n\n'+devisQueries.delay}/>
<Trend Icon={BadgeCheck} title="Taux d’acceptation des devis" kind="mesure" note="Devis acceptés / devis ayant une issue (acceptés, refusés, sans réponse). La cible est le taux mesuré sur les devis envoyés en 2 jours ou moins."
 value={pct(acc(q12))} unit="sur 12 mois" delta={{text:pts(acc(q12)-acc(q0))+' en un an',good:acc(q12)>=acc(q0)}} target={dl.rapide==null?undefined:{v:dl.rapide*100,label:pct(dl.rapide*100)}}
 sub={<>Envoyés en ≤ 2 j : {dl.rapide==null?'—':pct(dl.rapide*100)} acceptés ({n(dl.n_rapide)}) · en plus de 7 j : {dl.lent==null?'—':pct(dl.lent*100)} ({n(dl.n_lent)})</>}
 points={Q.map(x=>({label:month(x.m),v:x.accept,tip:n(x.answered)+' devis avec issue'}))} fmt={pct} caption="% par mois de demande" sql={ADMIN_SQL.quotes+'\n\n'+devisQueries.delay}/>
<Trend Icon={ShieldCheck} title="Pièces sous garantie réclamées" kind="mesure" note="Remplacements éligibles à la garantie fabricant (marque, durée, hors consommables) et réclamés. Taux glissant sur 3 mois. Borne basse : 46 % des bons de Lyon sans ID machine. Octobre-novembre 2026 : délai de 60 j encore ouvert."
 value={pct(gNow)} unit="sur 12 mois" delta={{text:pts(gNow-gThen)+' en un an',good:gNow>=gThen}} target={{v:100,label:'100 %'}}
 sub={<>{large(Math.round(sum(g12,x=>x.eur)))} HT non réclamés sur 12 mois · {s?'':<>Paris {pct(ratio(a.warrantyBySite.c.idf,a.warrantyBySite.e.idf))} · Lyon {pct(ratio(a.warrantyBySite.c.lyon,a.warrantyBySite.e.lyon))} · </>}{n(+d.still_open)} encore réclamables</>}
 points={gRoll} fmt={pct} caption="% glissant 3 mois" sql={ADMIN_SQL.warranty}/>
<Trend Icon={RefreshCw} title="Renouvellement des contrats exprès" kind="mesure" note="Par trimestre : anniversaires suivis d’un contrat toujours actif (renouvelés) contre dates de fin de contrats échus (perdus). Reconstitué depuis start_date et end_date. Le T4 2026 ne couvre qu’octobre et novembre."
 value={pct(+d.renewal_rate_12m_pct)} unit="sur 12 mois" delta={{text:pts(rNow-rThen)+' vs 2025',good:rNow>=rThen}} target={best?{v:best.rate,label:pct(best.rate)}:undefined}
 sub={<>{n(+d.expired_12m)} contrats perdus en 12 mois = {large(Math.round(+d.expired_12m_eur))} HT/an · cible : meilleur trimestre observé ({best?quarter(best.q):'—'})</>}
 points={R.map(x=>({label:quarter(x.q),v:x.rate,tip:n(x.renewed)+' renouvelés · '+n(x.lost)+' perdus'}))} fmt={pct} caption="% par trimestre" sql={ADMIN_SQL.renewal}/>
<Trend Icon={Wallet} title="Délai moyen de paiement (DSO)" kind="mesure" note="Encours TTC non payé en fin de mois / ventes TTC des 90 derniers jours × 90. Série à partir de mars 2025 (l’export commence en décembre 2024). Cible : les 50 jours que la direction pensait tenir."
 value={pNow?n(pNow.dso,0):'—'} unit="jours" delta={pNow&&pYear?{text:pts(pNow.dso-pYear.dso).replace(' pt',' j')+' en un an',good:pNow.dso<=pYear.dso}:undefined} target={{v:50,label:'50 j'}}
 sub={<>{large(Math.round(pNow?.overdue??0))} TTC échus fin novembre, dont {large(Math.round(pNow?.over1y??0))} à plus d’un an{s?'':<> · Paris {n(a.lastDso.idf,0)} j · Lyon {n(a.lastDso.lyon,0)} j</>}</>}
 points={P.map(x=>({label:month(x.m),v:x.dso,tip:large(Math.round(x.overdue))+' échus'}))} fmt={v=>n(v,0)+' j'} caption="jours, fin de mois" sql={ADMIN_SQL.receivables}/>
</div>
</section>

<section aria-labelledby="rapporte" className="grid gap-4 rounded-[10px] border border-line bg-surface p-5">
<div className="flex flex-wrap items-start justify-between gap-3">
<div><h2 id="rapporte" className="flex items-center gap-2 text-[19px] font-semibold"><Sparkles size={18} aria-hidden className="text-[var(--ai-ink)]"/>Ce que Sentinel rapporte déjà</h2>
<p className="text-sm text-muted">Actions préparées par les agents depuis le {ag[0]?new Date(ag[0].since+'T00:00:00').toLocaleDateString('fr-FR'):'—'} · rien n’est envoyé sans un salarié</p></div>
<div className="flex flex-wrap gap-6 text-sm"><p><span className="block text-muted">Préparé</span><b className="text-[22px] font-semibold tabular-nums">{large(Math.round(prep))}</b></p><p><span className="block text-muted">Validé</span><b className="text-[22px] font-semibold text-[var(--gain)] tabular-nums">{large(Math.round(sec))}</b></p><p><span className="block text-muted">Heures rendues</span><b className="text-[22px] font-semibold tabular-nums">{n(sum(ag,x=>x.hours),0)} h</b></p><Evidence kind="prouve" note="Montants : somme de agent_actions.amount_eur. Heures : hypothèse de minutes par action (Simulé)."/></div>
</div>
<ul className="flex flex-wrap gap-4 text-[13px]" aria-hidden><li className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[var(--gain)]"/>Validé par un salarié</li><li className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-[var(--ai)]"/>Préparé par l’IA, à valider</li></ul>
<table className="w-full text-sm"><caption className="sr-only">Montants préparés et validés par agent</caption>
<thead><tr className="border-b border-line text-left text-xs text-muted"><th className="py-2 pr-3 font-medium">Agent</th><th className="w-[45%] py-2 font-medium"><span className="sr-only">Barre</span></th><th className="px-3 py-2 text-right font-medium">Préparé</th><th className="px-3 py-2 text-right font-medium">Validé</th><th className="py-2 pl-3 text-right font-medium">Heures</th></tr></thead>
<tbody>{ag.map(x=><tr key={x.agent} className="border-b border-[var(--line-soft)] last:border-0 hover:bg-[var(--subtle)]">
<td className="py-2 pr-3"><a href={link('/agents?agent='+x.agent)} className="font-medium text-[var(--ink)] no-underline hover:underline">{name(x.agent)}</a><small className="ml-2 text-xs text-muted">{n(x.n)} actions</small></td>
<td className="py-2"><div className="flex h-3.5 gap-[2px]" title={name(x.agent)+' : '+large(Math.round(x.prepared))+' préparés, '+large(Math.round(x.secured))+' validés'}>{x.secured>0&&<i className="h-full rounded-l-[2px] bg-[var(--gain)]" style={{width:x.secured/agMax*100+'%'}}/>}{x.prepared-x.secured>0&&<i className="h-full rounded-r-[4px] bg-[var(--ai)]" style={{width:Math.max(.5,(x.prepared-x.secured)/agMax*100)+'%'}}/>}</div></td>
<td className="px-3 py-2 text-right tabular-nums">{large(Math.round(x.prepared))}</td>
<td className="px-3 py-2 text-right font-medium tabular-nums">{x.secured?large(Math.round(x.secured)):'—'}</td>
<td className="py-2 pl-3 text-right tabular-nums">{n(x.hours,1)} h</td></tr>)}</tbody></table>
<ChartSource sql={ADMIN_SQL.agents}/>
</section>
</div>}
