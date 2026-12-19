import {type Props,scope,siteName} from '@/lib/format'
import {impact} from '@/lib/queries/impact'
import ImpactView from '@/components/Impact'
import PageHero from '@/components/PageHero'
export const metadata={title:'Impact · Sentinel'}
// Espace Admin : ce que Sentinel fait gagner (temps, argent) sans remplacer personne.
export default async function ImpactPage({searchParams}:Props){
const s=scope(await searchParams),d=await impact(s)
return <>
<PageHero art="cockpit" eyebrow="Espace Admin" title="Impact" sub={<>Temps et argent rendus à vos équipes · {siteName(s??'')} · au 1er décembre 2026</>}/>
<ImpactView d={d}/>
</>}
