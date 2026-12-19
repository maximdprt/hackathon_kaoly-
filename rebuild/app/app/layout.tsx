import Link from 'next/link'
import Logo from '@/components/Logo'
import TabBar from '@/components/TabBar'
import {currentTech} from '@/lib/current'
import {followUps} from '@/lib/tech'

export const dynamic = 'force-dynamic'

export default async function AppLayout({children}: {children: React.ReactNode}) {
  const t = await currentTech()
  const f = await followUps(t.technician_id)
  return <div className="stage">
    <aside className="stage-side">
      <Link href="/" className="row"><Logo size={26} halo="var(--bg)"/><b>Sentinel</b></Link>
      <h1>Ce que voit {t.full_name.split(' ')[0]} sur son téléphone.</h1>
      <p>Planning réel de la semaine du 1<sup>er</sup> décembre 2026, client, machine, contrat, historique et impayés tirés de la base Brévane.</p>
      <ul>
        <li><span className="dot" style={{background: 'var(--brand)'}}/><span><b>Avant de sonner</b> : qui, quelle machine, ce qui est couvert, la pièce à prendre.</span></li>
        <li><span className="dot" style={{background: 'var(--money)'}}/><span><b>Sur place</b> : l'argent dû, les contrôles F-gas en retard, les devis à relancer.</span></li>
        <li><span className="dot" style={{background: 'var(--ok)'}}/><span><b>En partant</b> : bon, facture, garantie et devis prêts en 30 secondes.</span></li>
      </ul>
      <p className="muted" style={{fontSize: 13}}>Changer de technicien : onglet Profil.</p>
      <div className="links"><Link href="/">Accueil</Link><Link href="/admin">Espace direction →</Link></div>
    </aside>
    <div className="phone"><div className="screen">
      <div className="island"/>
      <div className="statusbar"><span>Brévane</span><span>Sentinel</span></div>
      {children}
      <TabBar followUps={f.quotes.length + f.invoices.length}/>
    </div></div>
  </div>
}
