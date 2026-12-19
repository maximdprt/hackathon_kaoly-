import type {Props} from '@/lib/format'
import DevisView from '@/components/money/DevisView'
export const metadata={title:'Devis · Brévane Sentinel'}
export default async function Devis({searchParams}:Props){return <DevisView p={await searchParams}/>}
