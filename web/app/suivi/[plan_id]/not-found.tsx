import {SearchX} from 'lucide-react'
import Logo from '../../../components/Logo'
import s from '../suivi.module.css'
export default function NotFound(){return <main className={s.wrap}>
<header className={s.brand}><Logo size={30}/><span><strong>Brévane Froid & Cuisine</strong><small>Visit tracking · Sentinel</small></span></header>
<section className={`${s.card} ${s.missing}`}><SearchX size={28} strokeWidth={1.75} aria-hidden/><h1>Visit not found</h1><p>This tracking link doesn’t exist or has expired. Please contact your Brévane branch.</p></section>
</main>}
