import {notFound} from 'next/navigation'
import {CalendarClock,UserRound,Refrigerator,PackageSearch,ShieldCheck,Receipt,Phone} from 'lucide-react'
import Logo from '../../../components/Logo'
import {suivi} from '../../../lib/queries/suivi'
import {VISIT_TYPE} from '../../../lib/labels'
import s from '../suivi.module.css'
export const dynamic='force-dynamic'
// Link sent by SMS by the customer service agent: replaces the “when is the technician coming?” call.
const STATUS:Record<string,string>={planifiee:'Visit scheduled',en_cours:'Technician on the way or on site',en_attente_piece:'Waiting for a part'}
const VISIT:Record<string,string>=VISIT_TYPE
// Grille 2026 (lib/agents/run.ts) : déplacement Paris 79 €, Lyon 69 €
const TRAVEL:Record<string,number>={idf:79,lyon:69}
// Numéros fictifs de la plage réservée par l'ARCEP aux œuvres de fiction (01 99 / 04 99) : aucun vrai numéro
const SAV:Record<string,[string,string]>={idf:['01 99 00 20 20','+33199002020'],lyon:['04 99 00 20 20','+33499002020']}
const TIER_COVERS:Record<string,string>={Essentiel:'travel',Confort:'travel and labour',Premium:'travel, labour and parts'}
export default async function Page({params}:{params:Promise<{plan_id:string}>}){
const {plan_id}=await params
const r=await suivi(decodeURIComponent(plan_id))
if(!r)notFound()
const d=new Date(r.day+'T12:00:00')
const jour=d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})
const [sav,tel]=SAV[r.site]??SAV.idf
const machine=[r.equipment_type,r.brand].filter(Boolean).join(' · ')
return <main className={s.wrap}>
<header className={s.brand}><Logo size={30}/><span><strong>Brévane Froid & Cuisine</strong><small>Visit tracking · Sentinel</small></span></header>
<section className={s.card} aria-labelledby="quand">
{r.client_name&&<p className={s.hello}>{r.client_name}</p>}
<span className={s.status} data-s={r.status}>{STATUS[r.status]??'Visit scheduled'}</span>
<h1 id="quand" className={s.when}>{jour.charAt(0).toUpperCase()+jour.slice(1)}</h1>
<p className={s.slot}>between {r.debut} and {r.fin}</p>
</section>
<section className={s.card}><ul className={s.rows}>
<li><UserRound size={20} strokeWidth={1.75} aria-hidden/><span><small>Your technician</small>{r.prenom??'A Brévane technician'}{r.status!=='en_attente_piece'&&<small>They will let you know 30 min before arriving.</small>}</span></li>
<li><CalendarClock size={20} strokeWidth={1.75} aria-hidden/><span><small>Reason</small>{VISIT[r.visit_type??'']??'Visit'}</span></li>
{machine&&<li><Refrigerator size={20} strokeWidth={1.75} aria-hidden/><span><small>Machine</small>{machine}{r.location&&<small>{r.location}</small>}</span></li>}
{r.status==='en_attente_piece'&&<li><PackageSearch size={20} strokeWidth={1.75} aria-hidden/><span><small>Expected part</small>{r.part_label??'Part on order'}<small>We will confirm the slot as soon as it arrives.</small></span></li>}
{r.tier?<li><ShieldCheck size={20} strokeWidth={1.75} aria-hidden/><span><small>Contract</small><span className={s.covered}>Visit covered by your {r.tier} contract</span><small>Includes {TIER_COVERS[r.tier]??'the services in your contract'}.</small></span></li>
:<li><Receipt size={20} strokeWidth={1.75} aria-hidden/><span><small>Contract</small>No contract: travel {TRAVEL[r.site]??69} € + labour per the 2026 price list</span></li>}
</ul></section>
<a className={s.call} href={'tel:'+tel}><Phone size={18} strokeWidth={2} aria-hidden/>After-sales {r.site==='lyon'?'Lyon':'Paris'} · {sav}</a>
<p className={s.note}>This link replaces the “when is the technician coming?” call (18.8 % of calls).<br/>Ref. {r.planned_id}</p>
</main>}
