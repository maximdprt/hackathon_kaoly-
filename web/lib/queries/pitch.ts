import 'server-only'
import {sql} from '../db'
import {indicators,potential} from './dashboard'
import {volumes} from './offer'

// Faits du dossier Brévane (procédure de sauvegarde) et ambition de l'équipe.
// Ce ne sont pas des données Brévane : elles sont affichées comme telles sur /pitch.
export const pitchFacts={
  courtThreshold:10000, // investissement au-delà duquel l'administratrice judiciaire doit donner son accord
  planDeadline:'30 juin 2027', // date limite du plan de sauvegarde
  raise:1500000, // ambition : levée pre-seed
  raiseMonths:18,
  pilots:20, // PME pilotes visées avec la levée
}

// Scénario de démo vérifié (docs/spec/07-decisions.md) : intervention PLAN-2026-0181.
const demo=()=>sql`select s.planned_id, s.scheduled_date, s.slot_start, t.full_name, t.site,
  coalesce(c.name, s.client_name) as client_name, e.equipment_type, e.brand, e.model
from brevane.scheduled_interventions s
left join brevane.technicians t on t.technician_id = s.technician_id
left join brevane.clients c on c.client_id = s.client_id
left join brevane.equipment e on e.equipment_id = s.equipment_id
where s.planned_id = 'PLAN-2026-0181'`

// Qualité des données de Lyon : part des comptes rendus sans identifiant de machine.
const lyonGaps=()=>sql`select count(*)::int as visits,
  round(100.0 * count(*) filter (where equipment_id is null) / nullif(count(*), 0), 0) as no_machine_pct
from brevane.interventions where site = 'lyon' and visit_date <= date '2026-12-01'`

// Chiffre d'affaires facturé par Brévane sur les 12 derniers mois (HT), Paris + Lyon.
const revenue12=()=>sql`select coalesce(sum(amount_ht),0)::float8 as ht, count(*)::int as n from brevane.invoices
where invoice_date > date '2025-12-01' and invoice_date <= date '2026-12-01'`

export async function pitchData(){
  const [all,[group],[lyon],[ex],[gaps],[rev]]=await Promise.all([indicators(),volumes(null),volumes('lyon'),demo(),lyonGaps(),revenue12()])
  const g=all.groupe as Record<string,string>, l=all.lyon as Record<string,string>
  return {
    groupe:g, lyon:l,
    potential:potential(g),
    parts:{gas:Number(g.annual_eur), contracts:Number(g.expired_12m_eur), unbilled:Number(g.annual_unbilled)},
    volumes:{team:Number(group.team), visits:Number(group.visits), reminders:Number(group.reminders), lyonTeam:Number(lyon.team)},
    demo:ex?{...ex}:null,
    revenue12:{ht:Number(rev?.ht),invoices:Number(rev?.n)},
    lyonGaps:{visits:Number(gaps?.visits), noMachinePct:Number(gaps?.no_machine_pct)},
  }
}
export type PitchData=Awaited<ReturnType<typeof pitchData>>
