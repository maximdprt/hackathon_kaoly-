import {notFound} from 'next/navigation'
import Frame from '@/components/mobile/Frame'
import {techScreen} from '@/components/tech/screen'
import s from '../../m.module.css'
// App technicien : produit principal de Sentinel. Cinq onglets, une main, un camion.
export default async function TechApp({params,searchParams}:{params:Promise<{id:string}>,searchParams:Promise<Record<string,string>>}){
const {id:raw}=await params,id=decodeURIComponent(raw),base='/m/tech/'+encodeURIComponent(id)
const x=await techScreen(id,await searchParams,base);if(!x)notFound()
return <Frame title={x.title} subtitle={x.subtitle} initials={x.initials} tabs={x.tabs} active={x.tab} profile={base}><div className={s.tech}>{x.body}</div></Frame>}
