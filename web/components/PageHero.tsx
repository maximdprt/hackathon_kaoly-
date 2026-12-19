import type {ReactNode} from 'react'

// Illustrations 2.5D (isométriques) par module, dans public/illustrations/2.5d.
export const ART={
  cockpit:['/illustrations/2.5d/cockpit.webp',900,476],
  clients:['/illustrations/2.5d/clients.webp',790,635],
  machines:['/illustrations/2.5d/machines.webp',746,632],
  commercial:['/illustrations/2.5d/commercial.webp',900,739],
  cash:['/illustrations/2.5d/cash.svg',688,463],
  agents:['/illustrations/2.5d/agents.svg',727,468],
  technicien:['/illustrations/2.5d/technicien.webp',874,510],
  contrat:['/illustrations/2.5d/contrat.svg',703,444],
  atelier:['/illustrations/2.5d/atelier.webp',504,607],
  cuisine:['/illustrations/2.5d/cuisine.webp',489,607],
} as const
export type Art=keyof typeof ART

// Bandeau d'en-tête de page : titre et contexte à gauche, illustration 2.5D à droite.
export default function PageHero({art,title,sub,eyebrow,children}:{art:Art;title:ReactNode;sub?:ReactNode;eyebrow?:ReactNode;children?:ReactNode}){
  const [src,w,h]=ART[art]
  return <section className="pagehero">
    <div className="pagehero-text">
      {eyebrow&&<span className="pagehero-eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {sub&&<p>{sub}</p>}
      {children&&<div className="pagehero-actions">{children}</div>}
    </div>
    <img src={src} alt="" width={w} height={h} fetchPriority="high" className="pagehero-art"/>
  </section>
}

// État vide illustré.
export function Empty({art='atelier',title,children}:{art?:Art;title:ReactNode;children?:ReactNode}){
  const [src,w,h]=ART[art]
  return <div className="empty-art">
    <img src={src} alt="" width={w} height={h} loading="lazy"/>
    <p className="font-medium">{title}</p>
    {children}
  </div>
}
