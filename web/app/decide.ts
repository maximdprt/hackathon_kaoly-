'use server'
import {sql} from '@/lib/db'
import {revalidatePath} from 'next/cache'
export async function decide(id:string,status:string,role:string,text?:string){
if(!/^\d+$/.test(id)||!['validee','ignoree','modifier'].includes(status))return false
// Rôle « Admin » (direction + bureau) ; les anciens rôles de démo restent acceptés
const author='demo:'+(['Sandrine','Marion'].includes(role)?role:'Admin')
if(status==='modifier'&&(!text?.trim()||text.length>10000))return false
const rows=status==='modifier'?await sql`update brevane.agent_actions set draft=jsonb_set(coalesce(draft,'{}'::jsonb),'{texte}',to_jsonb(${text!}::text)) where id=${id} and status='en_attente' returning id`:
await sql`update brevane.agent_actions set status=${status},decided_by=${author},decided_at=now() where id=${id} and status='en_attente' returning id`
revalidatePath('/','layout')
return rows.length===1}