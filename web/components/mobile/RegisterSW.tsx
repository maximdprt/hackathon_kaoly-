'use client'
import {useEffect} from 'react'
// Enregistre le service worker (cache des fichiers statiques et page hors ligne)
export default function RegisterSW(){
useEffect(()=>{if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register('/sw.js').catch(()=>{})},[])
return null}
