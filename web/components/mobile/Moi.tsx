import Link from 'next/link'
import {RefreshCw,MonitorSmartphone,Monitor} from 'lucide-react'
import InstallCard from './InstallCard'
import s from '@/app/m/m.module.css'
export default function Moi({name,role}:{name:string,role:string}){
return <div className={s.stack} style={{maxWidth:560}}>
<section className={s.card+' '+s.stack}><span className={s.chips}><span className={s.chip+' '+s.blue}>{role}</span></span><h2 className={s.big}>{name}</h2>
<p className={s.meta}><MonitorSmartphone/>Même base et mêmes boutons que le CRM : ce que vous validez ici est validé partout, au bureau comme sur le terrain.</p></section>
<InstallCard/>
<Link href="/" className={s.btn}><Monitor/>Ouvrir le CRM complet</Link>
<Link href="/m?changer=1" className={s.btn}><RefreshCw/>Changer de profil</Link>
</div>}
