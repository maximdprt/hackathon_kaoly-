'use client'
import {useEffect,useState} from 'react'
import {Download,Share,X} from 'lucide-react'
import s from '@/app/m/m.module.css'
// Encart « Installer l'application » : invite native sur Android, instructions sur iPhone et iPad
export default function InstallCard(){
const [prompt,setPrompt]=useState<any>(null),[ios,setIos]=useState(false),[hidden,hide]=useState(true)
useEffect(()=>{
const standalone=matchMedia('(display-mode: standalone)').matches||(navigator as any).standalone
if(standalone||localStorage.sentinelInstallHidden)return
const apple=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
setIos(apple);hide(false)
const on=(e:Event)=>{e.preventDefault();setPrompt(e)}
addEventListener('beforeinstallprompt',on);return()=>removeEventListener('beforeinstallprompt',on)},[])
if(hidden)return null
const close=()=>{localStorage.sentinelInstallHidden='1';hide(true)}
return <section className={s.install+' '+s.enter} aria-label="Installer l'application">
<img src="/icons/icon-192.png" alt="" width={44} height={44}/>
<div className={s.grow}><b>Installer Brévane Sentinel</b>
{ios?<p>Touchez <Share size={15} className="inline align-[-2px]" aria-label="Partager"/> Partager, puis « Sur l’écran d’accueil ». L’application s’ouvre ensuite en plein écran.</p>
:prompt?<><p>Une icône sur l’écran d’accueil, ouverture en plein écran, mêmes données que le bureau.</p><button className={s.btnPrimary} onClick={async()=>{prompt.prompt();await prompt.userChoice.catch(()=>null);setPrompt(null);close()}}><Download/>Installer</button></>
:<p>Dans le menu du navigateur, choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>}
</div>
<button className={s.close} onClick={close} aria-label="Masquer"><X size={18}/></button>
</section>}
