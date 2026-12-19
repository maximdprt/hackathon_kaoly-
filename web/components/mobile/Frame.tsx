import Link from 'next/link'
import {ChevronLeft,type LucideIcon} from 'lucide-react'
import Logo from '../Logo'
import s from '@/app/m/m.module.css'
import Remember from './Remember'
import ViewSwitch from './ViewSwitch'
export type Tab={key:string,label:string,Icon:LucideIcon,href:string,badge?:number,center?:boolean}
// Cadre natif de l'app mobile : en-tête compact, zone défilante, barre d'onglets collée à la zone sûre
export default function Frame({title,subtitle,back,initials,profile,tabs,active,children}:{title:string,subtitle?:string,back?:string,initials?:string,profile?:string,tabs?:Tab[],active?:string,children:React.ReactNode}){
return <>
<header className={s.head}><div className={s.headRow}>
{back?<Link href={back} className={s.back} aria-label="Retour"><ChevronLeft size={26}/></Link>:<span className={s.logo} aria-hidden><Logo size={14}/></span>}
<div className={s.headText}><h1>{title}</h1>{subtitle&&<small>{subtitle}</small>}</div>
{(profile?.startsWith('/m/tech/')||profile==='/m/admin')&&<ViewSwitch path={profile}/>}
{initials&&tabs&&<Link href={tabs[tabs.length-1].href} className={s.avatar} aria-label="Mon profil">{initials}</Link>}
</div></header>
<main className={s.body}><div className={s.inner}>{children}</div></main>
{tabs&&<nav className={s.tabs} aria-label="Navigation de l'application">{tabs.map(({key,label,Icon,href,badge,center})=><Link key={key} href={href} className={s.tab+(center?' '+s.tabCenter:'')} aria-current={active===key?'page':undefined} replace>
{center?<span className={s.tabFab}><Icon aria-hidden/></span>:<Icon aria-hidden/>}{label}{badge?<span className={s.badge}>{badge>99?'99+':badge}</span>:null}</Link>)}</nav>}
{profile&&<Remember path={profile}/>}
</>}
