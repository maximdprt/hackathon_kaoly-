'use client'
import {useEffect} from 'react'
import {useRouter} from 'next/navigation'
import {getSpace,techHome,adminHome} from '@/lib/space'
// Mémorise le profil choisi pour rouvrir l'application au bon endroit, et garde chaque espace fermé à l'autre.
// Dans le téléphone 2.5D (iframe d'une vitrine), on ne mémorise rien et on ne redirige pas : la vitrine décide.
export default function Remember({path}:{path:string}){
const router=useRouter()
useEffect(()=>{if(window.top!==window.self)return
const v=getSpace()
if(v==='tech'&&path.startsWith('/m/admin')){router.replace(techHome());return}
if(v==='admin'&&path.startsWith('/m/tech/')){router.replace(adminHome());return}
try{localStorage.sentinelProfile=path.startsWith('/m/tech/')?path:(localStorage.sentinelProfile||path)}catch{}},[path,router])
return null}
