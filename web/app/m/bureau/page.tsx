import {redirect} from 'next/navigation'
// Ancien espace Bureau : fusionné dans l'espace Admin
export default async function Bureau({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams,tab=p.tab==='clients'||p.tab==='moi'?p.tab:'valider'
redirect('/m/admin?tab='+tab)}
