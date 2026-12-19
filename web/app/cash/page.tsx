import type {Props} from '@/lib/format'
import CashView from '@/components/money/CashView'
export const metadata={title:'Cash · Sentinel'}
export default async function Cash({searchParams}:Props){return <CashView p={await searchParams}/>}
