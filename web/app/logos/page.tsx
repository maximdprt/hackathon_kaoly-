import Logo,{LOGO_VARIANT,type LogoVariant} from '@/components/Logo'
import Replay from './Replay'
export const metadata={title:'Logos · Brévane Sentinel'}
const V:[LogoVariant,string,string,string][]=[
  [1,'Version 1 · Deux cercles','logo.jpeg','Géométrique et aéré, six points cerclés. Propre en grand, un peu fin à 16 px.'],
  [2,'Version 2 · Infini allongé','logo2.jpeg','Tracé directement depuis l’image : courbe fluide, reflets, points de tailles variées.'],
  [3,'Version 3 · Bande épaisse','logo3.jpeg','Vectorisé depuis l’image : ruban épais vrillé, plis et reflets, points blancs dans la matière.'],
]
const Cell=({label,children}:{label:string,children:React.ReactNode})=><div className="grid content-start gap-2"><small>{label}</small><div className="flex min-h-[72px] flex-wrap items-center gap-4 rounded-lg border border-line bg-[#FAFAFA] p-3">{children}</div></div>
export default function Logos(){
  return <>
    <section className="pagehero"><div className="pagehero-text"><span className="pagehero-eyebrow">Identité</span><h1>Trois versions du logo</h1><p>Chaque version est redessinée en SVG et testée dans les vraies situations du produit : barre latérale, filtre Paris / Lyon, favicon, téléphone du technicien, chargement et agent au travail.</p></div></section>
    {V.map(([v,title,src,sub])=><section key={v} className="card stack" id={'v'+v}>
      <div className="row"><div><h2>{title}{v===LOGO_VARIANT&&<span className="badge">En place</span>}</h2><small>{sub}</small></div></div>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Cell label="Image d’origine"><img src={'/illustrations/'+src} alt={'Logo d’origine, '+title} className="h-auto w-full rounded"/></Cell>
          <Cell label={v===1?'Redessiné en SVG':'Tracé en SVG depuis l’image'}><div className="grid w-full place-items-center py-3"><Logo variant={v} size={84} title={title}/></div></Cell>
        </div>
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Cell label="Barre latérale (26 px)"><div className="brand h-auto! p-0!"><Logo variant={v} size={26}/><span className="wordmark">Sentinel<small>Brévane · Paris + Lyon</small></span></div></Cell>
          <Cell label="Filtre de site : Paris · Lyon · Groupe"><div className="flex gap-3">{['idf','lyon',''].map(s=><span key={s} className="segments min-h-0! px-2! py-1.5!"><Logo variant={v} size={18} site={s||null} halo="var(--sunken)"/></span>)}</div></Cell>
          <Cell label="Favicon (16 et 32 px)"><span className="grid size-8 place-items-center rounded-md border border-line bg-surface"><Logo variant={v} size={10}/></span><span className="grid size-12 place-items-center rounded-lg border border-line bg-surface"><Logo variant={v} size={18}/></span><Logo variant={v} size={8}/></Cell>
          <Cell label="Téléphone du technicien (14 px)"><span className="grid size-10 place-items-center rounded-full border border-line bg-surface"><Logo variant={v} size={13}/></span><span className="text-sm"><b>Sentinel</b><br/><small>Ton planning, tes bons</small></span></Cell>
          <Cell label="Un agent travaille (pulse cyan)"><div className="brand h-auto! p-0!"><Logo variant={v} size={26} mode="busy"/><span className="wordmark">Sentinel<small className="working">✦ Un agent travaille…</small></span></div></Cell>
          <Cell label="Écran de chargement"><div className="grid w-full place-items-center"><Replay variant={v}/></div></Cell>
        </div>
      </div>
    </section>)}
  </>
}
