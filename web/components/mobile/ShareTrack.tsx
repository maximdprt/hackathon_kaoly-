'use client'
import {useState} from 'react'
import {Share2,Check} from 'lucide-react'
import s from '@/app/m/m.module.css'
// « Partager le suivi au client » : feuille de partage du téléphone (SMS, WhatsApp…), sinon copie du lien /suivi/[planned_id]
export default function ShareTrack({id,client}:{id:string,client?:string}){
const [copied,setCopied]=useState(false)
async function share(){
const url=location.origin+'/suivi/'+encodeURIComponent(id)
const text='Hello, here is the tracking link for your Brévane visit'+(client?' ('+client+')':'')+': you will see the arrival time and the job summary.'
try{if(navigator.share){await navigator.share({title:'Track your visit',text,url});return}}catch(e){if((e as Error).name==='AbortError')return}
try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2200)}catch{window.prompt('Tracking link to send to the client',url)}}
return <button type="button" className={s.btn+' '+s.full} onClick={share} aria-live="polite">
{copied?<><Check/>Link copied, paste it into a text</>:<><Share2/>Share tracking with client</>}</button>}
