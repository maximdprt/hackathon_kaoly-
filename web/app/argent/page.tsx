import {ArrowUpRight,Wallet,FileClock,Megaphone,Target} from 'lucide-react'
import {type Props,scope,siteName} from '@/lib/format'
import PageHero from '@/components/PageHero'
import Tiles from '@/components/admin/Tiles'
import {cashTiles,devisTiles,commercialTiles} from './data'
export const metadata={title:'Argent · Sentinel'}
// Espace Admin : l'argent en jeu, regroupé (Cash, Devis, Commercial). Chaque tuile mène à la page détaillée existante.
const TABS={cash:{label:'Cash',Icon:Wallet,href:'/cash',more:'Ouvrir le cash (non facturé, impayés, garanties, suivi des agents)',load:cashTiles},
devis:{label:'Devis',Icon:FileClock,href:'/devis',more:'Ouvrir tous les devis',load:devisTiles},
commercial:{label:'Commercial',Icon:Megaphone,href:'/commercial',more:'Ouvrir les campagnes commerciales',load:commercialTiles}} as const
type Tab=keyof typeof TABS
export default async function Argent({searchParams}:Props){
const p=await searchParams,s=scope(p),tab:Tab=Object.hasOwn(TABS,p.tab??'')?p.tab as Tab:'cash',t=TABS[tab]
const link=(path:string,extra:Record<string,string>={})=>{const u=new URLSearchParams(extra);if(s)u.set('site',s);const q=u.toString();return path+(q?'?'+q:'')}
const items=await t.load(s)
return <>
<PageHero art="cash" eyebrow="Argent à récupérer" title="Argent" sub={<>Ce qui reste à facturer, à encaisser et à vendre · {siteName(s??'')} · au 1er décembre 2026</>}/>
<div className="flex flex-wrap items-center justify-between gap-3">
<nav className="segments ml-0!" aria-label="Rubriques de l’argent">{(Object.keys(TABS) as Tab[]).map(k=>{const T=TABS[k];return <a key={k} href={link('/argent',{tab:k})} className={'flex items-center gap-2 '+(k===tab?'chosen':'')} aria-current={k===tab?'page':undefined}><T.Icon size={16} aria-hidden/>{T.label}</a>})}</nav>
<a href={link('/')} className="flex items-center gap-1.5 text-sm font-medium"><Target size={16} aria-hidden/>Plan de sauvegarde et décisions du jour<ArrowUpRight size={15} aria-hidden/></a>
</div>
<Tiles items={items}/>
<a href={link(t.href)} className="card flex items-center justify-between gap-3 p-4! font-medium no-underline"><span className="flex items-center gap-2"><t.Icon size={18} aria-hidden/>{t.more}</span><ArrowUpRight size={18} aria-hidden/></a>
</>}
