import {scenario,jobs} from '@/lib/queries/technician'
import {read} from '@/lib/queries'
import {actions} from '@/lib/queries/actions'
import Demo from '@/components/Demo'
export const dynamic='force-dynamic'
export default async function DemoPage(){
const ex=await scenario()
const [team,list,rows]=await Promise.all([read('team','lyon'),jobs(ex.technician_id,ex.day),actions({client:ex.client_id})])
return <Demo team={Array.from(team.filter(t=>t.technician_id===ex.technician_id),t=>({...t}))} example={ex} list={list} rows={rows}/>}