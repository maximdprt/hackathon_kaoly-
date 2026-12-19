import Logo from '@/components/Logo'
import s from './m.module.css'
// Squelette de chargement natif (évite d'afficher le shell du CRM pendant la navigation)
export default function Loading(){return <div className={s.app} aria-busy="true"><header className={s.head}><div className={s.headRow}><span className={s.logo}><Logo size={22} mode="draw"/></span><div className={s.headText}><span className="block h-4 w-40 rounded bg-[var(--sunken)]"/></div></div></header>
<main className={s.body}><div className={s.inner+' '+s.stack}>{[0,1,2].map(i=><div key={i} className={s.card} style={{height:104}}><span className="block h-4 w-2/3 rounded bg-[var(--sunken)]"/><span className="mt-3 block h-3 w-1/2 rounded bg-[var(--sunken)]"/></div>)}</div></main></div>}
