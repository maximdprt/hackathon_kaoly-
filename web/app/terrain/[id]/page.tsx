import {notFound} from 'next/navigation'
import PageHero from '@/components/PageHero'
import {techScreen} from '@/components/tech/screen'
import {siteName} from '@/lib/format'
import s from '@/app/m/m.module.css'
export const metadata={title:'Espace technicien · Brévane Sentinel'}
// Espace Technicien sur ordinateur : mêmes écrans que l'app (/m/tech/<id>), dans la mise en page de la plateforme.
// La barre latérale (Shell) affiche les cinq rubriques du technicien.
export default async function Terrain({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<Record<string,string>>}){
const {id:raw}=await params,id=decodeURIComponent(raw)
const x=await techScreen(id,await searchParams,'/terrain/'+encodeURIComponent(id));if(!x)notFound()
return <div className="tech-page">
<PageHero art="technicien" eyebrow={<>Espace technicien · {x.tech.full_name} · {siteName(x.tech.site)}</>} title={x.title} sub={x.subtitle}/>
<div className={s.desk}><div className={s.tech}>{x.body}</div></div>
</div>}
