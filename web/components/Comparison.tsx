import {ChartNoAxesCombined,ChartBar,ChartPie} from 'lucide-react'
import {siteName,n,euro} from '@/lib/format'
import {read,Query} from '@/lib/queries'
import Proof from './Proof'
import {AGING_BUCKET,label} from '@/lib/labels'
type Row=Record<string,any>
export default async function Comparison({all,site}:{all:Row,site:string|null}){
const d=all[site||'groupe'],aging=(await read('aging',site)).filter(a=>a.aging_bucket!=='not_due')
const measures:[string,string,Query,boolean][]=[['Non facturé HT','unbilled_estimated_eur','unbilled',true],['Réparé au premier passage','ftfr_pct','repair',false],['Contrats exprès renouvelés sur douze mois','renewal_rate_12m_pct','renewal',false],['Impayés en retard TTC','overdue_ttc','overdue',true],['Appels perdus le lundi de 8 h à 10 h','missed_monday_8_10_pct','calls',false]]
const potential=[['Contrôles F-gas',d.annual_eur],['Contrats échus',d.expired_12m_eur],['Non facturé',d.annual_unbilled]]
return <><section className="card stack"><h2><ChartNoAxesCombined/> Comparaison des agences</h2>
<div className="comparison">{measures.map(([title,key,query,money])=><div key={key} className="compare"><div><b>{title}</b><Proof keys={[query]}/></div>{['idf','lyon','groupe'].map(s=><div key={s}><small>{siteName(s)}</small><p>{key==='unbilled_estimated_eur'&&n(all[s].unbilled_count)+' · '}{money?euro(all[s][key]):n(all[s][key],1)+' %'}</p><progress value={+all[s][key]} max={money?+all.groupe[key]:100}/></div>)}</div>)}</div></section>
<div className="two"><section className="card stack"><h2><ChartBar/> Retard de paiement · TTC</h2>{aging.map(a=><div key={a.aging_bucket}><div className="row">{label(AGING_BUCKET,a.aging_bucket)}<b>{euro(a.amount_ttc)}</b></div><progress value={+a.amount_ttc} max={Math.max(...aging.map(x=>+x.amount_ttc))}/></div>)}<Proof keys={['aging']}/></section>
<section className="card stack"><h2><ChartPie/> Potentiel annuel HT</h2>{potential.map(([name,v])=><div key={name}><div className="row">{name}<b>{euro(v)}</b></div><progress value={+v} max={potential.reduce((a,[,x])=>a+Number(x),0)}/></div>)}<small>Contrôles hors contrat en retard, contrats exprès perdus et visites restées sans facture sur douze mois.</small><Proof keys={['gas','due','unbilled']}/></section></div>
<section className="card stack"><h2>Les déclarations face aux données</h2><div className="row">« Neuf sur dix au premier passage »<b>{n(d.ftfr_pct,1)} % de dépannages résolus</b></div><div className="row">« Cinquante jours pour être payé »<b>{n(d.open_ttc/d.revenue*365,1)} jours d’encours</b></div><div className="row">« On facture tout »<b>{n(d.unbilled_count/d.billable*100,1)} % des visites facturables sans facture</b></div><Proof keys={['repair','overdue','revenue','billable','unbilled']}/></section></>}