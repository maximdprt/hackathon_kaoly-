'use client'
import {useEffect,useState} from 'react'
import {Headphones,Square} from 'lucide-react'
import {brief} from '@/app/brief'

// « Écouter mon brief » : résumé construit côté serveur, lu par la synthèse vocale du navigateur (voix fr-FR).
export default function BriefAudio({id}:{id:string}){
const [state,set]=useState<'idle'|'loading'|'speaking'|'error'>('idle'),[text,setText]=useState('')
useEffect(()=>()=>{if(typeof window!=='undefined')window.speechSynthesis?.cancel()},[])
useEffect(()=>{setText('');set('idle');window.speechSynthesis?.cancel()},[id])
async function play(){
if(state==='speaking'){window.speechSynthesis.cancel();set('idle');return}
set('loading')
try{const t=text||await brief(id);setText(t)
if(!t){set('error');return}
const synth=window.speechSynthesis
if(!synth){set('error');return}
synth.cancel()
const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';u.rate=1.02
const voice=synth.getVoices().find(v=>v.lang==='fr-FR')||synth.getVoices().find(v=>v.lang.startsWith('fr'))
if(voice)u.voice=voice
u.onend=()=>set('idle');u.onerror=()=>set('idle')
synth.speak(u);set('speaking')}
catch{set('error')}}
const speaking=state==='speaking'
return <div style={{display:'grid',gap:8}}>
<button type="button" onClick={play} disabled={state==='loading'} aria-pressed={speaking}
style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,width:'100%',minHeight:48,borderRadius:'var(--radius-sm)',border:'1px solid var(--line)',background:speaking?'var(--sunken)':'var(--surface)',color:'var(--ink)',fontSize:16,fontWeight:500,cursor:'pointer'}}>
{speaking?<Square size={18} aria-hidden/>:<Headphones size={20} aria-hidden/>}
{state==='loading'?'Préparation du brief…':speaking?'Arrêter la lecture':'Écouter mon brief'}
</button>
{state==='error'&&<p role="alert" style={{fontSize:14,color:'var(--loss)'}}>Brief indisponible sur cet appareil.</p>}
{text&&<details style={{fontSize:14,color:'var(--muted)'}}><summary style={{cursor:'pointer'}}>Lire le texte du brief</summary><p style={{marginTop:6,lineHeight:1.5}}>{text}</p></details>}
</div>}
