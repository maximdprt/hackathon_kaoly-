import type {Metadata} from 'next'
import s from '@/components/showcase/showcase.module.css'
export const metadata:Metadata={title:'Sentinel · the technician app'}
// Vitrine plein écran : couvre la barre latérale du CRM (même principe que /m), sans toucher au Shell.
export default function ShowcaseLayout({children}:{children:React.ReactNode}){return <div className={s.page}>{children}</div>}
