import type {Metadata,Viewport} from 'next'
import s from './m.module.css'
export const metadata:Metadata={title:'Sentinel · mobile'}
// Barre d'état du téléphone : même blanc que l'en-tête (--surface de DESIGN.md)
export const viewport:Viewport={themeColor:'#F5F7F9'}
// L'app mobile partage la base et les server actions du CRM : toute modification est visible des deux côtés.
export default function MobileLayout({children}:{children:React.ReactNode}){return <div className={s.app} data-mobile-app>{children}</div>}
