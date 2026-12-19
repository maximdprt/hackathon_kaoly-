import {scope,n,siteName,type Params} from '@/lib/format'
import {indicators} from '@/lib/queries/dashboard'
import {pipeline,warranties} from '@/lib/queries/cash'
import Run from '@/components/Run'
import Proof from '@/components/Proof'
import Strip from '@/components/cash/Strip'
import Board from '@/components/cash/Board'
import Unbilled from '@/components/cash/Unbilled'
import Overdue,{Aging} from '@/components/cash/Overdue'
import Warranty,{Claims} from '@/components/cash/Warranty'
import {unbilledAll,overdueAll} from '@/components/cash/data'
import {Filters,More,Detail,pick,shown,matches,type Group} from '@/components/cash/Filters'
import {href,money,type Row} from '@/components/cash/ui'
import {KanbanSquare,ReceiptText,Mail,ShieldCheck} from 'lucide-react'
import PageHero from '@/components/PageHero'

const tabs={facturation:{label:'Non facturé',icon:ReceiptText,count:'unbilled_count'},relances:{label:'Impayés',icon:Mail,count:'overdue_count'},garanties:{label:'Garanties',icon:ShieldCheck,count:'still_open'},flux:{label:'Suivi des agents',icon:KanbanSquare,count:''}}
type Tab=keyof typeof tabs
const STATUS:Group={key:'statut',label:'État',options:[[null,'Tous'],['detecte','Détecté'],['en_attente','Préparé'],['validee','Validé']]}
const byStatus=(r:Row,v:string|null)=>!v||(v==='detecte'?!r.status:r.status===v)
const G={
facturation:[STATUS,{key:'periode',label:'Visite',options:[[null,'Toutes'],['30','≤ 30 j'],['90','31–90 j'],['plus','> 90 j']]},{key:'montant',label:'Montant',options:[[null,'Tous'],['500','≥ 500 €'],['2000','≥ 2 000 €']]},{key:'tri',label:'Tri',options:[[null,'Montant'],['age','Ancienneté']]}],
relances:[STATUS,{key:'periode',label:'Retard',options:[[null,'Tous'],['30','≤ 30 j'],['90','31–90 j'],['365','91–365 j'],['plus','> 1 an']]},{key:'montant',label:'Montant',options:[[null,'Tous'],['1000','≥ 1 000 €'],['10000','≥ 10 000 €']]},{key:'tri',label:'Tri',options:[[null,'Priorité'],['montant','Montant'],['age','Retard']]}],
garanties:[STATUS,{key:'periode',label:'Délai',options:[[null,'Tous'],['14','≤ 14 j'],['30','≤ 30 j']]},{key:'montant',label:'Valeur',options:[[null,'Toutes'],['200','≥ 200 €'],['500','≥ 500 €']]},{key:'tri',label:'Tri',options:[[null,'Échéance'],['montant','Valeur']]}],
} satisfies Record<string,Group[]>
const inDays=(d:number,v:string)=>v==='14'?d<=14:v==='30'?d<=30:v==='90'?d>30&&d<=90:d>90&&d<=365

/** Filtre, trie et coupe la liste principale de l'onglet. */
function list(tab:'facturation'|'relances'|'garanties',rows:Row[],p:Params){
const [st,per,mt,tri]=G[tab].map(g=>pick(p,g))
const f={facturation:{d:'days',a:'amount',q:['name','tech','ref']},relances:{d:'days_overdue',a:'amount_ttc',q:['client_name','invoice_id']},garanties:{d:'days_left',a:'claim_value_eur',q:['client_name','part_label','brand']}}[tab]
const plus=tab==='relances'?365:90
let out=rows.filter(r=>{const d=Number(r[f.d]),a=Number(r[f.a])
return byStatus(r,st)&&(!per||(per==='plus'?d>plus:inDays(d,per)))&&(!mt||a>=Number(mt))&&matches(p.q,...f.q.map(k=>r[k]))})
if(tri)out=[...out].sort((x,y)=>tri==='montant'?Number(y[f.a])-Number(x[f.a]):Number(y[f.d])-Number(x[f.d]))
return out}

// Écran Cash, affiché seul (/cash) ou dans l'onglet Cash de la page Argent (embedded : sans bandeau, liens vers /argent)
export default async function CashView({p,base='/cash',embedded=false}:{p:Params,base?:string,embedded?:boolean}){
const s=scope(p),tab:Tab=Object.hasOwn(tabs,p.tab)?p.tab as Tab:'facturation'
const [all,data]=await Promise.all([indicators(),
tab==='flux'?pipeline(s).then(r=>({kind:'flux' as const,...r}))
:tab==='facturation'?unbilledAll(s).then(rows=>({kind:'facturation' as const,rows}))
:tab==='relances'?overdueAll(s).then(r=>({kind:'relances' as const,...r}))
:warranties(s).then(r=>({kind:'garanties' as const,...r}))])
const d=all[s||'groupe'],limit=shown(p)
const rows=data.kind==='flux'?[]:list(data.kind,data.kind==='garanties'?data.open:data.rows,p),page=rows.slice(0,limit)
return <>
{!embedded&&<PageHero art="cash" eyebrow="Trésorerie" title="Cash" sub={<>Facturation, impayés et garanties · {siteName(s??'')} · au 1er décembre 2026</>}><Run site={s} agent={tab==='flux'?undefined:tab}/></PageHero>}
<Strip d={d} site={s} base={base}/>
<div role="navigation" aria-label="Vues de l’écran Cash" className="-mb-2 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-line [scrollbar-width:none]">
{(Object.keys(tabs) as Tab[]).map(k=>{const t=tabs[k],on=k===tab
return <a key={k} href={href(k==='facturation'?null:k,s,{},base)} aria-current={on?'page':undefined}
className={'-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium whitespace-nowrap hover:no-underline! '+(on?'border-accent text-accent':'border-transparent text-[var(--muted)]! hover:text-[var(--ink)]!')}>
<t.icon size={16} aria-hidden/>{t.label}{t.count&&<span className={'rounded-full px-1.5 text-xs tabular-nums '+(on?'bg-[var(--sunken)]':'bg-[var(--sunken)]')}>{n(d[t.count])}</span>}</a>})}
</div>
{data.kind==='flux'?<Board lines={data.lines} queue={data.queue} site={s} base={base}/>:<section id="liste" className="grid gap-3" aria-label={tabs[data.kind].label}>
<Filters base={base} p={p} groups={G[data.kind]} search={data.kind==='garanties'?'Client, pièce, marque':data.kind==='relances'?'Client, n° de facture':'Client, technicien'}/>
<div className="flex flex-wrap items-baseline justify-between gap-3 px-1"><p className="text-sm text-muted"><b className="text-[var(--ink)] tabular-nums">{n(rows.length)}</b> {data.kind==='facturation'?'interventions':data.kind==='relances'?'factures échues':'pièces'} · <b className="text-[var(--ink)] tabular-nums">{money(rows.reduce((v,r)=>v+Number(r[data.kind==='facturation'?'amount':data.kind==='relances'?'amount_ttc':'claim_value_eur']??0),0))}</b> {data.kind==='relances'?'TTC':'HT'}{data.kind==='facturation'&&<> · {money(d.annual_unbilled)} HT sur 12 mois</>}</p>
<Proof keys={data.kind==='facturation'?['unbilled']:data.kind==='relances'?['late']:['eligible','warranty']}/></div>
{data.kind==='facturation'?<Unbilled rows={page}/>:data.kind==='relances'?<Overdue rows={page}/>:<Warranty open={page}/>}
<More base={base} p={p} total={rows.length} count={page.length}/>
{data.kind==='relances'&&<Detail summary="Voir la balance âgée"><Aging aging={data.aging}/></Detail>}
{data.kind==='garanties'&&<Detail summary={<>Voir le bilan et les {n(data.claims.length)} réclamations déposées</>}><Claims claims={data.claims} d={d}/></Detail>}
</section>}
</>}
