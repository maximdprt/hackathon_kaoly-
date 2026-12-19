'use client'
import {useEffect,useState} from 'react'
export function useAgent(route:string){
const [ok,set]=useState(false)
useEffect(()=>{const paths=process.env.AGENT_ROUTES?.split(',')||[]
if(paths.includes(route)&&paths.includes('health'))fetch('/api/agents/health').then(r=>r.json()).then(r=>set(!!r.ok)).catch(()=>set(false))},[route])
return ok}
export async function post(route:string,body:FormData|object){
// Signale au logo de la barre latérale qu'un agent travaille
dispatchEvent(new Event('agent-start'))
try{
const r=await fetch('/api/agents/'+route,{method:'POST',...(body instanceof FormData?{body}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
const data=await r.json()
if(!r.ok)throw Error(data.message||data.error||'Demande impossible. Réessaie.')
return data}finally{dispatchEvent(new Event('agent-end'))}}