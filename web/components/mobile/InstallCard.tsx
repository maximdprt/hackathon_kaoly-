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
return <section className={s.install+' '+s.enter} aria-label="Install the app">
<img src="/icons/icon-192.png" alt="" width={44} height={44}/>
<div className={s.grow}><b>Install Brévane Sentinel</b>
{ios?<p>Tap <Share size={15} className="inline align-[-2px]" aria-label="Share"/> Share, then “Add to Home Screen”. The app then opens full screen.</p>
:prompt?<><p>An icon on your home screen, opens full screen, same data as the office.</p><button className={s.btnPrimary} onClick={async()=>{prompt.prompt();await prompt.userChoice.catch(()=>null);setPrompt(null);close()}}><Download/>Install</button></>
:<p>In your browser menu, choose “Install app” or “Add to Home Screen”.</p>}
</div>
<button className={s.close} onClick={close} aria-label="Hide"><X size={18}/></button>
</section>}
