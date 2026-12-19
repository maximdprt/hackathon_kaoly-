import Story from '@/components/story/Story'
import {pitchData} from '@/lib/queries/pitch'
import {analyseBon} from '@/lib/agents/bon'
import {DEMO_PLANNED_ID,DEMO_TEXT} from '@/lib/demo'

export const dynamic='force-dynamic'
export const metadata={title:'The story · Brévane Sentinel'}

// Récit à faire défiler : les mêmes chiffres que le pitch, calculés en direct sur la base Brévane.
// Le bon de Manon est recalculé par l'extraction par règles (sans modèle) : prix du catalogue, grille 2026, garantie.
export default async function Histoire(){
  const [d,bon]=await Promise.all([pitchData(),analyseBon({text:DEMO_TEXT,planned_id:DEMO_PLANNED_ID,rules:true}).catch(()=>null)])
  const g=d.groupe,l=d.lyon,ex=d.demo
  return <Story
    unbilled={{count:Number(g.unbilled_count),lyon:Number(l.unbilled_count),amount:Number(g.unbilled_estimated_eur)}}
    demo={{
      tech:ex?.full_name?String(ex.full_name):'Manon',
      client:String(ex?.client_name??bon?.bon.client_name??''),
      machine:bon?.bon.equipment_label??[ex?.equipment_type,ex?.brand,ex?.model].filter(Boolean).join(' '),
      text:DEMO_TEXT,
      panne:bon?.bon.panne??'',
      pieces:bon?.bon.pieces.map(p=>p.label)??[],
      minutes:bon?.bon.temps_min??0,
      invoice:bon?.facture.a_facturer?bon.facture.montant_ht:null,
      warranty:bon?.garantie.eligible?{brand:String(bon.garantie.fabricant),amount:bon.garantie.montant_eur,parts:bon.garantie.pieces}:null,
    }}/>
}
