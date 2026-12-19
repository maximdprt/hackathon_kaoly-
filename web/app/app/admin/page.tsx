import AdminDevice from '@/components/showcase/AdminDevice'
export const metadata={title:'Sentinel · l’espace admin sur téléphone'}
// /app/admin : l'espace admin de l'app montré dans un téléphone 2.5D (?tab=impact|valider|clients|moi)
export default async function AdminShowcase({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams
return <AdminDevice start={p.tab}/>}
