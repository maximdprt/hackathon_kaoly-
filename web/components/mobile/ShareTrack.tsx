'use client'
import {useState} from 'react'
import {Share2,Check} from 'lucide-react'
import s from '@/app/m/m.module.css'
// « Partager le suivi au client » : feuille de partage du téléphone (SMS, WhatsApp…), sinon copie du lien /suivi/[planned_id]
export default function ShareTrack({id,client}:{id:string,client?:string}){
const [copied,setCopied]=useState(false)
async function share(){
const url=location.origin+'/suivi/'+encodeURIComponent(id)
const text='Bonjour, voici le suivi de votre intervention Brévane'+(client?' ('+client+')':'')+' : vous verrez l’heure d’arrivée et le compte rendu.'
try{if(navigator.share){await navigator.share({title:'Suivi de votre intervention',text,url});return}}catch(e){if((e as Error).name==='AbortError')return}
try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2200)}catch{window.prompt('Lien de suivi à envoyer au client',url)}}
return <button type="button" className={s.btn+' '+s.full} onClick={share} aria-live="polite">
{copied?<><Check/>Lien copié, collez-le dans un SMS</>:<><Share2/>Partager le suivi au client</>}</button>}
