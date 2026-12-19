import type {Metadata,Viewport} from 'next'
import s from './suivi.module.css'
export const metadata:Metadata={title:'Suivi de votre intervention · Brévane',robots:{index:false,follow:false}}
export const viewport:Viewport={themeColor:'#FFFFFF'}
// Page publique envoyée par SMS au client : couvre le menu du CRM (même principe que /m).
export default function SuiviLayout({children}:{children:React.ReactNode}){return <div className={s.app}>{children}</div>}
