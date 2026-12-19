import 'server-only'
import {ReceiptText,Mail,ShieldCheck,Leaf,Send,Hourglass,Timer,FileText,RefreshCw,FilePenLine,CalendarClock} from 'lucide-react'
import {n,large as big} from '@/lib/format'
const large=(v:unknown)=>big(Math.round(Number(v)))
import {indicators} from '@/lib/queries/dashboard'
import {summary,delay} from '@/lib/queries/devis'
import {campaigns} from '@/lib/queries/commercial'
import type {Tile} from '@/components/admin/Tiles'
// Data for the money tabs (Cash, Quotes, Sales): only queries already used by the detail pages.
const q=(s:string|null)=>(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const pl=(v:number,one:string,many:string)=>n(v)+' '+(v>1?many:one)

export async function cashTiles(s:string|null):Promise<Tile[]>{
const [all,c]=await Promise.all([indicators(),campaigns(s)]),d=all[s||'groupe'],u=q(s)
return [
{href:u('/cash?tab=facturation'),Icon:ReceiptText,title:'Unbilled jobs',value:large(d.unbilled_estimated_eur),unit:'excl. VAT',sub:pl(+d.unbilled_count,'billable visit without an invoice','billable visits without an invoice'),kind:'mesure',tone:'loss',src:['unbilled']},
{href:u('/cash?tab=relances'),Icon:Mail,title:'Overdue invoices',value:large(d.overdue_ttc),unit:'incl. VAT',sub:pl(+d.overdue_count,'overdue invoice','overdue invoices')+' unpaid',kind:'prouve',tone:'loss',src:['overdue']},
{href:u('/cash?tab=garanties'),Icon:ShieldCheck,title:'Warranties to claim',value:large(d.warranty_eur),unit:'excl. VAT',sub:pl(+d.still_open,'part still within the deadline','parts still within the deadline'),kind:'mesure',src:['warranty']},
{href:u('/commercial'),Icon:Leaf,title:'F-gas checks, no contract',value:large(c.fgas.annual),unit:'excl. VAT/yr',sub:pl(c.fgas.machines,'overdue machine','overdue machines')+' · '+pl(c.fgas.clients,'client','clients'),kind:'mesure',src:['gas']},
]}

export async function devisTiles(s:string|null):Promise<Tile[]>{
const [m,t]=await Promise.all([summary(s),delay(s)]),u=q(s)
return [
{href:u('/devis?statut=a_envoyer'),Icon:Send,title:'Quotes to send',value:large(m.a_envoyer.montant),unit:'excl. VAT',sub:pl(m.a_envoyer.n,'quote requested, not sent yet','quotes requested, not sent yet'),kind:'prouve'},
{href:u('/devis?statut=en_attente'),Icon:Hourglass,title:'Waiting for the client',value:large(m.en_attente.montant),unit:'excl. VAT',sub:pl(m.en_attente.n,'quote sent','quotes sent')+' · '+n(m.en_attente.attente)+' d average wait',kind:'prouve'},
{href:u('/devis?statut=sans_reponse'),Icon:FileText,title:'No answer (6 months)',value:large(m.sans_reponse.montant),unit:'excl. VAT',sub:pl(m.sans_reponse.n,'quote to chase','quotes to chase'),kind:'prouve'},
{href:u('/devis'),Icon:Timer,title:'Request → sent time',value:t.delai==null?'—':n(t.delai,1),unit:'days',sub:'Average over '+pl(t.n,'quote sent','quotes sent')+' in twelve months',kind:'mesure'},
]}

export async function commercialTiles(s:string|null):Promise<Tile[]>{
const c=await campaigns(s),u=q(s)
return [
{href:u('/commercial'),Icon:Leaf,title:'F-gas checks',value:large(c.fgas.annual),unit:'excl. VAT/yr',sub:pl(c.fgas.clients,'client','clients')+' · '+pl(c.fgas.machines,'machine','machines'),kind:'mesure'},
{href:u('/commercial'),Icon:FilePenLine,title:'Clients to move to a contract',value:large(c.conversion.annual),unit:'excl. VAT/yr',sub:pl(c.conversion.clients,'client with repeat breakdowns','clients with repeat breakdowns'),kind:'simule'},
{href:u('/commercial'),Icon:RefreshCw,title:'Expired contracts (12 months)',value:large(c.renewal.expiredEur),unit:'excl. VAT/yr',sub:pl(c.renewal.expired,'contract not renewed','contracts not renewed'),kind:'prouve'},
{href:u('/clients?tag=renouveler'),Icon:CalendarClock,title:'To renew within 60 d',value:large(c.renewal.dueEur),unit:'excl. VAT/yr',sub:pl(c.renewal.due,'active contract','active contracts'),kind:'prouve'},
]}
