import {ArrowUpRight,Wallet,FileClock,Megaphone} from 'lucide-react'
import {type Props,scope,siteName} from '@/lib/format'
import PageHero from '@/components/PageHero'
import Tiles from '@/components/admin/Tiles'
import {cashTiles,devisTiles,commercialTiles} from './data'
export const metadata={title:'Analyse · Sentinel'}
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
<PageHero art="cash" eyebrow="Analyse" title="Argent en jeu" sub={siteName(s??'')}/>
<div className="flex flex-wrap items-center justify-between gap-3">
<nav className="segments ml-0!" aria-label="Rubriques de l’argent">{(Object.keys(TABS) as Tab[]).map(k=>{const T=TABS[k];return <a key={k} href={link('/argent',{tab:k})} className={'flex items-center gap-2 '+(k===tab?'chosen':'')} aria-current={k===tab?'page':undefined}><T.Icon size={16} aria-hidden/>{T.label}</a>})}</nav>
</div>
<Tiles items={items}/>
<a href={link(t.href)} className="card flex items-center justify-between gap-3 p-4! font-medium no-underline"><span className="flex items-center gap-2"><t.Icon size={18} aria-hidden/>{t.more}</span><ArrowUpRight size={18} aria-hidden/></a>
</>}
