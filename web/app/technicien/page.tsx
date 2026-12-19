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
    <h1>What Manon sees in her van</h1>
    <p>She describes her visit into the mic, as she would to a colleague. The assistant fills in the work order, spots the manufacturer warranty and prepares the invoice, which the office approves before anything is sent.</p>
    <a className={s.back} href="/"><ArrowLeft size={18}/>Back to the cockpit</a>
  </section>
</div>}
