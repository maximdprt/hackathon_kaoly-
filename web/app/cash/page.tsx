import {Props,scope,n,euro,date,siteName} from '@/lib/format'
import {AGENT_STATUS,VISIT_TYPE,OUTCOME,INVOICE_CATEGORY,label,WARRANTY_STATUS} from '@/lib/labels'
import {indicators} from '@/lib/queries/dashboard'
import {cash} from '@/lib/queries/cash'
import {read} from '@/lib/queries'
import Decision from '@/components/Decision'
import Pager,{pageNumber} from '@/components/Pager'
import Run from '@/components/Run'
const tabs:Record<string,string>={flux:'Suivi',facturation:'Non facturé',relances:'Impayés',garanties:'Garanties'}
export default async function Cash({searchParams}:Props){
const p=await searchParams,s=scope(p),tab=Object.hasOwn(tabs,p.tab)?p.tab:'flux',flow=tab==='flux'
const [{lines,queue},all,claims,aging]=await Promise.all([cash(s,flow?null:tab,(pageNumber(p)-1)*50),indicators(),tab==='garanties'?read('claims',s):[],tab==='relances'?read('aging',s):[]])
const d=all[s||'groupe']
return <><div className="row"><h1>Facturation et trésorerie</h1><Run site={s} agent={flow?undefined:tab}/></div>
<div className="card row"><b>{n(d.unbilled_count)} non facturées · {euro(d.unbilled_estimated_eur)} HT</b><b className="text-loss">{euro(d.overdue_ttc)} TTC en retard</b><b>{n(d.still_open)} garanties à réclamer</b></div>
<div className="flex flex-wrap gap-2">{Object.entries(tabs).map(([v,l])=><a className={'btn '+(tab===v?'primary':'')} key={v} href={'?tab='+v+(s?'&site='+s:'')}>{l}</a>)}</div>
{aging.length>0&&<div className="card stack"><h2>{n([...aging].reduce((a,r)=>a+r.invoices,0))} factures ouvertes</h2>{aging.map(a=><div key={a.aging_bucket}><div className="row">{a.aging_bucket==='not_due'?'Non échues':a.aging_bucket+' jours'}<b>{euro(a.amount_ttc)} TTC</b></div><progress value={+a.amount_ttc} max={Math.max(...aging.map(x=>+x.amount_ttc))}/></div>)}</div>}
<div className={flow?'three':''}><section className="stack">{flow&&<><h2>Détecté · {n(lines[0]?.total)}</h2><b>{euro(lines[0]?.ht)} HT · {euro(lines[0]?.ttc)} TTC</b></>}
{lines.map(r=>{const late=r.agent==='relances',w=r.agent==='garanties'
return <article key={r.ref} className="card stack"><div className="row"><span className="badge">{tabs[r.agent]}</span><b>{euro(r.amount)} {late?'TTC':'HT'}</b></div><div>{r.client_id?<a href={'/clients/'+r.client_id}>{r.name}</a>:'Client non relié'} · {siteName(r.site)}<p>{w?r.category:label(late?INVOICE_CATEGORY:VISIT_TYPE,r.category)} {r.outcome&&' · '+label(OUTCOME,r.outcome)} {r.tech}</p></div>
<div className="row"><small>{date(r.day)} · {w?'J−'+r.days:late?n(r.days)+' j de retard':n(r.days)+' j depuis la visite'}</small><a className="source" href={'/source/'+(late?'v_receivables':w?'interventions':'v_unbilled_priced')+'/'+r.ref.split(':')[0]}>Source ↗</a></div>
{r.status&&<span>{label(AGENT_STATUS,r.status)}</span>}</article>})}{!lines.length&&'Aucun dossier.'}<Pager p={p} total={lines[0]?.total}/></section>
{flow&&['en_attente','validee'].map(status=>{const rows=queue.filter(a=>a.status===status),sum=(ttc:boolean)=>euro(rows.reduce((v,a)=>v+((a.agent==='relances')===ttc?Number(a.amount_eur):0),0))
return <section className="stack" key={status}><h2>{status==='validee'?'Validé':'Préparé'} · {n(rows.length)}</h2><b>{sum(false)} HT · {sum(true)} TTC</b>{rows.map(a=><Decision key={a.id} a={a} compact/>)}</section>})}</div>
{!!claims.length&&<details className="card"><summary>Réclamations déposées · {claims.length}</summary>{claims.map(r=><div className="row item" key={r.claim_id}>{r.manufacturer} · {r.part_label} · {date(r.claimed_on)}<b>{label(WARRANTY_STATUS,r.status)} · {euro(r.claimed_amount_ht)} HT</b></div>)}</details>}</>}