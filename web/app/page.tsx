import {ShieldCheck,Wallet,ClipboardCheck} from 'lucide-react'
import {business} from '../lib/config/business'
import {Props,scope,n,euro,large,siteName} from '../lib/format'
import {indicators,plan,potential} from '../lib/queries/dashboard'
import Proof from '../components/Proof'
export default async function Home({searchParams}:Props){
const s=scope(await searchParams),[all,r]=await Promise.all([indicators(),plan(s)]),d=all[s||'groupe'],pct=Number(r.annual)/business.target*100
return <><div className="row"><h1>Bonjour, Marion</h1><span className="badge">{siteName(s||'')} · Direction</span></div>
<div className="two"><section className="card stack"><h2><ShieldCheck/> Plan de sauvegarde</h2>
<div><small>Résultat récurrent estimé · objectif +{large(business.target)}/an</small><div className="row"><strong className="kpi text-gain">{euro(r.annual)}/an</strong><b>{n(pct,2)} %</b></div><progress max="100" value={pct}/><small>Échéance du 30 juin 2027</small></div>
<div className="item"><div className="row"><span>Trésorerie ponctuelle attendue</span><b>{euro(r.cash)}</b></div><div className="row"><span>Potentiel identifié</span><b>{euro(potential(d))} HT/an</b></div></div>
<small>Potentiel sur douze mois · non-facturé, contrats échus et contrôles F-gas. Une facture validée compte une fois dans la projection annuelle.</small><Proof keys={['unbilled','due','gas']}/></section>
<section className="card stack"><h2><Wallet/> Argent à récupérer</h2><div><div className="kpi text-loss">{large(d.overdue_ttc)}</div><small>Impayés échus TTC · {euro(d.overdue_ttc)}</small></div>
<div>{[[d.unbilled_count,'interventions non facturées',d.unbilled_estimated_eur,'HT'],[d.overdue_count,'factures en retard',d.overdue_ttc,'TTC'],[d.still_open,'garanties à réclamer',d.warranty_eur,'HT'],[d.due_60d,'contrats à renouveler sous 60 j',d.due_60d_eur,'HT/an']].map(([count,title,value,unit])=><div className="row item" key={title}><span>{n(count)} {title}</span><b>{euro(value)} {unit}</b></div>)}</div><Proof keys={['unbilled','overdue','warranty','due']}/></section></div>
<section className="stack"><h2><ClipboardCheck/> {n(r.pending)} décisions attendent votre accord</h2><div className="card">{!r.pending?'Les agents n’ont encore rien préparé.':'Actions à examiner'}</div></section></>}