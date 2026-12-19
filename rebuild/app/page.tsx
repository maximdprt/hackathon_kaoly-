import Link from 'next/link'
import Logo from '@/components/Logo'
import {Smartphone, BarChart3} from 'lucide-react'

export default function Home() {
  return <main className="home"><div className="home-in fade-in">
    <div className="row"><Logo size={30} mode="draw" halo="var(--night)"/><b style={{fontSize: 18}}>Sentinel</b></div>
    <h1>Le téléphone du technicien devient le meilleur commercial de Brévane.</h1>
    <p className="lead">Un technicien frigoriste n'a jamais de PC. Sentinel lui donne, sur son téléphone, tout ce qu'il faut savoir avant de sonner chez le client, et fait le reste à sa place : bon d'intervention, facture, garantie fabricant, devis et relances.</p>
    <div className="home-grid">
      <Link href="/app" className="home-card"><Smartphone size={22} color="#22D3EE"/><h2>Application technicien</h2><p>La tournée du jour, le brief de chaque visite, la clôture en 30 secondes. Sur les vraies données de Brévane.</p><div className="go">Ouvrir l'app →</div></Link>
      <Link href="/admin" className="home-card"><BarChart3 size={22} color="#22D3EE"/><h2>Espace direction</h2><p>Ce que l'outil rapporte à Brévane, en euros, avec le calcul derrière chaque chiffre. Sans supprimer un seul poste.</p><div className="go">Voir les chiffres →</div></Link>
    </div>
    <p className="home-foot">Kaoly Hackathon · Paris · 19/12/2026 · équipe sentinel · données de la data room Brévane au 01/12/2026</p>
  </div></main>
}
