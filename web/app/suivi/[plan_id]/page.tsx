import {notFound} from 'next/navigation'
import {CalendarClock,UserRound,Refrigerator,PackageSearch,ShieldCheck,Receipt,Phone} from 'lucide-react'
import Logo from '../../../components/Logo'
import {suivi} from '../../../lib/queries/suivi'
import {VISIT_TYPE} from '../../../lib/labels'
import s from '../suivi.module.css'
export const dynamic='force-dynamic'
// Lien envoyé par SMS par l'agent service client : remplace l'appel « quand arrive le technicien ? ».
const STATUS:Record<string,string>={planifiee:'Intervention planifiée',en_cours:'Technicien en route ou sur place',en_attente_piece:'En attente de pièce'}
const VISIT:Record<string,string>=VISIT_TYPE
// Grille 2026 (lib/agents/run.ts) : déplacement Paris 79 €, Lyon 69 €
const TRAVEL:Record<string,number>={idf:79,lyon:69}
// Numéros fictifs de la plage réservée par l'ARCEP aux œuvres de fiction (01 99 / 04 99) : aucun vrai numéro
const SAV:Record<string,[string,string]>={idf:['01 99 00 20 20','+33199002020'],lyon:['04 99 00 20 20','+33499002020']}
const TIER_COVERS:Record<string,string>={Essentiel:'le déplacement',Confort:'le déplacement et la main d’œuvre',Premium:'le déplacement, la main d’œuvre et les pièces'}
export default async function Page({params}:{params:Promise<{plan_id:string}>}){
const {plan_id}=await params
const r=await suivi(decodeURIComponent(plan_id))
if(!r)notFound()
const d=new Date(r.day+'T12:00:00')
const jour=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})
const [sav,tel]=SAV[r.site]??SAV.idf
const machine=[r.equipment_type,r.brand].filter(Boolean).join(' · ')
return <main className={s.wrap}>
<header className={s.brand}><Logo size={30}/><span><strong>Brévane Froid & Cuisine</strong><small>Suivi d’intervention · Sentinel</small></span></header>
<section className={s.card} aria-labelledby="quand">
{r.client_name&&<p className={s.hello}>{r.client_name}</p>}
<span className={s.status} data-s={r.status}>{STATUS[r.status]??'Intervention planifiée'}</span>
<h1 id="quand" className={s.when}>{jour.charAt(0).toUpperCase()+jour.slice(1)}</h1>
<p className={s.slot}>entre {r.debut} et {r.fin}</p>
</section>
<section className={s.card}><ul className={s.rows}>
<li><UserRound size={20} strokeWidth={1.75} aria-hidden/><span><small>Votre technicien</small>{r.prenom??'Un technicien Brévane'}{r.status!=='en_attente_piece'&&<small>Il vous prévient 30 min avant son arrivée.</small>}</span></li>
<li><CalendarClock size={20} strokeWidth={1.75} aria-hidden/><span><small>Motif</small>{VISIT[r.visit_type??'']??'Intervention'}</span></li>
{machine&&<li><Refrigerator size={20} strokeWidth={1.75} aria-hidden/><span><small>Machine concernée</small>{machine}{r.location&&<small>{r.location}</small>}</span></li>}
{r.status==='en_attente_piece'&&<li><PackageSearch size={20} strokeWidth={1.75} aria-hidden/><span><small>Pièce attendue</small>{r.part_label??'Pièce commandée'}<small>Nous confirmons le créneau dès réception.</small></span></li>}
{r.tier?<li><ShieldCheck size={20} strokeWidth={1.75} aria-hidden/><span><small>Contrat</small><span className={s.covered}>Intervention couverte par votre contrat {r.tier}</span><small>Inclut {TIER_COVERS[r.tier]??'les prestations de votre contrat'}.</small></span></li>
:<li><Receipt size={20} strokeWidth={1.75} aria-hidden/><span><small>Contrat</small>Hors contrat : déplacement {TRAVEL[r.site]??69} € + main d’œuvre selon la grille 2026</span></li>}
</ul></section>
<a className={s.call} href={'tel:'+tel}><Phone size={18} strokeWidth={2} aria-hidden/>SAV {r.site==='lyon'?'Lyon':'Paris'} · {sav}</a>
<p className={s.note}>Ce lien remplace l’appel « quand arrive le technicien ? » (18,8 % des appels).<br/>Réf. {r.planned_id}</p>
</main>}
