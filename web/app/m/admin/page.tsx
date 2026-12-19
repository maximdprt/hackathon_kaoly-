import {TrendingUp,ListChecks,Users,UserRound} from 'lucide-react'
import Frame,{type Tab} from '@/components/mobile/Frame'
import ActionStack from '@/components/mobile/ActionStack'
import Clients from '@/components/mobile/Clients'
import Moi from '@/components/mobile/Moi'
import ImpactView from '@/components/Impact'
import {actions,agentCounts} from '@/lib/queries/actions'
import {plan} from '@/lib/queries/dashboard'
import {impact} from '@/lib/queries/impact'
// Espace Admin mobile : direction + bureau réunis (Impact, À valider, Clients, Moi)
export default async function Admin({searchParams}:{searchParams:Promise<Record<string,string>>}){
const p=await searchParams,tab=['impact','valider','clients','moi'].includes(p.tab)?p.tab:'impact'
const agent=p.agent&&/^[a-z_]+$/.test(p.agent)?p.agent:null,all='tout' in p
const r=await plan(null)
const url=(t:string)=>'/m/admin?tab='+t
const tabs:Tab[]=[{key:'impact',label:'Impact',Icon:TrendingUp,href:url('impact')},{key:'valider',label:'To approve',Icon:ListChecks,href:url('valider'),badge:r.pending},{key:'clients',label:'Clients',Icon:Users,href:url('clients')},{key:'moi',label:'Me',Icon:UserRound,href:url('moi')}]
let body:React.ReactNode
if(tab==='impact')body=<ImpactView d={await impact(null)} compact/>
else if(tab==='valider'){const [queue,counts]=await Promise.all([actions({status:'en_attente',priority:true,agent,limit:all?20:5}),agentCounts(null)])
body=<ActionStack items={queue} total={r.pending} base={url('valider')} agent={agent} counts={counts} more={all?null:url('valider')+(agent?'&agent='+agent:'')+'&tout'}/>}
else if(tab==='clients')body=<Clients base={url('clients')} q={p.q||''} id={p.client}/>
else body=<Moi name="Admin" role="Management and office · Paris and Lyon"/>
const titles:Record<string,string>={impact:'Impact',valider:'To approve',clients:'Clients',moi:'My profile'}
return <Frame title={titles[tab]} subtitle={tab==='valider'?'Admin · nothing goes out without you':'Admin · Management and office'} initials="AD" tabs={tabs} active={tab} profile="/m/admin">{body}</Frame>}
