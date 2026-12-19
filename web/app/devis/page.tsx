import type {Props} from '@/lib/format'
import DevisView from '@/components/money/DevisView'
export const metadata={title:'Quotes · Brévane Sentinel'}
export default async function Devis({searchParams}:Props){return <DevisView p={await searchParams}/>}
