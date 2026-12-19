import Phone from '../../components/Phone'
import {Props,scope} from '../../lib/format'
import {read} from '../../lib/queries'
import {scenario} from '../../lib/queries/technician'
export default async function Tech({searchParams}:Props){
const s=scope(await searchParams)
const [team,example]=await Promise.all([read('team',s),scenario()])
return <main className="tech"><Phone team={Array.from(team,r=>({...r}))} example={example}/><div className="stack intro"><div className="brand">Brévane <span>OS</span></div><h1>Dans le camion</h1><p>Le technicien raconte sa visite. Le bureau reçoit un bon relu, les pièces à réclamer et la facture à vérifier.</p><a href="/">← Retour au cockpit</a></div></main>}