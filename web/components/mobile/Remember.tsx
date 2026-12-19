'use client'
import {useEffect} from 'react'
import {useRouter} from 'next/navigation'
import {getSpace,techHome} from '@/lib/space'
// Mémorise le profil choisi pour rouvrir l'application au bon endroit,
// et garde chaque espace fermé à l'autre : un technicien ne voit pas l'espace Admin, un admin ne voit pas l'app technicien.
export default function Remember({path}:{path:string}){
const router=useRouter()
useEffect(()=>{const v=window.top===window.self?getSpace():null
if(v==='tech'&&path.startsWith('/m/admin')){router.replace(techHome());return}
if(v==='admin'&&path.startsWith('/m/tech/')){router.replace(window.innerWidth<1020?'/m/admin':'/');return}
try{localStorage.sentinelProfile=path;localStorage.role=path.startsWith('/m/admin')?'Admin':localStorage.role}catch{}},[path,router])
return null}
