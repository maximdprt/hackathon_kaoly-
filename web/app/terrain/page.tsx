import Link from 'next/link'
import {ChevronRight} from 'lucide-react'
import PageHero from '@/components/PageHero'
import {team} from '@/lib/queries/mobile'
import {siteName,n} from '@/lib/format'
import s from '@/app/m/m.module.css'
export const metadata={title:'Espace technicien · Brévane Sentinel'}
// Espace Technicien sur ordinateur, sans technicien choisi : le choix du nom
export default async function TerrainChoix(){
const list=await team()
return <div className="tech-page">
<PageHero art="technicien" eyebrow="Espace technicien" title="Qui êtes-vous ?" sub="Choisissez votre nom : votre journée, votre bon, vos pièces et vos clients s’ouvrent ici."/>
<div className={s.desk}><div className={s.tech+' '+s.stack}>{list.map((t:Record<string,any>)=><Link key={t.technician_id} href={'/terrain/'+encodeURIComponent(t.technician_id)} className={s.card+' flex items-center gap-3 p-4! no-underline!'}>
<span className={s.avatar} aria-hidden>{t.initials||String(t.full_name).slice(0,2)}</span><span className="grow"><b>{t.full_name}</b><br/><small className="text-muted">{siteName(t.site)}{t.planned_week?' · '+n(t.planned_week)+' interventions cette semaine':''}</small></span><ChevronRight size={18} className="text-[var(--faint)]!"/></Link>)}</div></div>
</div>}
