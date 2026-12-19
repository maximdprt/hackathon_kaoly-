import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/bricolage-grotesque/index.css'
import './globals.css'
import Shell from '../components/Shell'
import {LogoSprite} from '../components/Logo'
import RegisterSW from '../components/mobile/RegisterSW'
import {Suspense} from 'react'
import type {Metadata,Viewport} from 'next'
export const metadata:Metadata={title:'Brévane Sentinel',description:'Chaque intervention finit en facture : le technicien dicte, les agents préparent, le bureau valide.',applicationName:'Brévane Sentinel',
appleWebApp:{capable:true,title:'Brévane',statusBarStyle:'default'},
icons:{apple:'/icons/apple-touch-icon.png'}}
export const viewport:Viewport={themeColor:'#FFFFFF',width:'device-width',initialScale:1,viewportFit:'cover'}
export default function Layout({children}:{children:React.ReactNode}){return <html lang="fr"><body><LogoSprite/><Suspense><Shell>{children}</Shell></Suspense><RegisterSW/></body></html>}
