import {useId} from 'react'

// Boucle en 8 du logo : Paris à gauche (nuit), Lyon à droite (cyan), reliés au centre (64, 32).
// Trois dessins possibles (variant), mêmes comportements : filtre de site, dessin au chargement, pulse quand un agent travaille.
type Node=[number,number,number]
type Variant={vb:[number,number,number,number],loop:string,width:number,halo:[string,number],over:string,left:Node[],right:Node[],stops:[number,string][],dots:boolean,track?:boolean}
export const VARIANTS:Record<1|2|3,Variant>={
  // 1 · Deux cercles reliés, six points cerclés (logo.jpeg)
  1:{vb:[4,4,120,56],width:7,
    loop:'M64 32L74.71 18.4A22 22 0 1 1 74.71 45.6L53.29 18.4A22 22 0 1 0 53.29 45.6Z',
    halo:['M58.65 38.8L69.35 25.2',13],over:'M57 40.9L71 23.1',
    left:[[47,12.95,5.5],[14,32,5.5],[47,51.05,5.5]],right:[[81,12.95,5.5],[114,32,5.5],[81,51.05,5.5]],
    stops:[[0,'#0F172A'],[.45,'#3B5470'],[1,'#06B6D4']],dots:false},
  // 2 · Infini allongé, piste blanche intérieure, dix points de tailles variées (logo2.jpeg)
  2:{vb:[0,4,128,56],width:7,track:true,
    loop:'M64 32C76 18 88 10 102 10C114 10 122 20 122 32C122 44 114 54 102 54C88 54 76 46 64 32C52 18 40 10 26 10C14 10 6 20 6 32C6 44 14 54 26 54C40 54 52 46 64 32Z',
    halo:['M59.5 37.25L68.5 26.75',13],over:'M57.4 39.7L70.6 24.3',
    left:[[28.09,10.06,4.6],[43.87,14.68,3.4],[6,32,5.2],[30.14,53.76,4.2],[43.87,49.32,4.8]],
    right:[[99.91,10.06,4.6],[84.13,14.68,4.8],[122,32,5.2],[97.86,53.76,4.2],[84.13,49.32,3.4]],
    stops:[[0,'#111827'],[.42,'#1E293B'],[.6,'#0E7490'],[1,'#22D3EE']],dots:false},
  // 3 · Bande épaisse, petits jours au centre, points blancs dans la matière (logo3.jpeg)
  3:{vb:[8,4,112,56],width:14,
    loop:'M64 32L80.43 18.21A18 18 0 1 1 80.43 45.79L47.57 18.21A18 18 0 1 0 47.57 45.79Z',
    halo:['M57.43 37.52L70.57 26.48',20],over:'M54.14 40.27L73.86 23.73',
    left:[[45,16.41,3.6],[18,32,3.6],[45,47.59,3.6]],right:[[83,16.41,3.6],[110,32,3.6],[83,47.59,3.6]],
    stops:[[0,'#111827'],[.4,'#1E293B'],[.62,'#0891B2'],[1,'#22D3EE']],dots:true},
}
export type LogoVariant=keyof typeof VARIANTS
// Version retenue pour le produit (voir /logos pour comparer)
export const LOGO_VARIANT:LogoVariant=1
export const LOOP=VARIANTS[1].loop

type Props={size?:number,site?:string|null,mode?:'static'|'draw'|'busy',className?:string,title?:string,halo?:string,variant?:LogoVariant}

// site : 'idf' allume la boucle de Paris, 'lyon' celle de Lyon, vide les deux (groupe).
// mode : 'draw' dessine le tracé puis allume les points (chargement), 'busy' fait pulser les points cyan (un agent travaille).
export default function Logo({size=32,site=null,mode='static',className='',title,halo='var(--surface)',variant=LOGO_VARIANT}:Props){
  const v=VARIANTS[variant],[x,y,w,h]=v.vb
  const id=useId().replace(/:/g,''),g='g'+id,l='l'+id,r='r'+id
  const half=(clip:string)=><>
    <path d={v.loop} fill="none" stroke={`url(#${g})`} strokeWidth={v.width} strokeLinejoin="round" pathLength={1} className="logo-path" clipPath={`url(#${clip})`}/>
    {v.track&&<path d={v.loop} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.1" pathLength={1} className="logo-path" clipPath={`url(#${clip})`}/>}
  </>
  const node=([cx,cy,rad]:Node,i:number,ai:boolean,k:number)=>v.dots
    ?<circle key={k} cx={cx} cy={cy} r={rad} fill="#fff" stroke="none" className={'logo-node'+(ai?' ai':'')} style={{'--i':i} as React.CSSProperties}/>
    :<circle key={k} cx={cx} cy={cy} r={rad} fill="#fff" stroke={ai?(i===v.left.length+Math.floor(v.right.length/2)?'#22D3EE':'#06B6D4'):(variant===2?'#1E293B':'#3B5470')} strokeWidth={rad*.64} className={'logo-node'+(ai?' ai':'')} style={{'--i':i} as React.CSSProperties}/>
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
    {mode==='draw'&&<circle r={variant===3?3.6:3.2} fill="#22D3EE" className="logo-runner"><animateMotion dur="2.4s" repeatCount="indefinite" path={v.loop} begin=".9s"/></circle>}
  </svg>
}
