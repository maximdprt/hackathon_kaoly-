import Logo from '@/components/Logo'
// Chargement : le logo se dessine, un point parcourt la boucle (signature de marque)
export default function Loading(){return <div role="status" className="boot"><Logo size={56} mode="draw"/><div className="sheen" aria-hidden/><span>Chargement des données…</span></div>}
