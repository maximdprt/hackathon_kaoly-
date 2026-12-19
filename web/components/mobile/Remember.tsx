'use client'
import {useEffect} from 'react'
// Mémorise le profil choisi pour rouvrir l'application au bon endroit
export default function Remember({path}:{path:string}){
useEffect(()=>{try{localStorage.sentinelProfile=path;localStorage.role=path.startsWith('/m/bureau')?'Sandrine':path.startsWith('/m/direction')?'Marion':localStorage.role}catch{}},[path])
return null}
