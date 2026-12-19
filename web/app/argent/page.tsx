import {Wallet,FileClock,Megaphone} from 'lucide-react'
import {type Props,scope,siteName} from '@/lib/format'
import PageHero from '@/components/PageHero'
import Run from '@/components/Run'
import CashView from '@/components/money/CashView'
import DevisView from '@/components/money/DevisView'
import CommercialView from '@/components/money/CommercialView'
export const metadata={title:'Revenus à récupérer · Brévane Sentinel'}
// Espace Admin : l'argent en jeu. Les écrans Cash, Devis et Commercial s'affichent ici même, dans leur onglet (?vue=),
// sans renvoi vers une autre page ; leurs filtres et onglets internes restent sur /argent.
const VUES={cash:{label:'Cash',Icon:Wallet,sub:'Non facturé, impayés, garanties'},devis:{label:'Devis',Icon:FileClock,sub:'À envoyer, en attente, sans réponse'},commercial:{label:'Commercial',Icon:Megaphone,sub:'Campagnes préparées par les agents'}} as const
type Vue=keyof typeof VUES
export default async function Argent({searchParams}:Props){
const p=await searchParams,s=scope(p),vue:Vue=Object.hasOwn(VUES,p.vue??'')?p.vue as Vue:'cash'
const link=(v:Vue)=>{const u=new URLSearchParams();if(v!=='cash')u.set('vue',v);if(s)u.set('site',s);const q=u.toString();return '/argent'+(q?'?'+q:'')}
return <>
<PageHero art="cash" eyebrow="Analyse" title="Revenus à récupérer" sub={<>Ce qui reste à facturer, à encaisser et à vendre · {siteName(s??'')} · au 1er décembre 2026</>}>{vue==='cash'&&<Run site={s}/>}</PageHero>
<nav className="money-tabs" aria-label="Rubriques de l’argent">{(Object.keys(VUES) as Vue[]).map(k=>{const V=VUES[k];return <a key={k} href={link(k)} aria-current={k===vue?'page':undefined}><V.Icon aria-hidden/><span><b>{V.label}</b><small>{V.sub}</small></span></a>})}</nav>
{vue==='cash'?<CashView p={p} base="/argent" embedded/>:vue==='devis'?<DevisView p={p} base="/argent" embedded/>:<CommercialView p={p} embedded/>}
</>}
