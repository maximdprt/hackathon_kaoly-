import '@fontsource/ibm-plex-sans/latin-400.css'
import '@fontsource/ibm-plex-sans/latin-500.css'
import '@fontsource/ibm-plex-sans/latin-600.css'
import './globals.css'
import Shell from '../components/Shell'
import {LogoSprite} from '../components/Logo'
import RegisterSW from '../components/mobile/RegisterSW'
import {Suspense} from 'react'
import type {Metadata,Viewport} from 'next'
export const metadata:Metadata={title:'Sentinel',description:'Interventions, facturation et suivi client',applicationName:'Sentinel',
appleWebApp:{capable:true,title:'Sentinel',statusBarStyle:'default'},
icons:{apple:'/icons/apple-touch-icon.png'}}
export const viewport:Viewport={themeColor:'#1f5f99',width:'device-width',initialScale:1,viewportFit:'cover'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="fr"><body><LogoSprite/><Suspense><Shell>{children}</Shell></Suspense><RegisterSW/></body></html>}
