import type {Metadata} from 'next'
import type {Props} from '@/lib/format'
import CommercialView from '@/components/money/CommercialView'
export const metadata:Metadata={title:'Sales · Brévane Sentinel'}
export default async function Commercial({searchParams}:Props){return <CommercialView p={await searchParams}/>}
