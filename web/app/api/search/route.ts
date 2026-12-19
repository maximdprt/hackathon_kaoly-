import type {NextRequest} from 'next/server'
import {sql} from '@/lib/db'
import {euro,siteName} from '@/lib/format'
import {VISIT_TYPE,label} from '@/lib/labels'

// Recherche globale Ctrl+K : requête du contrat de données § 9 (union clients, factures, machines, interventions),
// enrichie des colonnes utiles aux sous-titres (montant, date, marque, nom du client) et filtrée par agence.

// Contrat § 3.1 : même normalisation que la colonne clients.name_key.
const toNameKey=(q:string)=>q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()

export type SearchKind='client'|'invoice'|'equipment'|'intervention'
export type SearchResult={kind:SearchKind,id:string,label:string,sub:string,site:string,href:string}

type Row={kind:SearchKind,id:string,label:string,site:string,city:string|null,amount:string|null,day:string|null,extra:string|null,client:string|null}

const join=(...parts:(string|null|undefined)[])=>parts.filter(Boolean).join(' · ')

function present(r:Row):SearchResult{
  const id=encodeURIComponent(r.id)
  switch(r.kind){
    case 'client':return {kind:r.kind,id:r.id,label:r.label,site:r.site,sub:join(r.city??'Ville non renseignée',siteName(r.site)),href:'/clients/'+id}
    case 'invoice':return {kind:r.kind,id:r.id,label:r.label,site:r.site,sub:join(r.amount==null?'Montant non renseigné':euro(r.amount)+' TTC',r.day??'Date non renseignée',r.client),href:'/source/invoices/'+id}
    case 'equipment':return {kind:r.kind,id:r.id,label:r.label,site:r.site,sub:join(r.extra??'Marque non renseignée',r.client??'Client non renseigné'),href:'/machines/'+id}
    default:return {kind:r.kind,id:r.id,label:r.label,site:r.site,sub:join(r.day??'Date non renseignée',r.extra?label(VISIT_TYPE,r.extra):'Type non renseigné',r.client),href:'/source/interventions/'+id}
  }
}

export async function GET(request:NextRequest){
  const params=request.nextUrl.searchParams
  const raw=(params.get('q')??'').trim().slice(0,80)
  const site=['idf','lyon'].includes(params.get('site')??'')?params.get('site'):null
  // Une saisie en forme d'identifiant (« INT-… », « FA2025… ») ne doit pas remonter « Saint-Martin » via name_key.
  const looksLikeId=/^(fa\d|eq-|int-|cli-|411ly)/i.test(raw)
  const key=looksLikeId?'':toNameKey(raw)
  // Les identifiants (FA…, EQ…, INT…) se cherchent en préfixe sur la saisie brute : on neutralise % et _.
  const prefix=raw.replace(/[\\%_]/g,m=>'\\'+m)
  if(raw.length<2)return Response.json({query:raw,results:[]})
  try{
    const rows=await sql<Row[]>`
      (select 'client' as kind, c.client_id as id, c.name as label, c.site, c.city,
              null::text as amount, null::text as day, null::text as extra, null::text as client
         from brevane.clients c
        where (${key.length>=2?key:null}::text is not null and c.name_key ilike '%' || ${key}::text || '%' or c.client_id ilike ${prefix}::text || '%')
          and (${site}::text is null or c.site = ${site}::text)
        order by c.name limit 8)
      union all
      (select 'invoice', i.invoice_id, i.invoice_id, i.site, null,
              i.amount_ttc::text, to_char(i.invoice_date, 'DD/MM/YYYY'), null, c.name
         from brevane.invoices i left join brevane.clients c on c.client_id = i.client_id
        where i.invoice_id ilike ${prefix}::text || '%' and (${site}::text is null or i.site = ${site}::text)
        order by i.invoice_id limit 5)
      union all
      (select 'equipment', e.equipment_id, e.equipment_id || coalesce(' · ' || nullif(e.equipment_type, ''), ''), e.site, null,
              null, null, nullif(trim(coalesce(e.brand, '') || ' ' || coalesce(e.model, '')), ''), c.name
         from brevane.equipment e left join brevane.clients c on c.client_id = e.client_id
        where (e.equipment_id ilike ${prefix}::text || '%' or e.serial_number ilike ${prefix}::text || '%')
          and (${site}::text is null or e.site = ${site}::text)
        order by e.equipment_id limit 5)
      union all
      (select 'intervention', t.intervention_id, t.intervention_id, t.site, null,
              null, to_char(t.visit_date, 'DD/MM/YYYY'), t.visit_type, c.name
         from brevane.interventions t left join brevane.clients c on c.client_id = t.client_id
        where t.intervention_id ilike ${prefix}::text || '%' and (${site}::text is null or t.site = ${site}::text)
        order by t.intervention_id limit 5)
      limit 23`
    return Response.json({query:raw,results:rows.map(present)})
  }catch{
    return Response.json({query:raw,results:[],error:'Recherche indisponible pour le moment'},{status:503})
  }
}
