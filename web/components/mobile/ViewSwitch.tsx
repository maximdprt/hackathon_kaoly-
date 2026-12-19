'use client'
import {useEffect,useState} from 'react'
import {Box,Maximize2} from 'lucide-react'
import {setView,phoneUrl} from '@/lib/space'
import s from '@/app/m/m.module.css'
// Bascule « 2.5D | Complète » dans l'app en plein écran (espace admin ou technicien, même écran de part et d'autre).
// Masquée quand l'app est déjà affichée dans le téléphone 2.5D (iframe).
export default function ViewSwitch({path}:{path:string}){
const [top,setTop]=useState(false)
useEffect(()=>{setTop(window.top===window.self)},[])
if(!top)return null
const space=path.startsWith('/m/admin')?'admin':'tech'
return <div className={s.viewSwitch} role="group" aria-label="Phone view">
<button type="button" onClick={()=>{setView('25d');location.href=phoneUrl(space,'25d',location.pathname+location.search)}} title="Show the app in a 2.5D phone"><Box aria-hidden/><span>2.5D</span></button>
<button type="button" aria-pressed="true" title="Full app in the browser"><Maximize2 aria-hidden/><span>Full</span></button>
</div>}
