import {sql} from '@/lib/db'
import {actions} from '@/lib/queries/actions'
import {Props,scope,n,euro} from '@/lib/format'
import {AGENT,AGENT_STATUS} from '@/lib/labels'
import {business} from '@/lib/config/business'
import Run from '@/components/Run'
import Decision from '@/components/Decision'
import Pager,{pageNumber} from '@/components/Pager'
export default async function Journal({searchParams}:Props){
const p=await searchParams,s=scope(p),m=business.minutes
const [rows,[stats]]=await Promise.all([actions({site:s,agent:p.agent||null,status:p.status||null,offset:(pageNumber(p)-1)*50}),sql`
select count(*) filter(where (created_at at time zone 'Europe/Paris')::date=(now() at time zone 'Europe/Paris')::date) today,
count(*) filter(where status='validee') validated,
sum(amount_eur) filter(where status='validee' and agent<>'relances' and not recurring) ht,
sum(amount_eur) filter(where status='validee' and agent='relances') ttc,
sum(amount_eur) filter(where status='validee' and recurring) annual,
sum(case agent when 'facturation' then ${m.facturation}::int when 'garanties' then ${m.garanties}::int when 'relances' then ${m.relances}::int else 0 end) filter(where status='validee') minutes
from brevane.agent_actions where (${s}::text is null or site=${s})`])
return <><div className="row"><h1>Journal des agents IA</h1><Run site={s} agent={p.agent}/></div>
<div className="card row">{[['Préparées aujourd’hui',n(stats.today)],['Validées',n(stats.validated)],['Montants validés',euro(stats.ht)+' HT'],['Relances validées',euro(stats.ttc)+' TTC'],['Récurrent validé',euro(stats.annual)+' HT/an'],['Temps estimé gagné',n(stats.minutes)+' min']].map(([l,v])=><div key={l}><small>{l}</small><h2>{v}</h2></div>)}</div>
<div className="journal"><section className="stack"><form className="row">{s&&<input type="hidden" name="site" value={s}/>}<select name="agent" aria-label="Agent" defaultValue={p.agent}><option value="">Tous les agents</option>{Object.entries(AGENT).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><select name="status" aria-label="Statut" defaultValue={p.status}><option value="">Tous les statuts</option>{Object.entries(AGENT_STATUS).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><button>Filtrer</button></form>
{rows.map(a=><Decision key={a.id} a={a}/>)}{!rows.length&&<p>Aucune action pour cette sélection.</p>}<Pager p={p} total={Number((rows[0] as Record<string,any>)?.total)}/></section>
<section className="card stack self-start"><h2>Sources et agents</h2>{['Interventions, factures, contrats, parc, courriels et appels','Base commune Brévane · Supabase',Object.values(AGENT).map(a=>a.replace('Agent ','')).join(' · '),'Validation humaine','Actions consignées'].map((l,i)=><div className="text-center" key={l}>{i>0&&<svg width="20" height="22" className="mx-auto" aria-hidden><path d="M10 0v18m-6-6 6 6 6-6" fill="none" stroke="currentColor"/></svg>}<div className={i===3?'badge':'text-sm'}>{l}</div></div>)}<small>Temps estimé par action validée · facture {m.facturation} min, garantie {m.garanties} min, relance {m.relances} min. Aucun envoi automatique.</small></section></div></>}