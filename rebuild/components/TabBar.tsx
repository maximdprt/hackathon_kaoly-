'use client'
import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {CalendarCheck, Users, BellRing, UserRound} from 'lucide-react'

export default function TabBar({followUps}: {followUps: number}) {
  const p = usePathname()
  const on = (h: string) => (h === '/app' ? p === '/app' || p.startsWith('/app/visite') : p.startsWith(h)) ? 'on' : ''
  return <nav className="tabbar" aria-label="Navigation">
    <Link href="/app" className={on('/app')}><CalendarCheck size={22}/>Tournée</Link>
    <Link href="/app/clients" className={on('/app/clients')}><Users size={22}/>Clients</Link>
    <Link href="/app/relances" className={on('/app/relances')}><BellRing size={22}/>Relances{followUps > 0 && <span className="badge">{followUps}</span>}</Link>
    <Link href="/app/profil" className={on('/app/profil')}><UserRound size={22}/>Profil</Link>
  </nav>
}
