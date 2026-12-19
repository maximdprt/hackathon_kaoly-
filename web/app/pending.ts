'use server'
import {sql} from '@/lib/db'
// Nombre de décisions en attente (pastille « À valider » de la navigation), par agence si un filtre est actif
export async function pendingCount(site:string|null){
if(site&&!['idf','lyon'].includes(site))site=null
try{const [r]=await sql`select count(*)::int n from brevane.agent_actions where status='en_attente' and (${site}::text is null or site=${site})`;return Number(r.n)}
catch{return null}}
