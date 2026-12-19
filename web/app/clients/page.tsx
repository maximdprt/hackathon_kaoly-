import {Props,n,scope,siteName,euro} from '@/lib/format'
import {customers} from '@/lib/queries/customers'
import Pager,{pageNumber} from '@/components/Pager'
export default async function Clients({searchParams}:Props){
const p=await searchParams,s=scope(p),rows=await customers(p.q||'',s,p.tag,p.tri,(pageNumber(p)-1)*50)
return <><div><h1>{n(rows[0]?.total)} fiches clients</h1><small>Doublons Paris / Lyon compris</small></div>
<form className="flex flex-wrap gap-2">{s&&<input name="site" type="hidden" value={s}/>}<input type="search" defaultValue={p.q} placeholder="Nom du client" name="q"/><select name="tag" aria-label="Besoin" defaultValue={p.tag}><option value="">Tous les besoins</option><option value="relancer">À relancer</option><option value="gaz">Obligation F-gas</option><option value="convertir">À convertir</option><option value="renouveler">À renouveler</option></select><select name="tri" aria-label="Tri" defaultValue={p.tri}><option value="">Ordre alphabétique</option><option value="retard">Impayés décroissants</option></select><button className="primary">Rechercher</button></form>
<section className="gridlist"><div className="fields"><b>Client</b><b>Agence</b><b>Secteur</b><b>Machines</b><b>Contrat</b><b>Impayés TTC</b></div>
{rows.map(r=><a key={r.client_id} href={'/clients/'+r.client_id+(s?'?site='+s:'')}><div><b className="text-accent">{r.name}</b><br/><small>{r.city}</small></div><span>{siteName(r.site)}</span><span>{r.segment||'Secteur inconnu'}</span><span>{r.machines}<span className="lg:hidden"> machines</span></span><span>{r.tier||'Hors contrat'}</span><b className={+r.late>0?'text-loss':''}>{euro(r.late)}</b></a>)}
{!rows.length&&<p className="p-4">Aucun client trouvé.</p>}</section><Pager p={p} total={rows[0]?.total}/></>}