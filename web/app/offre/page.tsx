import {Props,scope} from '@/lib/format'
import {volumes} from '@/lib/queries/offer'
import {indicators,potential} from '@/lib/queries/dashboard'
import Offer from '@/components/Offer'
import Proof from '@/components/Proof'
export default async function Page({searchParams}:Props){
const s=scope(await searchParams),[[v],all]=await Promise.all([volumes(s),indicators()])
return <><Offer team={v.team} visits={v.visits} reminders={v.reminders} potential={potential(all[s||'groupe'])}/><Proof keys={['unbilled','due','gas']}/></>}
