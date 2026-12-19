'use client'
import {useRouter} from 'next/navigation'
import Dictation from '@/components/Dictation'
import phone from '@/components/phone.module.css'
import s from '@/app/m/m.module.css'
type Row=Record<string,any>
// Réutilise le composant de dictée du CRM (mêmes appels /api/agents/bon et /api/agents/bon/confirm)
export default function Dictate({job,tech,techName,demo,back}:{job:Row,tech:string,techName:string,demo:boolean,back:string}){
const router=useRouter()
return <div className={s.dictation}><div className={phone.screen+' '+phone.flow} style={{borderRadius:0}}><div className={phone.scroll}>
<Dictation job={job} tech={tech} techName={techName} demo={demo} done={()=>router.push(back)} onSent={()=>router.refresh()}/>
</div></div></div>}
