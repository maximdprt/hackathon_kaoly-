import Logo,{LOGO_VARIANT,type LogoVariant} from '@/components/Logo'
import Replay from './Replay'
export const metadata={title:'Logos · Brévane Sentinel'}
const V:[LogoVariant,string,string,string][]=[
  [1,'Version 1 · Two circles','logo.jpeg','Geometric and airy, six circled dots. Clean when large, a bit thin at 16 px.'],
  [2,'Version 2 · Stretched infinity','logo2.jpeg','Traced directly from the image: fluid curve, highlights, dots of varying sizes.'],
  [3,'Version 3 · Thick band','logo3.jpeg','Vectorised from the image: thick twisted ribbon, folds and highlights, white dots in the material.'],
]
const Cell=({label,children}:{label:string,children:React.ReactNode})=><div className="grid content-start gap-2"><small>{label}</small><div className="flex min-h-[72px] flex-wrap items-center gap-4 rounded-lg border border-line bg-[#FAFAFA] p-3">{children}</div></div>
export default function Logos(){
  return <>
    <section className="pagehero"><div className="pagehero-text"><span className="pagehero-eyebrow">Identity</span><h1>Three logo versions</h1><p>Each version is redrawn in SVG and tested in real product situations: sidebar, Paris / Lyon filter, favicon, technician phone, loading and agent at work.</p></div></section>
    {V.map(([v,title,src,sub])=><section key={v} className="card stack" id={'v'+v}>
      <div className="row"><div><h2>{title}{v===LOGO_VARIANT&&<span className="badge">In use</span>}</h2><small>{sub}</small></div></div>
      <div className="grid gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Cell label="Original image"><img src={'/illustrations/'+src} alt={'Original logo, '+title} className="h-auto w-full rounded"/></Cell>
          <Cell label={v===1?'Redrawn in SVG':'Traced in SVG from the image'}><div className="grid w-full place-items-center py-3"><Logo variant={v} size={84} title={title}/></div></Cell>
        </div>
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Cell label="Sidebar (26 px)"><div className="brand h-auto! p-0!"><Logo variant={v} size={26}/><span className="wordmark">Sentinel<small>Brévane · Paris + Lyon</small></span></div></Cell>
          <Cell label="Site filter: Paris · Lyon · Group"><div className="flex gap-3">{['idf','lyon',''].map(s=><span key={s} className="segments min-h-0! px-2! py-1.5!"><Logo variant={v} size={18} site={s||null} halo="var(--sunken)"/></span>)}</div></Cell>
          <Cell label="Favicon (16 and 32 px)"><span className="grid size-8 place-items-center rounded-md border border-line bg-surface"><Logo variant={v} size={10}/></span><span className="grid size-12 place-items-center rounded-lg border border-line bg-surface"><Logo variant={v} size={18}/></span><Logo variant={v} size={8}/></Cell>
          <Cell label="Technician phone (14 px)"><span className="grid size-10 place-items-center rounded-full border border-line bg-surface"><Logo variant={v} size={13}/></span><span className="text-sm"><b>Sentinel</b><br/><small>Your schedule, your work orders</small></span></Cell>
          <Cell label="An agent is working (cyan pulse)"><div className="brand h-auto! p-0!"><Logo variant={v} size={26} mode="busy"/><span className="wordmark">Sentinel<small className="working">✦ An agent is working…</small></span></div></Cell>
          <Cell label="Loading screen"><div className="grid w-full place-items-center"><Replay variant={v}/></div></Cell>
        </div>
      </div>
    </section>)}
  </>
}
