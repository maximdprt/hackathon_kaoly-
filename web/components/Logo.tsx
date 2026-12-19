import {useId} from 'react'
import {TRACES} from './logo-traces'
import {LOGO_SPRITE} from './logo-sprite'

// Boucle en 8 du logo : Paris à gauche (nuit), Lyon à droite (cyan), reliés au centre (64, 32).
// Trois dessins possibles (variant), mêmes comportements : filtre de site, dessin au chargement, pulse quand un agent travaille.
type Node=[number,number,number]
type Variant={vb:[number,number,number,number],loop:string,width:number,halo:[string,number],over:string,left:Node[],right:Node[],stops:[number,string][],dots:boolean,track?:boolean}
export const VARIANTS:Record<1,Variant>={
  // 1 · Deux cercles reliés, six points cerclés (logo.jpeg)
  1:{vb:[4,4,120,56],width:7,
    loop:'M64 32L74.71 18.4A22 22 0 1 1 74.71 45.6L53.29 18.4A22 22 0 1 0 53.29 45.6Z',
    halo:['M58.65 38.8L69.35 25.2',13],over:'M57 40.9L71 23.1',
    left:[[47,12.95,5.5],[14,32,5.5],[47,51.05,5.5]],right:[[81,12.95,5.5],[114,32,5.5],[81,51.05,5.5]],
    stops:[[0,'#0F172A'],[.45,'#3B5470'],[1,'#06B6D4']],dots:false}
}
export type LogoVariant=1|2|3
// Version retenue pour le produit (voir /logos pour comparer)
export const LOGO_VARIANT:LogoVariant=1
export const LOOP=VARIANTS[1].loop
// Moment (0 → 1) où le tracé de la version 1 atteint chaque point : gauche puis droite
const REACH1=[.59,.75,.91,.089,.25,.41]

type Props={size?:number,site?:string|null,mode?:'static'|'draw'|'busy',className?:string,title?:string,halo?:string,variant?:LogoVariant}

// site : 'idf' allume la boucle de Paris, 'lyon' celle de Lyon, vide les deux (groupe).
// mode : 'draw' dessine le tracé puis allume les points (chargement), 'busy' fait pulser les points cyan (un agent travaille).
export default function Logo({size=32,site=null,mode='static',className='',title,halo='var(--surface)',variant=LOGO_VARIANT}:Props){
  const id=useId().replace(/:/g,''),g='g'+id,l='l'+id,r='r'+id
  if(variant!==1)return <Traced variant={variant} size={size} site={site} mode={mode} className={className} title={title} id={id}/>
  const v=VARIANTS[variant],[x,y,w,h]=v.vb
  const half=(clip:string)=><>
    <path d={v.loop} fill="none" stroke={`url(#${g})`} strokeWidth={v.width} strokeLinejoin="round" pathLength={1} className="logo-path" clipPath={`url(#${clip})`}/>
    {v.track&&<path d={v.loop} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" pathLength={1} className="logo-path" clipPath={`url(#${clip})`}/>}
  </>
  const node=([cx,cy,rad]:Node,i:number,ai:boolean,k:number)=>v.dots
    ?<circle key={k} cx={cx} cy={cy} r={rad} fill="#fff" stroke="none" className={'logo-node'+(ai?' ai':'')} style={{'--i':i,'--t':REACH1[i]} as React.CSSProperties}/>
    :<circle key={k} cx={cx} cy={cy} r={rad} fill="#fff" stroke={ai?(i===v.left.length+Math.floor(v.right.length/2)?'#22D3EE':'#06B6D4'):'#3B5470'} strokeWidth={rad*.64} className={'logo-node'+(ai?' ai':'')} style={{'--i':i,'--t':REACH1[i]} as React.CSSProperties}/>
  return <svg viewBox={v.vb.join(' ')} width={size*w/h} height={size} role={title?'img':undefined} aria-label={title} aria-hidden={title?undefined:true}
    className={'logo-mark '+mode+(site?' site-'+site:'')+' '+className}>
    <defs>
      <linearGradient id={g} gradientUnits="userSpaceOnUse" x1={x+4} y1="32" x2={x+w-4} y2="32">
        {v.stops.map(([o,c])=><stop key={o} offset={o} stopColor={c}/>)}
      </linearGradient>
      <clipPath id={l}><rect x="-10" y="-10" width="74" height="84"/></clipPath>
      <clipPath id={r}><rect x="64" y="-10" width="74" height="84"/></clipPath>
    </defs>
    <g className="logo-l">{half(l)}</g>
    <g className="logo-r">{half(r)}</g>
    {/* le brin « / » passe au-dessus du brin « \ » */}
    <path d={v.halo[0]} stroke={halo} strokeWidth={v.halo[1]} className="logo-over"/>
    <path d={v.over} stroke={`url(#${g})`} strokeWidth={v.width} className="logo-over"/>
    {v.track&&<path d={v.over} stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" className="logo-over"/>}
    <g className="logo-l">{v.left.map((n,i)=>node(n,i,false,i))}</g>
    <g className="logo-r">{v.right.map((n,i)=>node(n,i+v.left.length,true,i))}</g>
    {mode==='draw'&&<circle r={3.2} fill="#22D3EE" opacity="0" className="logo-runner"><set attributeName="opacity" to="1" begin="1.9s"/><animateMotion dur="2.4s" repeatCount="indefinite" path={v.loop} begin="1.9s"/></circle>}
  </svg>
}

// Versions 2 et 3 : forme vectorisée depuis l'image de référence (logo-sprite.ts, injectée une fois par page par <LogoSprite/>).
// Mêmes animations que la version 1 : le tracé se dessine le long de la boucle (masque), les points s'allument,
// un point cyan parcourt la boucle ; les points de Lyon pulsent quand un agent travaille.
function Traced({variant,size,site,mode,className,title,id}:{variant:2|3,size:number,site:string|null,mode:string,className:string,title?:string,id:string}){
  const t=TRACES[variant],[,,w,h]=t.vb,mid=w/2,l='l'+id,r='r'+id,m='m'+id,draw=mode==='draw'
  const shape=(clip:string)=><use href={`#sl${variant}-shape`} clipPath={`url(#${clip})`} mask={draw?`url(#${m})`:undefined}/>
  const left=t.nodes.filter(([cx])=>cx<mid),right=t.nodes.filter(([cx])=>cx>=mid)
  const ring=([cx,cy,rad,at]:typeof t.nodes[number],i:number,ai:boolean)=><circle key={i} cx={cx} cy={cy} r={rad*1.3} fill="none" stroke={draw?(ai?'#22D3EE':'#94A3B8'):'transparent'} strokeWidth={rad*.55}
    className={'logo-node'+(ai?' ai':'')+(draw?' logo-flash':'')} style={{'--i':ai?i+left.length:i,'--t':at} as React.CSSProperties}/>
  // Au chargement, les trous des points sont bouchés de la couleur de la bande, puis chaque point blanc apparaît quand le tracé l'atteint
  const points=draw&&<>{t.nodes.map(([cx,cy,rad,,c],i)=><circle key={'c'+i} cx={cx} cy={cy} r={rad*1.12} fill={c}/>)}
    {t.nodes.map(([cx,cy,rad,at],i)=><circle key={'d'+i} cx={cx} cy={cy} r={rad*1.04} fill="#fff" className="logo-node" style={{'--t':at} as React.CSSProperties}/>)}</>
  return <svg viewBox={t.vb.join(' ')} width={size*w/h} height={size} role={title?'img':undefined} aria-label={title} aria-hidden={title?undefined:true}
    className={'logo-mark traced '+mode+(site?' site-'+site:'')+' '+className}>
    <defs>
      <clipPath id={l}><rect x="0" y="0" width={mid} height={h}/></clipPath>
      <clipPath id={r}><rect x={mid} y="0" width={w-mid} height={h}/></clipPath>
      {draw&&<mask id={m} maskUnits="userSpaceOnUse" x="0" y="0" width={w} height={h}><path d={t.center} fill="none" stroke="#fff" strokeWidth={t.band} strokeLinecap="round" strokeLinejoin="round" pathLength={1} className="logo-path"/></mask>}
    </defs>
    {/* coupé en deux moitiés seulement pour le filtre de site (sinon une couture apparaît au croisement) */}
    {site?<><g className="logo-l">{shape(l)}</g><g className="logo-r">{shape(r)}</g></>:<g mask={draw?`url(#${m})`:undefined}><use href={`#sl${variant}-shape`}/>{points}</g>}
    <g className="logo-l">{left.map((n,i)=>ring(n,i,false))}</g>
    <g className="logo-r">{right.map((n,i)=>ring(n,i,true))}</g>
    {draw&&<circle r={t.dot} fill="#22D3EE" opacity="0" className="logo-runner"><set attributeName="opacity" to="1" begin="1.9s"/><animateMotion dur="2.4s" repeatCount="indefinite" path={t.center} begin="1.9s"/></circle>}
  </svg>
}

// Formes des logos 2 et 3, à placer une fois dans la page (layout)
export function LogoSprite(){return <div aria-hidden style={{position:"absolute",width:0,height:0,overflow:"hidden"}} dangerouslySetInnerHTML={{__html:LOGO_SPRITE}}/>}
