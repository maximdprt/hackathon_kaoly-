import 'server-only'
import { sql } from '../db'
import { hasLlm, write } from './llm'

const SYSTEM =
  "You write for Brévane Froid & Cuisine, a commercial refrigeration SME (Paris and Lyon). Professional, warm, short English (6 to 10 lines), " +
  "polite, no filler phrases, no figure that is not in the data provided. Sign off « The Brévane customer service team ». " +
  "Return only the message text, with no subject line or commentary."

const BRIEF: Record<string, string> = {
  relance_impaye: 'Polite but firm payment reminder for an overdue invoice. Offer a payment plan if needed.',
  renouvellement: 'Proposal to renew the maintenance contract; recall what the contract covers and the deadline.',
  controle_fgas: 'Proposal for the mandatory leak check (fluorinated gas regulation): it is the customer\'s obligation, we organise it.',
  offre_contrat: 'Proposal for an Essential maintenance contract, comparing what the customer paid in repair calls with the contract price.',
  reclamation_garantie: 'Message to the manufacturer claiming the warranty on the replaced part (reference, machine, date), asking for a credit note.',
  facture_oubliee: 'Message to the customer sent with the invoice for a completed job, apologising for the delay.',
  facture_du_jour: 'Message to the customer sent with the invoice for today\'s job.',
}

function fallback(kind: string, a: Record<string, unknown>) {
  const client = String(a.client_name ?? 'Sir or Madam')
  switch (kind) {
    case 'relance_impaye':
      return `Hello,\n\nUnless we are mistaken, ${String(a.title).split(':')[1]?.trim() ?? 'an invoice'} is still unpaid. Could you let us know the expected payment date? We can agree on a payment plan if needed.\n\nThe Brévane customer service team`
    case 'renouvellement':
      return `Hello,\n\nYour maintenance contract is coming to an end. To keep your preventive visits and guaranteed response times, simply sign the attached proposal.\n\nThe Brévane customer service team`
    case 'controle_fgas':
      return `Hello,\n\nSome of your refrigeration installations require a mandatory leak check (fluorinated gas regulation). We can organise it on a date that suits you.\n\nThe Brévane customer service team`
    default:
      return `Hello ${client},\n\n${String(a.detail ?? '')}\n\nThe Brévane customer service team`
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
        `${BRIEF[kind]}\n\nData:\n- Customer: ${a.client_name ?? a.client_id} (${a.city ?? ''}), contact: ${a.contact_name ?? 'not recorded'}\n- Action: ${a.title}\n- Context: ${a.detail}\n- Amount: ${a.amount_eur ?? 'not applicable'} €\n- Details: ${JSON.stringify(a.draft ?? {})}`,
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
