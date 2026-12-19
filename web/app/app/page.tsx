import Showcase from '@/components/showcase/Showcase'
const STEP_COUNT=5 // étapes du parcours (Showcase.tsx)
import {showTech} from '@/lib/queries/showcase'
import {scenario} from '@/lib/queries/technician'
// /app : l'application du technicien montrée en vrai dans un téléphone, avec un parcours guidé.
// Mélanie (E065, Paris) par défaut, Manon (E106, Lyon, scénario de démo) au choix. ?etape=1..5&tech=E106 pour un lien direct.
export default async function AppShowcase({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams,demo=await scenario()
const techs=(await Promise.all([showTech('E065'),showTech('E106',demo.planned_id)])).filter(t=>t!==null)
const step=Math.min(Math.max(Number(p.etape)||1,1),STEP_COUNT)-1,who=Math.max(techs.findIndex(t=>t.id===p.tech),0)
return <Showcase techs={techs} start={step} startTech={who}/>}
