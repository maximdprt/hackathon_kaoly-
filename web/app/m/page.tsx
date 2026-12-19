import Frame from '@/components/mobile/Frame'
import Welcome from '@/components/mobile/Welcome'
import InstallCard from '@/components/mobile/InstallCard'
import {team} from '@/lib/queries/mobile'
import {SITE} from '@/lib/labels'
import s from './m.module.css'
export default async function MobileHome({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams,list=await team()
return <Frame title="BRÉVANE" subtitle="Sentinel · Refrigeration & Kitchen">
<div className={s.stack}><InstallCard/><Welcome team={list} sites={SITE} change={'changer' in p} only={p.espace==='tech'?'tech':null}/></div>
</Frame>}
