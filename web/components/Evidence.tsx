import type {ReactNode} from 'react'
import {BadgeCheck,Ruler,FlaskConical} from 'lucide-react'

// Étiquette de preuve posée à côté d'un chiffre clé.
// prouve = ligne de base vérifiable dans la base ; mesure = calcul sur les données ; simule = projection / hypothèse.
export type Kind='prouve'|'mesure'|'simule'
const KIND={
prouve:{label:'Prouvé',Icon:BadgeCheck,cls:'bg-[var(--sunken)] text-[var(--ink)] ring-[var(--line)]',
  why:'Ligne de base vérifiable : chaque unité du chiffre correspond à une ligne de la base (facture, intervention, devis), consultable via « Source ».'},
mesure:{label:'Mesuré',Icon:Ruler,cls:'bg-surface text-[var(--slate)] ring-[var(--slate)]/40',
  why:'Calculé sur vos données réelles par une requête reproductible (comptage, moyenne, taux). Rien n’est estimé à la main.'},
simule:{label:'Simulé',Icon:FlaskConical,cls:'bg-surface text-[var(--muted)] ring-transparent outline-dashed outline-1 -outline-offset-1 outline-[var(--faint)]',
  why:'Projection : le résultat dépend d’une hypothèse (taux de récupération, adoption, prix). À valider sur le terrain.'},
} as const

export default function Evidence({kind,note,className=''}:{kind:Kind,note?:ReactNode,className?:string}){
const k=KIND[kind]
return <span className={'group/ev relative inline-flex shrink-0 whitespace-nowrap align-middle '+className}>
<span tabIndex={0} className={'inline-flex cursor-help items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-medium leading-4 ring-1 ring-inset focus-visible:ring-2 focus-visible:ring-[var(--ink)] '+k.cls}>
<k.Icon size={11} strokeWidth={2} aria-hidden/>{k.label}
<span className="sr-only">. {k.why}{note?<> {note}</>:null}</span>
</span>
<span role="tooltip" aria-hidden className="pointer-events-none invisible absolute top-full left-1/2 z-50 mt-2 w-60 -translate-x-1/2 rounded-[var(--radius-sm)] bg-[var(--ink)] px-3 py-2 text-left text-xs font-normal leading-relaxed text-white opacity-0 shadow-lg transition-opacity duration-150 group-hover/ev:visible group-hover/ev:opacity-100 group-focus-within/ev:visible group-focus-within/ev:opacity-100 normal-case tracking-normal whitespace-normal">
<b className="block font-semibold">{k.label}</b>{k.why}{note&&<span className="mt-1 block text-[var(--accent-line)]">{note}</span>}
</span>
</span>}
