import type {Metadata} from 'next'
import s from './m.module.css'
export const metadata:Metadata={title:'Sentinel · mobile'}
// L'app mobile partage la base et les server actions du CRM : toute modification est visible des deux côtés.
export default function MobileLayout({children}:{children:React.ReactNode}){return <div className={s.app} data-mobile-app>{children}</div>}
