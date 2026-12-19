import './globals.css'
import type {Metadata, Viewport} from 'next'
import {LogoSprite} from '@/components/Logo'

export const metadata: Metadata = {
  title: 'Sentinel — le copilote des techniciens Brévane',
  description: "L'application terrain des techniciens frigoristes de Brévane, et l'espace direction qui mesure ce qu'elle rapporte.",
  icons: {apple: '/icons/apple-touch-icon.png'},
}
export const viewport: Viewport = {themeColor: '#0B1820', width: 'device-width', initialScale: 1}

export default function RootLayout({children}: {children: React.ReactNode}) {
  return <html lang="fr"><body><LogoSprite/>{children}</body></html>
}
