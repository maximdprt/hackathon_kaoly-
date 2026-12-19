import Link from 'next/link'
import {Inbox,ChevronDown} from 'lucide-react'
import Decision from '@/components/Decision'
import {AGENT,label} from '@/lib/labels'
import {n} from '@/lib/format'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
// Pile d'actions à valider : ce sont les cartes du CRM (components/Decision.tsx, même server action app/decide.ts),
// donc toute évolution du design des cartes par Corentin se retrouve ici sans rien toucher.
// Filtre par agent en pastilles (dans l'URL) ; 5 cartes par défaut, « Voir plus » pour la suite.
export default function ActionStack({items,total,heading=true,base,agent,counts,more}:{items:Row[],total:number,heading?:boolean,base?:string,agent?:string|null,counts?:Record<string,{pending:number}>,more?:string|null}){
const agents=counts?Object.entries(counts).filter(([,c])=>c.pending>0).sort((a,b)=>b[1].pending-a[1].pending):[]
const shown=agent&&counts?.[agent]?counts[agent].pending:total
return <div className={s.stack}>
{base&&agents.length>1&&<nav className={s.filters} aria-label="Filtrer par agent">
<Link href={base} replace className={s.pill} aria-current={!agent?'true':undefined}>Toutes <small>{n(total)}</small></Link>
{agents.map(([k,c])=><Link key={k} href={base+'&agent='+k} replace className={s.pill} aria-current={agent===k?'true':undefined}>{label(AGENT,k).replace(/^Agent /,'')} <small>{n(c.pending)}</small></Link>)}
</nav>}
{heading&&<p className={s.section}>{shown>0?n(shown)+' à valider · les plus importantes d’abord':'Tout est traité'}</p>}
{items.length?<div className={s.decisions}>{items.map(a=><Decision key={a.id} a={a} compact/>)}</div>
:<div className={s.card+' '+s.empty}><Inbox/>Aucune action en attente. Les agents vous préviendront dès qu’une facture ou une relance est prête.</div>}
{more&&items.length<shown&&<Link href={more} replace className={s.btn+' '+s.full}><ChevronDown/>Voir les {n(Math.min(20,shown)-items.length)} suivantes</Link>}
</div>}
