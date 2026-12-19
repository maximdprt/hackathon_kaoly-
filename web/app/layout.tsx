import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import './globals.css'
import Shell from '../components/Shell'
import {Suspense} from 'react'
export const metadata={title:'Brévane OS',description:'Interventions, facturation et suivi client'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="fr"><body><Suspense><Shell>{children}</Shell></Suspense></body></html>}
