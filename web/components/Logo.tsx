import {useId} from 'react'

// Boucle en 8 du logo : Paris à gauche (nuit), Lyon à droite (cyan), reliés au centre.
// Deux cercles de rayon 22 (centres 36 et 92) et leurs tangentes issues du croisement (64, 32).
export const LOOP='M64 32L74.71 18.4A22 22 0 1 1 74.71 45.6L53.29 18.4A22 22 0 1 0 53.29 45.6Z'
const LEFT=[[47,12.95],[14,32],[47,51.05]],RIGHT=[[81,12.95],[114,32],[81,51.05]]

type Props={size?:number,site?:string|null,mode?:'static'|'draw'|'busy',className?:string,title?:string,halo?:string}

// site : 'idf' allume la boucle de Paris, 'lyon' celle de Lyon, vide les deux (groupe).
// mode : 'draw' dessine le tracé puis allume les points (chargement), 'busy' fait pulser les points cyan (un agent travaille).
export default function Logo({size=32,site=null,mode='static',className='',title,halo='var(--surface)'}:Props){
  const id=useId().replace(/:/g,''),g='g'+id,l='l'+id,r='r'+id
  const half=(side:'l'|'r')=><>
    <path d={LOOP} fill="none" stroke={`url(#${g})`} strokeWidth="7" strokeLinejoin="round" pathLength={1} className="logo-path" clipPath={`url(#${side==='l'?l:r})`}/>
  </>
  return <svg viewBox="4 4 120 56" width={size*120/56} height={size} role={title?'img':undefined} aria-label={title} aria-hidden={title?undefined:true}
    className={'logo-mark '+mode+(site?' site-'+site:'')+' '+className}>
    <defs>
      <linearGradient id={g} gradientUnits="userSpaceOnUse" x1="10" y1="32" x2="118" y2="32">
        <stop offset="0" stopColor="#0F172A"/><stop offset=".45" stopColor="#3B5470"/><stop offset="1" stopColor="#06B6D4"/>
      </linearGradient>
      <clipPath id={l}><rect x="0" y="0" width="64" height="64"/></clipPath>
      <clipPath id={r}><rect x="64" y="0" width="64" height="64"/></clipPath>
    </defs>
    <g className="logo-l">{half('l')}</g>
    <g className="logo-r">{half('r')}</g>
    {/* le brin « / » passe au-dessus du brin « \ » */}
    <path d="M58.65 38.8L69.35 25.2" stroke={halo} strokeWidth="13" className="logo-over"/>
    <path d="M57 40.9L71 23.1" stroke={`url(#${g})`} strokeWidth="7" className="logo-over"/>
    <g className="logo-l">{LEFT.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5.5" fill="#fff" stroke="#3B5470" strokeWidth="3.5" className="logo-node" style={{'--i':i} as React.CSSProperties}/>)}</g>
    <g className="logo-r">{RIGHT.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="5.5" fill="#fff" stroke={i===1?'#22D3EE':'#06B6D4'} strokeWidth="3.5" className="logo-node ai" style={{'--i':i+3} as React.CSSProperties}/>)}</g>
    {mode==='draw'&&<circle r="3.2" fill="#22D3EE" className="logo-runner"><animateMotion dur="2.4s" repeatCount="indefinite" path={LOOP} begin=".9s"/></circle>}
  </svg>
}
