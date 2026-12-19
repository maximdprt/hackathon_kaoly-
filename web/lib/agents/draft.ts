import 'server-only'
import { sql } from '../db'
import { hasLlm, write } from './llm'

const SYSTEM =
  "Tu rédiges pour Brévane Froid & Cuisine, PME de froid commercial (Paris et Lyon). Français professionnel, chaleureux, court (6 à 10 lignes), " +
  "vouvoiement, aucune formule creuse, aucun chiffre qui ne figure pas dans les données fournies. Signe « Le service client Brévane ». " +
  "Rends seulement le texte du message, sans objet ni commentaire."

const BRIEF: Record<string, string> = {
  relance_impaye: 'Relance de paiement courtoise mais ferme pour une facture échue. Propose un échéancier si besoin.',
  renouvellement: 'Proposition de renouvellement du contrat de maintenance, rappelle ce que le contrat couvre et la date limite.',
  controle_fgas: "Proposition de contrôle d'étanchéité obligatoire (réglementation sur les gaz fluorés) : c'est une obligation du client, nous l'organisons.",
  offre_contrat: 'Proposition de contrat de maintenance Essentiel en comparant ce que le client a payé en dépannages et le prix du contrat.',
  reclamation_garantie: 'Message au fabricant pour réclamer la garantie de la pièce remplacée (référence, machine, date), demande un avoir.',
  facture_oubliee: "Message au client accompagnant la facture d'une intervention réalisée, avec excuses pour le délai.",
  facture_du_jour: "Message au client accompagnant la facture de l'intervention du jour.",
}

function fallback(kind: string, a: Record<string, unknown>) {
  const client = String(a.client_name ?? 'Madame, Monsieur')
  switch (kind) {
    case 'relance_impaye':
      return `Bonjour,\n\nSauf erreur de notre part, ${String(a.title).split(':')[1]?.trim() ?? 'une facture'} reste impayée à ce jour. Pourriez-vous nous indiquer la date de règlement prévue ? Nous pouvons convenir d'un échéancier si besoin.\n\nLe service client Brévane`
    case 'renouvellement':
      return `Bonjour,\n\nVotre contrat de maintenance arrive à échéance. Pour garder vos visites préventives et nos délais d'intervention garantis, il suffit de signer la proposition jointe.\n\nLe service client Brévane`
    case 'controle_fgas':
      return `Bonjour,\n\nCertaines de vos installations frigorifiques doivent faire l'objet d'un contrôle d'étanchéité obligatoire (réglementation sur les gaz fluorés). Nous pouvons l'organiser à la date qui vous convient.\n\nLe service client Brévane`
    default:
      return `Bonjour ${client},\n\n${String(a.detail ?? '')}\n\nLe service client Brévane`
  }
}

export async function draftAction(actionId: number) {
  const rows = await sql`
    select a.*, c.name as client_name, c.contact_name, c.city
    from brevane.agent_actions a left join brevane.clients c on c.client_id = a.client_id where a.id = ${actionId}`
  if (!rows.length) return null
  const a = rows[0] as Record<string, unknown>
  const kind = String(a.kind)
  let texte = fallback(kind, a)
  let mode: 'llm' | 'modele' = 'modele'
  if (hasLlm() && BRIEF[kind]) {
    try {
      texte = await write(
        SYSTEM,
        `${BRIEF[kind]}\n\nDonnées :\n- Client : ${a.client_name ?? a.client_id} (${a.city ?? ''}), contact : ${a.contact_name ?? 'non renseigné'}\n- Action : ${a.title}\n- Contexte : ${a.detail}\n- Montant : ${a.amount_eur ?? 'non applicable'} €\n- Détails : ${JSON.stringify(a.draft ?? {})}`,
      )
      mode = 'llm'
    } catch {
      /* on garde le modèle de texte */
    }
  }
  const draft = { ...((a.draft as object) ?? {}), texte, mode }
  await sql`update brevane.agent_actions set draft = ${sql.json(draft as never)} where id = ${actionId}`
  return draft
}
