import Link from 'next/link'
import {Truck,Warehouse,Users,PackageCheck,PackageX,Package,ChevronRight} from 'lucide-react'
import {n} from '@/lib/format'
import {family} from '@/lib/queries/atelier'
import {hhmm} from './Jobs'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
type Need=Row&{camions:{tech:string,qte:number}[]}
const noon=(d:string)=>new Date(d+'T12:00:00Z')
const dayLabel=(d:string)=>noon(d).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',timeZone:'UTC'})

// Onglet « Pièces » : d'abord ce qui me manque pour mes interventions et où le trouver, puis le stock de mon camion
export default function Pieces({needs,stock,jobHref}:{needs:Need[],stock:Row[],jobHref:(day:string,planned:string)=>string}){
const missing=needs.filter(p=>p.mine<=0),units=stock.reduce((a,r)=>a+Number(r.qte||0),0),low=stock.filter(r=>Number(r.cible)>0&&Number(r.qte)<Number(r.cible))
return <div className={s.stack}>
<p className={s.section}>Pour mes interventions · {needs.length?n(missing.length)+' à récupérer sur '+n(needs.length):'aucune pièce attendue'}</p>
{needs.length?needs.map(p=>{const ok=p.mine>0
return <article key={p.planned_id} className={s.card+' '+s.stack+' '+s.part}>
<Link href={jobHref(p.day,p.planned_id)} className={s.partHead}>
<span className={s.grow}><small>{dayLabel(p.day)} · {hhmm(p.slot_start)} · {p.client_name}</small><b>{p.label||p.part_ref}</b><small className={s.ref}>{p.part_ref}</small></span><ChevronRight className={s.rowChev}/></Link>
<ul className={s.where}>
<li data-ok={ok}>{ok?<PackageCheck/>:<PackageX/>}<span>Mon camion</span><b>{ok?n(p.mine)+' en stock':'Absente'}</b></li>
{!ok&&<li data-ok={p.magasin>0}><Warehouse/><span>Magasin {p.depot||'de l’agence'}</span><b>{p.magasin>0?n(p.magasin)+' en stock':'Rupture'}</b></li>}
{!ok&&(p.camions.length?p.camions.slice(0,3).map(c=><li key={c.tech} data-ok="true"><Users/><span>{c.tech}<small>au travail ce jour-là</small></span><b>{n(c.qte)}</b></li>)
:<li data-ok="false"><Users/><span>Collègues du site</span><b>Aucun n’en a</b></li>)}
</ul>
</article>})
:<div className={s.card+' '+s.empty}><PackageCheck/>Aucune pièce attendue sur vos interventions de la semaine.</div>}

<p className={s.section}>Mon camion · {n(stock.length)} références, {n(units)} pièces{low.length?' · '+n(low.length)+' sous le kit':''}</p>
{stock.length?<ul className={s.stockList}>{stock.map(r=>{const short=Number(r.cible)>0&&Number(r.qte)<Number(r.cible)
return <li key={r.part_ref} data-low={short}><Truck aria-hidden/><span className={s.grow}><b>{r.label||r.part_ref}</b><small>{[r.family&&family(r.family),r.part_ref].filter(Boolean).join(' · ')}</small></span>
<span className={s.qty}>{n(r.qte)}{Number(r.cible)>0&&<small>/{n(r.cible)}</small>}</span></li>})}</ul>
:<div className={s.card+' '+s.empty}><Package/>Aucun stock enregistré pour votre camion.</div>}
</div>}
