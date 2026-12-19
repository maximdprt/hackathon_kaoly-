import {ChartNoAxesCombined,ChartPie,Quote} from 'lucide-react'
import {siteName,n,euro} from '@/lib/format'
import {Query} from '@/lib/queries'
import Proof from './Proof'
import {AgingChart,SitesChart,AgentsChart,CallsChart,ChartSource} from './charts'
import {agingChart,sitesChart,agentsChart,callsChart,AGENTS_SQL} from '@/lib/queries/charts'
type Row=Record<string,any>
export type View='agences'|'graphiques'|'declarations'
const sites=['idf','lyon','groupe']
function Bar({value,max,tone=''}:{value:number,max:number,tone?:string}){return <div className={'bar thin '+tone} aria-hidden><i style={{width:Math.max(0,Math.min(100,max?value/max*100:0))+'%'}}/></div>}

// Panneaux repliés du cockpit : une seule vue rendue à la fois (onglet choisi dans l'URL).
export default async function Comparison({all,site,view}:{all:Row,site:string|null,view:View}){
const d=all[site||'groupe']
if(view==='graphiques'){
const sc=(site as 'idf'|'lyon'|null),[aging,sitesData,agents,calls]=await Promise.all([agingChart(sc),sitesChart(sc),agentsChart(sc),callsChart(sc)])
return <div className="stack">
<div className="two"><AgingChart data={aging} source={<Proof keys={['aging']}/>}/><AgentsChart data={agents} source={<ChartSource sql={AGENTS_SQL}/>}/></div>
<div className="two"><SitesChart data={sitesData} source={<Proof keys={['unbilled','repair','renewal']}/>}/><CallsChart data={calls} source={<Proof keys={['calls']}/>}/></div></div>}
if(view==='declarations')return <section className="card stack claims"><h2><Quote/> Déclarations face aux données</h2><div><div className="row"><q>Neuf sur dix au premier passage</q><b>{n(d.ftfr_pct,1)} % de dépannages résolus</b></div><div className="row"><q>Cinquante jours pour être payé</q><b>{n(d.open_ttc/d.revenue*365,1)} jours d’encours</b></div><div className="row"><q>On facture tout</q><b>{n(d.unbilled_count/d.billable*100,1)} % des visites facturables sans facture</b></div></div><Proof keys={['repair','overdue','revenue','billable','unbilled']}/></section>
// [titre, colonne, requête source, montant ?, plus haut = mieux ?]
const measures:[string,string,Query,boolean,boolean][]=[['Non facturé HT','unbilled_estimated_eur','unbilled',true,false],['Réparé au premier passage','ftfr_pct','repair',false,true],['Contrats exprès renouvelés (12 mois)','renewal_rate_12m_pct','renewal',false,true],['Impayés en retard TTC','overdue_ttc','overdue',true,false],['Appels perdus lundi 8 h–10 h','missed_monday_8_10_pct','calls',false,false]]
const potential=[['Contrôles F-gas',d.annual_eur],['Contrats échus',d.expired_12m_eur],['Non facturé',d.annual_unbilled]]
const potentialMax=Math.max(...potential.map(([,x])=>Number(x)))
return <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
<section className="card stack"><div className="row"><h2><ChartNoAxesCombined/> Paris, Lyon et Groupe</h2><span className="legend" title="Barres : part du groupe pour les montants, taux sur 100 pour les pourcentages"><span>Part du groupe ou taux</span></span></div>
<div className="comparison" role="table" aria-label="Comparaison Paris, Lyon et Groupe">
<div className="compare head" role="row"><div role="columnheader">Indicateur</div>{sites.map(s=><div role="columnheader" key={s}>{siteName(s)}</div>)}</div>
{measures.map(([title,key,query,money,up])=><div key={key} className="compare" role="row"><div role="rowheader"><b>{title}</b><Proof keys={[query]}/></div>{sites.map(s=><div key={s} role="cell"><small className="cell-label">{siteName(s)}</small><p>{key==='unbilled_estimated_eur'&&<span className="text-muted font-normal">{n(all[s].unbilled_count)} · </span>}{money?euro(all[s][key]):n(all[s][key],1)+' %'}</p><Bar value={+all[s][key]} max={money?+all.groupe[key]:100} tone={money&&!up?'loss':up?'':'muted'}/></div>)}</div>)}</div></section>
<section className="card stack"><h2><ChartPie/> Potentiel annuel HT</h2><div className="stack gap-3">{potential.map(([name,v])=><div key={name}><div className="row text-sm">{name}<b>{euro(v)}</b></div><Bar value={+v} max={potentialMax} tone="gain"/></div>)}</div><small title="Contrôles hors contrat en retard, contrats exprès perdus et visites restées sans facture sur douze mois.">Sur douze mois glissants.</small><div className="mt-auto"><Proof keys={['gas','due','unbilled']}/></div></section></div>}
