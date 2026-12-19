import 'server-only'
import {ReceiptText,Mail,ShieldCheck,Leaf,Send,Hourglass,Timer,FileText,RefreshCw,FilePenLine,CalendarClock} from 'lucide-react'
import {n,large as big} from '@/lib/format'
const large=(v:unknown)=>big(Math.round(Number(v)))
import {indicators} from '@/lib/queries/dashboard'
import {summary,delay} from '@/lib/queries/devis'
import {campaigns} from '@/lib/queries/commercial'
import type {Tile} from '@/components/admin/Tiles'
// Données des onglets Argent (Cash, Devis, Commercial) : uniquement les requêtes déjà utilisées par les pages détaillées.
const q=(s:string|null)=>(path:string)=>path+(s?(path.includes('?')?'&':'?')+'site='+s:'')
const pl=(v:number,one:string,many:string)=>n(v)+' '+(v>1?many:one)

export async function cashTiles(s:string|null):Promise<Tile[]>{
const [all,c]=await Promise.all([indicators(),campaigns(s)]),d=all[s||'groupe'],u=q(s)
return [
{href:u('/cash?tab=facturation'),Icon:ReceiptText,title:'Interventions non facturées',value:large(d.unbilled_estimated_eur),unit:'HT',sub:pl(+d.unbilled_count,'visite facturable sans facture','visites facturables sans facture'),kind:'mesure',tone:'loss',src:['unbilled']},
{href:u('/cash?tab=relances'),Icon:Mail,title:'Factures en retard',value:large(d.overdue_ttc),unit:'TTC',sub:pl(+d.overdue_count,'facture échue','factures échues')+' non réglées',kind:'prouve',tone:'loss',src:['overdue']},
{href:u('/cash?tab=garanties'),Icon:ShieldCheck,title:'Garanties à réclamer',value:large(d.warranty_eur),unit:'HT',sub:pl(+d.still_open,'pièce encore dans le délai','pièces encore dans le délai'),kind:'mesure',src:['warranty']},
{href:u('/commercial'),Icon:Leaf,title:'Contrôles F-gas hors contrat',value:large(c.fgas.annual),unit:'HT/an',sub:pl(c.fgas.machines,'machine en retard','machines en retard')+' · '+pl(c.fgas.clients,'client','clients'),kind:'mesure',src:['gas']},
]}

export async function devisTiles(s:string|null):Promise<Tile[]>{
const [m,t]=await Promise.all([summary(s),delay(s)]),u=q(s)
return [
{href:u('/devis?statut=a_envoyer'),Icon:Send,title:'Devis à envoyer',value:large(m.a_envoyer.montant),unit:'HT',sub:pl(m.a_envoyer.n,'devis demandé, pas encore envoyé','devis demandés, pas encore envoyés'),kind:'prouve'},
{href:u('/devis?statut=en_attente'),Icon:Hourglass,title:'En attente du client',value:large(m.en_attente.montant),unit:'HT',sub:pl(m.en_attente.n,'devis envoyé','devis envoyés')+' · '+n(m.en_attente.attente)+' j d’attente moyenne',kind:'prouve'},
{href:u('/devis?statut=sans_reponse'),Icon:FileText,title:'Sans réponse (6 mois)',value:large(m.sans_reponse.montant),unit:'HT',sub:pl(m.sans_reponse.n,'devis à relancer','devis à relancer'),kind:'prouve'},
{href:u('/devis'),Icon:Timer,title:'Délai demande → envoi',value:t.delai==null?'—':n(t.delai,1),unit:'jours',sub:'Moyenne sur '+pl(t.n,'devis envoyé','devis envoyés')+' en douze mois',kind:'mesure'},
]}

export async function commercialTiles(s:string|null):Promise<Tile[]>{
const c=await campaigns(s),u=q(s)
return [
{href:u('/commercial'),Icon:Leaf,title:'Contrôles F-gas',value:large(c.fgas.annual),unit:'HT/an',sub:pl(c.fgas.clients,'client','clients')+' · '+pl(c.fgas.machines,'machine','machines'),kind:'mesure'},
{href:u('/commercial'),Icon:FilePenLine,title:'Clients à passer sous contrat',value:large(c.conversion.annual),unit:'HT/an',sub:pl(c.conversion.clients,'client avec pannes répétées','clients avec pannes répétées'),kind:'simule'},
{href:u('/commercial'),Icon:RefreshCw,title:'Contrats échus (12 mois)',value:large(c.renewal.expiredEur),unit:'HT/an',sub:pl(c.renewal.expired,'contrat non renouvelé','contrats non renouvelés'),kind:'prouve'},
{href:u('/clients?tag=renouveler'),Icon:CalendarClock,title:'À renouveler sous 60 j',value:large(c.renewal.dueEur),unit:'HT/an',sub:pl(c.renewal.due,'contrat actif','contrats actifs'),kind:'prouve'},
]}
