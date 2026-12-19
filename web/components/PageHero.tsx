import type {ReactNode} from 'react'
import {LayoutDashboard,Store,Refrigerator,Megaphone,Wallet,Bot,Wrench,FilePenLine,PackageSearch,ChefHat,type LucideIcon} from 'lucide-react'

// Pictogramme par module : icônes Lucide (bibliothèque open source, licence ISC), trait 1,75.
// Remplace les anciennes scènes 2.5D générées (public/illustrations/2.5d, plus utilisées ici).
export const ART:Record<string,LucideIcon>={
  cockpit:LayoutDashboard,
  clients:Store,
  machines:Refrigerator,
  commercial:Megaphone,
  cash:Wallet,
  agents:Bot,
  technicien:Wrench,
  contrat:FilePenLine,
  atelier:PackageSearch,
  cuisine:ChefHat,
}
export type Art='cockpit'|'clients'|'machines'|'commercial'|'cash'|'agents'|'technicien'|'contrat'|'atelier'|'cuisine'

// Pastille ronde avec le pictogramme du module. Les agents IA portent le cyan (règle DESIGN.md), le reste l'accent.
export function ArtIcon({art,size='lg',className=''}:{art:Art;size?:'md'|'lg';className?:string}){
  const Icon=ART[art]
  return <span aria-hidden className={'art-icon '+(size==='md'?'art-icon-md ':'')+(art==='agents'?'art-icon-ai ':'')+className}><Icon size={size==='md'?24:32} strokeWidth={1.75}/></span>
}

// Bandeau d'en-tête de page : titre et contexte à gauche, pictogramme du module à droite.
export default function PageHero({art,title,sub,eyebrow,children}:{art:Art;title:ReactNode;sub?:ReactNode;eyebrow?:ReactNode;children?:ReactNode}){
  return <section className="pagehero">
    <div className="pagehero-text">
      {eyebrow&&<span className="pagehero-eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {sub&&<p>{sub}</p>}
      {children&&<div className="pagehero-actions">{children}</div>}
    </div>
    <ArtIcon art={art} className="pagehero-art"/>
  </section>
}

// État vide : pictogramme du module dans une pastille.
export function Empty({art='atelier',title,children}:{art?:Art;title:ReactNode;children?:ReactNode}){
  return <div className="empty-art">
    <ArtIcon art={art} size="md"/>
    <p className="font-medium">{title}</p>
    {children}
  </div>
}
