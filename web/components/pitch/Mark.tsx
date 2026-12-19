import Logo from '../Logo'
import s from './pitch.module.css'
// Marque du deck : logo, BRÉVANE en capitales, « Sentinel » (la V2 de Brévane) en petit en bas à droite.
export default function Mark({big=false}:{big?:boolean}){
  return <span className={s.mark+(big?' '+s.markBig:'')}><Logo size={big?150:44}/><span className={s.markWord}><b>BRÉVANE</b><small>Sentinel</small></span></span>
}
