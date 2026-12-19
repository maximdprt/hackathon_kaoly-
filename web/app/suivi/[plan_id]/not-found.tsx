import {SearchX} from 'lucide-react'
import Logo from '../../../components/Logo'
import s from '../suivi.module.css'
export default function NotFound(){return <main className={s.wrap}>
<header className={s.brand}><Logo size={30}/><span><strong>Brévane Froid & Cuisine</strong><small>Suivi d’intervention · Sentinel</small></span></header>
<section className={`${s.card} ${s.missing}`}><SearchX size={28} strokeWidth={1.75} aria-hidden/><h1>Intervention introuvable</h1><p>Ce lien de suivi n’existe pas ou a expiré. Contactez votre agence Brévane.</p></section>
</main>}
