import Phone from '../../components/Phone'
import {Props,scope} from '../../lib/format'
import {read} from '../../lib/queries'
import {scenario} from '../../lib/queries/technician'
import {ArrowLeft} from 'lucide-react'
import Logo from '../../components/Logo'
import s from './page.module.css'
export default async function Tech({searchParams}:Props){
const sc=scope(await searchParams)
const [team,example]=await Promise.all([read('team',sc),scenario()])
return <div className={s.page}>
  <Phone team={Array.from(team,r=>({...r}))} example={example}/>
  <section className={s.aside}>
    <div className={s.brand}><Logo size={24}/>Brévane Sentinel</div>
    <img className={s.art} src="/illustrations/camion-frigorifique.webp" alt="" width={900} height={562} fetchPriority="high"/>
    <h1>Ce que voit Manon dans son camion</h1>
    <p>Elle raconte sa visite au micro, comme à un collègue. L’assistant remplit le bon, repère la garantie fabricant et prépare la facture, que le bureau valide avant tout envoi.</p>
    <a className={s.back} href="/"><ArrowLeft size={18}/>Retour au cockpit</a>
  </section>
</div>}
