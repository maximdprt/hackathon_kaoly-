export const SITE = { idf: 'Paris', lyon: 'Lyon' } as const;           // null => 'Groupe' (filtre) / '—' (donnée)

export const VISIT_TYPE = {   // interventions.visit_type, scheduled_interventions.visit_type
  depannage: 'Dépannage', revisite: 'Retour (2e passage)', preventive: 'Maintenance préventive',
  controle_etancheite: "Contrôle d'étanchéité", installation: 'Installation', visite_devis: 'Visite pour devis',
} as const;

export const OUTCOME = {      // interventions.outcome (NULL sur les 1 072 visites annulées)
  resolu: 'Résolu', piece_a_commander: 'Pièce à commander', non_resolu: 'Non résolu', devis_a_faire: 'Devis à faire',
} as const;

export const INTERVENTION_STATUS = { terminee: 'Terminée', client_absent: 'Client absent', annulee: 'Annulée' } as const;
export const SCHEDULED_STATUS = { planifiee: 'Planifiée', en_cours: 'En cours', en_attente_piece: 'En attente de pièce' } as const;

export const PRIORITY = { P1: 'P1 · Urgent', P2: 'P2 · Normal', P3: 'P3 · Planifiable' } as const;   // NULL sur 3 911 visites

export const CHANNEL = {      // interventions.channel (NULL sur 4 577)
  telephone: 'Téléphone', email: 'E-mail', whatsapp: 'WhatsApp', portail: 'Portail client',
  commercial: 'Commercial', interne: 'Interne',
} as const;

export const CONTRACT_TIER = { Essentiel: 'Essentiel', Confort: 'Confort', Premium: 'Premium' } as const;
export const CONTRACT_STATUS = { 'actif': 'Actif', 'échu non renouvelé': 'Échu, non renouvelé', 'résilié': 'Résilié' } as const;
export const RENEWAL_TYPE = { expresse: 'Renouvellement exprès', tacite: 'Tacite reconduction' } as const;

export const INVOICE_CATEGORY = {
  intervention: 'Intervention', contrat: 'Contrat', acompte: 'Acompte', installation: 'Installation',
  vente_materiel: 'Vente de matériel', reparation: 'Réparation',
} as const;

export const AGING_BUCKET = {   // v_receivables.aging_bucket
  not_due: 'Non échue', '1-30': '1 à 30 j', '31-60': '31 à 60 j', '61-90': '61 à 90 j', '91-365': '91 j à 1 an', '>365': 'Plus d’un an',
} as const;

export const QUOTE_STATUS = {
  accepte: 'Accepté', refuse: 'Refusé', sans_reponse: 'Sans réponse', en_attente: 'En attente', a_envoyer: 'À envoyer',
} as const;

export const WARRANTY_STATUS = {
  'acceptée': 'Acceptée', 'en attente': 'En attente', 'refusée': 'Refusée', 'refusée (hors délai)': 'Refusée (hors délai)',
} as const;

export const EMAIL_DIRECTION = { inbound: 'Reçu', outbound: 'Envoyé', internal: 'Interne' } as const;

export const CALL_REASON = {    // calls.reason (NULL sur 28 152 appels = 30 %)
  suivi_intervention: 'Suivi d’intervention (« où est le technicien ? »)', nouvelle_panne: 'Nouvelle panne',
  question: 'Question', facture: 'Facture', devis: 'Devis', autre: 'Autre',
} as const;                      // NULL => 'Motif non renseigné'

export const CALL_QUEUE = { 'SAV IDF': 'SAV Paris', 'SAV Lyon': 'SAV Lyon', Standard: 'Standard', 'Comptabilité': 'Comptabilité', Commercial: 'Commercial' } as const;

export const MAILBOX = {
  'sav@brevane-fc.fr': 'SAV Paris', 'sav-lyon@brevane-fc.fr': 'SAV Lyon', 'compta@brevane-fc.fr': 'Comptabilité',
  'devis@brevane-fc.fr': 'Devis', 'contrats@brevane-fc.fr': 'Contrats', 'achats@brevane-fc.fr': 'Achats', 'direction@brevane-fc.fr': 'Direction',
} as const;

export const TECHNICIAN_MATCH = {   // interventions.technician_match
  matricule: 'Matricule', initials_unique: 'Initiales (unique)', initials_roster: 'Initiales (planning)',
  initials_ambiguous: 'Initiales ambiguës', initials_unknown: 'Initiales inconnues', missing: 'Non renseigné',
} as const;

export const ROSTER_STATUS = { travail: 'Au travail', conge: 'Congé', maladie: 'Maladie', formation: 'Formation' } as const;
export const TECH_LEVEL = { junior: 'Junior', 'confirmé': 'Confirmé', senior: 'Senior' } as const;

export const AGENT = {
  facturation: 'Agent Facturation', garanties: 'Agent Garanties', relances: 'Agent Relances',
  renouvellements: 'Agent Renouvellements', radar: 'Agent Radar commercial', fgas: 'Agent F-gas', bon_vocal: 'Agent Bon vocal', service_client: 'Agent Service client',
  avoirs: 'Agent Avoirs', pieces: 'Agent Pièces', devis: 'Agent Devis', kit_camion: 'Agent Kit camion', pannes_repetees: 'Agent Pannes répétées',
} as const;
/** Les 6 agents de Sentinel : un par vrai problème du terrain. */
export const CORE_AGENTS = [
  {key:'bon_vocal',name:'Rapport vocal',problem:'Le soir, le technicien ressaisit ses bons.',help:"Il dicte 30 secondes ou photographie la plaque : le bon, la facture et le compte rendu client sont prêts."},
  {key:'facturation',name:'Facturation',problem:'Des interventions faites ne sont jamais facturées.',help:'Chaque intervention terminée devient une facture prête à valider : son travail est payé.'},
  {key:'garanties',name:'Garanties',problem:'Les pièces sous garantie fabricant sont payées par Brévane.',help:'La garantie est repérée sur le numéro de série et la réclamation est préparée avant la date limite.'},
  {key:'devis',name:'Devis',problem:'Un devis envoyé tard se signe moins.',help:'Le devis est préparé dès la visite, avec son message : un clic au bureau et il part.'},
  {key:'pieces',name:'Pièces',problem:'Le technicien arrive sans la bonne pièce et doit revenir.',help:"La pièce manquante est trouvée avant la visite : au magasin ou chez un collègue du même site."},
  {key:'service_client',name:'Service client',problem:'Les clients appellent pour savoir où est le technicien.',help:"Le client reçoit un SMS d'arrivée avec un lien de suivi : moins d'appels, moins d'interruptions."},
] as const
export const CORE_KEYS = CORE_AGENTS.map(a=>a.key) as string[]
export const AGENT_KIND = {
  facture_oubliee: 'Facture oubliée', reclamation_garantie: 'Réclamation garantie', relance_impaye: 'Relance impayé',
  renouvellement: 'Renouvellement', offre_contrat: 'Offre de contrat', controle_fgas: 'Contrôle F-gas', bon_intervention: "Bon d'intervention",
  sms_arrivee: "SMS d'arrivée", facture_a_tort: 'Facturé à tort', transfert_piece: 'Transfert de pièce', envoi_devis: 'Envoi de devis',
  relance_devis: 'Relance de devis', commande_kit: 'Commande kit camion', alerte_panne_repetee: 'Panne répétée',
  devis_remplacement: 'Devis de remplacement', compte_rendu_client: 'Compte rendu client',
} as const;
export const AGENT_STATUS = { en_attente: 'À valider', validee: 'Validée', ignoree: 'Ignorée' } as const;

export function label(map:Record<string,string>,key:string){return Object.hasOwn(map,key)?map[key]:'—'}