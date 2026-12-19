import {redirect} from 'next/navigation'
// Ancien espace Direction : fusionné dans l'espace Admin
export default async function Direction({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams
redirect('/m/admin?tab='+(p.tab==='decisions'?'valider':p.tab==='moi'?'moi':'impact'))}
