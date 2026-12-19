import Logo from './Logo'
export default function Loader({label = 'Chargement…'}: {label?: string}) {
  return <div className="loader" role="status"><Logo size={34} mode="draw" halo="var(--bg)"/><span>{label}</span></div>
}
