export const SITE = { idf: 'Paris', lyon: 'Lyon' } as const;           // null => 'Group' (filter) / '—' (data)

export const VISIT_TYPE = {   // interventions.visit_type, scheduled_interventions.visit_type
  depannage: 'Repair call', revisite: 'Return visit', preventive: 'Preventive maintenance',
  controle_etancheite: 'Leak check', installation: 'Installation', visite_devis: 'Quote visit',
} as const;

export const OUTCOME = {      // interventions.outcome (NULL on the 1,072 cancelled visits)
  resolu: 'Resolved', piece_a_commander: 'Part to order', non_resolu: 'Unresolved', devis_a_faire: 'Quote needed',
} as const;

export const INTERVENTION_STATUS = { terminee: 'Completed', client_absent: 'Customer absent', annulee: 'Cancelled' } as const;
export const SCHEDULED_STATUS = { planifiee: 'Scheduled', en_cours: 'In progress', en_attente_piece: 'Waiting for part' } as const;

export const PRIORITY = { P1: 'P1 · Urgent', P2: 'P2 · Normal', P3: 'P3 · Plannable' } as const;   // NULL on 3,911 visits

export const CHANNEL = {      // interventions.channel (NULL on 4,577)
  telephone: 'Phone', email: 'Email', whatsapp: 'WhatsApp', portail: 'Customer portal',
  commercial: 'Sales', interne: 'Internal',
} as const;

export const CONTRACT_TIER = { Essentiel: 'Essential', Confort: 'Comfort', Premium: 'Premium' } as const;
export const CONTRACT_STATUS = { 'actif': 'Active', 'échu non renouvelé': 'Expired, not renewed', 'résilié': 'Terminated' } as const;
export const RENEWAL_TYPE = { expresse: 'Explicit renewal', tacite: 'Automatic renewal' } as const;

export const INVOICE_CATEGORY = {
  intervention: 'Service call', contrat: 'Contract', acompte: 'Deposit', installation: 'Installation',
  vente_materiel: 'Equipment sale', reparation: 'Repair',
} as const;

export const AGING_BUCKET = {   // v_receivables.aging_bucket
  not_due: 'Not due', '1-30': '1–30 days', '31-60': '31–60 days', '61-90': '61–90 days', '91-365': '91 days–1 year', '>365': 'Over a year',
} as const;

export const QUOTE_STATUS = {
  accepte: 'Accepted', refuse: 'Declined', sans_reponse: 'No reply', en_attente: 'Pending', a_envoyer: 'To send',
} as const;

export const WARRANTY_STATUS = {
  'acceptée': 'Accepted', 'en attente': 'Pending', 'refusée': 'Rejected', 'refusée (hors délai)': 'Rejected (late)',
} as const;

export const EMAIL_DIRECTION = { inbound: 'Received', outbound: 'Sent', internal: 'Internal' } as const;

export const CALL_REASON = {    // calls.reason (NULL on 28,152 calls = 30%)
  suivi_intervention: 'Visit follow-up (“where is the technician?”)', nouvelle_panne: 'New breakdown',
  question: 'Question', facture: 'Invoice', devis: 'Quote', autre: 'Other',
} as const;                      // NULL => 'Reason not recorded'

export const CALL_QUEUE = { 'SAV IDF': 'Service Paris', 'SAV Lyon': 'Service Lyon', Standard: 'Switchboard', 'Comptabilité': 'Accounting', Commercial: 'Sales' } as const;

export const MAILBOX = {
  'sav@brevane-fc.fr': 'Service Paris', 'sav-lyon@brevane-fc.fr': 'Service Lyon', 'compta@brevane-fc.fr': 'Accounting',
  'devis@brevane-fc.fr': 'Quotes', 'contrats@brevane-fc.fr': 'Contracts', 'achats@brevane-fc.fr': 'Purchasing', 'direction@brevane-fc.fr': 'Management',
} as const;

export const TECHNICIAN_MATCH = {   // interventions.technician_match
  matricule: 'Employee ID', initials_unique: 'Initials (unique)', initials_roster: 'Initials (roster)',
  initials_ambiguous: 'Ambiguous initials', initials_unknown: 'Unknown initials', missing: 'Not recorded',
} as const;

export const ROSTER_STATUS = { travail: 'Working', conge: 'On leave', maladie: 'Sick leave', formation: 'Training' } as const;
export const TECH_LEVEL = { junior: 'Junior', 'confirmé': 'Experienced', senior: 'Senior' } as const;

export const AGENT = {
  facturation: 'Billing agent', garanties: 'Warranty agent', relances: 'Collections agent',
  renouvellements: 'Renewals agent', radar: 'Sales radar agent', fgas: 'F-gas agent', bon_vocal: 'Voice report agent', service_client: 'Customer service agent',
  avoirs: 'Credit notes agent', pieces: 'Parts agent', devis: 'Quotes agent', kit_camion: 'Van kit agent', pannes_repetees: 'Repeat failures agent',
} as const;
/** Sentinel's 6 agents: one per real problem in the field. */
export const CORE_AGENTS = [
  {key:'bon_vocal',name:'Voice report',problem:'In the evening, technicians retype their job sheets.',help:'They dictate 30 seconds or photograph the rating plate: the job sheet, invoice and customer report are ready.'},
  {key:'facturation',name:'Billing',problem:'Completed jobs never get invoiced.',help:'Every completed job becomes an invoice ready to approve: the work gets paid.'},
  {key:'garanties',name:'Warranty',problem:'Parts under manufacturer warranty are paid for by Brévane.',help:'The warranty is spotted from the serial number and the claim is prepared before the deadline.'},
  {key:'devis',name:'Quotes',problem:'A quote sent late is less likely to be signed.',help:'The quote is prepared during the visit, with its message: one click at the office and it is sent.'},
  {key:'pieces',name:'Parts',problem:'The technician arrives without the right part and has to come back.',help:'The missing part is found before the visit: in the warehouse or with a colleague at the same site.'},
  {key:'service_client',name:'Customer service',problem:'Customers call to ask where the technician is.',help:'The customer gets an arrival SMS with a tracking link: fewer calls, fewer interruptions.'},
] as const
export const CORE_KEYS = CORE_AGENTS.map(a=>a.key) as string[]
export const AGENT_KIND = {
  facture_oubliee: 'Missed invoice', reclamation_garantie: 'Warranty claim', relance_impaye: 'Overdue payment reminder',
  renouvellement: 'Renewal', offre_contrat: 'Contract offer', controle_fgas: 'F-gas check', bon_intervention: 'Job sheet',
  sms_arrivee: 'Arrival SMS', facture_a_tort: 'Wrongly invoiced', transfert_piece: 'Part transfer', envoi_devis: 'Quote to send',
  relance_devis: 'Quote follow-up', commande_kit: 'Van kit order', alerte_panne_repetee: 'Repeat failure',
  devis_remplacement: 'Replacement quote', compte_rendu_client: 'Customer report',
} as const;
export const AGENT_STATUS = { en_attente: 'To approve', validee: 'Approved', ignoree: 'Dismissed' } as const;

export function label(map:Record<string,string>,key:string){return Object.hasOwn(map,key)?map[key]:'—'}
