// Tout le contenu du site de brainstorm. Les chiffres viennent de l'analyse des données
// (docs/data-findings.md) ; les citations, du kickoff (docs/kickoff-transcript.md).

export const deadline = "2026-12-19T17:30:00+01:00";

export const scoring = [
  { label: "Démo, clarté et preuve live", points: 35, note: "Produit en ligne en 1 clic, sur les vraies données Brévane. Le plus gros poids." },
  { label: "Valeur business réelle", points: 30, note: "Quelqu'un l'utiliserait et le paierait lundi matin, sans embaucher." },
  { label: "Créativité, vision", points: 25, note: "Réinventer l'entreprise, pas un chatbot sur des CSV." },
  { label: "Workflow IA et architecture", points: 10, note: "Le schéma d'orchestration des agents + revue du code." },
];

export const deliverables = [
  "Nom d'équipe",
  "Repo GitHub public",
  "URL de l'app en ligne (pas de login, pas de localhost)",
  "Lien de démo (vidéo, slides, PDF…)",
  "Schéma d'orchestration des agents IA (dans le README + sur BuilderBase)",
];

export const traps = [
  "App seulement en local : disqualifié",
  "Chiffres écrits en dur présentés comme du live : disqualifié",
  "Ne pas savoir expliquer son architecture en Q&R : disqualifié",
  "Un chatbot sur les CSV, un dashboard statique, des maquettes",
  "Une interface de développeur pour un technicien de 45 ans dans son camion",
];

export const timeline = [
  { time: "10:00", label: "Début du build" },
  { time: "10:45", label: "Idée verrouillée" },
  { time: "11:00", label: "Premier déploiement en ligne" },
  { time: "13:00", label: "Déjeuner" },
  { time: "17:00", label: "Gel : déploiement final, test en navigation privée, capture de la démo" },
  { time: "17:30", label: "Soumission sur BuilderBase (5 éléments)" },
  { time: "19:00", label: "Finale : 3 min de pitch + 2 min de questions" },
];

export const jury = [
  { name: "Yanis Grigy", role: "CEO, Fleuret AI (sponsor)" },
  { name: "Ludovic Granger", role: "CEO, Leadbay (YC F25)" },
  { name: "Amaury de Thibault", role: "Fondateur, Stakha" },
  { name: "Julien Chiboune", role: "Fondateur, JAB" },
  { name: "Tom Voire", role: "Fondateur, Kaoly" },
  { name: "Abhinav Singh", role: "Co-organisateur, Kaoly" },
];

export const contractExamples = [
  { model: "SaaS récurrent", price: "1 000 €/mois", note: "Tout compris : hébergement, coûts IA, synchro Paris + Lyon, mises à jour." },
  { model: "Mise en place + support", price: "4 500 € + 300 €/mois", note: "Mise en place sous la limite de 10 k€ du tribunal, petit forfait mensuel." },
  { model: "Paliers", price: "600 → 1 500 €+/mois", note: "Palier 1 : saisie terrain. Palier 2 : cerveau Paris + Lyon. Palier 3 : opérations autonomes + commission au succès." },
];

export const contractMust = [
  "Ce que Brévane reçoit lundi matin",
  "Notre vrai coût (hébergement + IA) face au prix du contrat",
  "Pourquoi Marion signe malgré la règle zéro embauche, zéro licenciement",
];

export const kaolyLayers = [
  { n: "01", title: "Audit IA et entretiens en 48 h", body: "Séparer les faits des impressions, à partir des vrais exports." },
  { n: "02", title: "Cerveau vivant de l'entreprise", body: "CRM, compta, mails, appels et règles unifiés, corrigés en direct par les humains." },
  { n: "03", title: "Des agents à côté des équipes", body: "Des workflows autour du vrai travail du lundi matin, l'humain garde la main." },
];

export const quotes = [
  { who: "Tom, Kaoly", text: "Let's assume you guys have an AI agency and you need to sell to this company.", meaning: "On est une agence IA qui vend à Brévane." },
  { who: "Tom, Kaoly", text: "In the jury tonight, there will be only CEOs. Your main goal is to do something that they would want to buy.", meaning: "Le jury, ce sont des acheteurs." },
  { who: "Abby, jury", text: "We don't want you to make an auditing tool. We want you to see how you can make a new company entirely.", meaning: "Pas d'audit : des agents qui font le travail." },
  { who: "Abby, jury", text: "You also need to draft a contract with an offer for the CEO. You do your price based on the tool that you made.", meaning: "Le pitch finit par une offre chiffrée." },
  { who: "Abby, jury", text: "Whether you undersell or oversell, we'll ask you questions why you think so.", meaning: "Chaque prix doit être justifié par les données." },
  { who: "Abby, jury", text: "We will check your claims.", meaning: "Chaque chiffre doit sortir des données." },
  { who: "Abby, jury", text: "Imagine yourself as a forward deployed engineer… we want to see you as an architect.", meaning: "Le schéma d'orchestration compte." },
];

export const company = [
  { k: "Chiffre d'affaires 2026", v: "14,2 M€" },
  { k: "Résultat net 2026", v: "−660 k€" },
  { k: "À trouver", v: "≈ 1 M€ / an" },
  { k: "Techniciens", v: "62 (44 Paris, 18 Lyon)" },
  { k: "Contraintes", v: "0 embauche, 0 licenciement, invest. < 10 k€" },
  { k: "Plan au tribunal", v: "avant le 30/06/2027" },
];

export type Leak = { name: string; amount: string; kind: "perdu" | "à vendre" | "cash"; detail: string; confidence: string };

export const leaks: Leak[] = [
  { name: "Contrôles fluides (F-gas) jamais proposés", amount: "568 k€/an", kind: "à vendre", detail: "3 553 machines hors contrat soumises au contrôle obligatoire et en retard (12 mois, 6 mois si ≥ 50 t CO2eq). 2 267 clients. Chiffre d'affaires à vendre, pas du résultat.", confidence: "moyenne-haute" },
  { name: "Visites de retour", amount: "428 k€/an", kind: "perdu", detail: "≈ 5 600 retours par an, déplacement jamais refacturé, ≈ 9 500 h de technicien. 94 % des pièces manquantes ne sont pas dans le kit de 2019.", confidence: "moyenne" },
  { name: "Contrats non renouvelés", amount: "144 k€/an", kind: "perdu", detail: "Renouvellement exprès : 59,6 % seulement renouvelés sur 12 mois. 111 contrats perdus (144 380 €/an de chiffre d'affaires) ; 177 de ces clients ont rappelé pour des pannes.", confidence: "haute" },
  { name: "Interventions jamais facturées", amount: "137 k€/an", kind: "perdu", detail: "1 859 interventions sans facture : 398 378 € HT de stock sur ~23 mois, ≈ 137 k€ HT sur les 12 derniers mois. Lyon : 10,5 % des interventions facturables. Paris : passé de 7 % à 0,7 % grâce à l'appli.", confidence: "haute (Paris), moyenne (Lyon)" },
  { name: "Clients sous contrat facturés à tort (Lyon)", amount: "48 k€/an", kind: "perdu", detail: "630 factures erronées, 624 mails de réclamation à compta@. Litiges = retards de paiement.", confidence: "haute" },
  { name: "Garanties fabricants non réclamées", amount: "36 k€", kind: "perdu", detail: "29 % seulement réclamées : 72 pièces sur 247 éligibles. 158 ratées (délai de 60 j dépassé, ≈ 36 k€), 17 encore réclamables (Inoxa : 10 % réclamées). Minimum, car 46 % des bons de Lyon n'ont pas d'ID machine.", confidence: "moyenne" },
  { name: "Impayés en retard", amount: "1,94 M€", kind: "cash", detail: "2 339 factures échues, 1 935 922 € TTC au 01/12/2026. DSO réel ≈ 67 jours. 1 947 petites factures < 500 € = 464 k€. 458 686 € impayés depuis plus d'un an.", confidence: "haute" },
  { name: "Clients hors contrat avec ≥ 3 pannes/an", amount: "1,73 M€", kind: "à vendre", detail: "1 955 clients à convertir en contrat Essentiel ou Confort. C'est du pipeline (chiffre d'affaires), pas de l'argent perdu.", confidence: "basse-moyenne" },
];

export const claims = [
  { claim: "« On répare 9 pannes sur 10 à la première visite » (planificateur Paris)", truth: "68,9 % à Paris, 68 % à Lyon." },
  { claim: "« Lyon a deux fois moins de retours que Paris » (directeur Lyon)", truth: "34 % à Lyon contre 33,5 % à Paris : identique." },
  { claim: "« Je suis sûre qu'on facture tout ce qu'on fait » (PDG)", truth: "Lyon oublie 10,5 % des interventions : ≈ 89 k€ HT sur les 12 derniers mois." },
  { claim: "« Notre DSO tourne autour de 50 jours » (DAF)", truth: "≈ 67 jours ; 458 686 € impayés depuis plus d'un an." },
  { claim: "« J'ai l'impression qu'on en rate la moitié » (acheteuse garanties)", truth: "Pire : 29 % seulement réclamées (72 sur 247) ; 158 ratées pour de bon." },
  { claim: "« On perd un appel sur trois le lundi matin » (resp. SAV)", truth: "Confirmé : 32 % d'appels perdus le lundi 8h-10h." },
];

export type Idea = { id: string; title: string; pitch: string; pros: string[]; cons: string[] };

export const ideas: Idea[] = [
  {
    id: "voix",
    title: "A. La voix du technicien",
    pitch: "Le technicien envoie un vocal WhatsApp en français après l'intervention. Les agents en tirent le compte rendu, les pièces, la garantie, la facture du jour, la demande de devis, le registre fluides.",
    pros: ["Colle exactement au persona imposé", "Aucune appli à installer", "Tue plusieurs fuites d'un coup (Lyon non facturé, garanties, devis, F-gas)"],
    cons: ["La démo vocale doit marcher en live", "Les juges testent sur une URL, pas sur WhatsApp : prévoir un simulateur web"],
  },
  {
    id: "cash",
    title: "B. Le chasseur de cash",
    pitch: "Des agents trouvent chaque euro qui fuit et le transforment en action prête à valider : facture, réclamation de garantie, relance, renouvellement, offre F-gas. Payé au succès.",
    pros: ["Répond mot pour mot à la PDG : « un chiffre, et quoi faire lundi »", "Modèle au succès : zéro risque pour une PME en sauvegarde", "Chiffres déjà calculés"],
    cons: ["Le jury a dit « pas d'outil d'audit » : il faut montrer l'action, pas le tableau"],
  },
  {
    id: "standard",
    title: "C. Le standard SAV par IA",
    pitch: "Un agent vocal répond aux appels : « quand arrive le technicien », contrat ou pas, création de l'intervention. Remplace les 2 postes refusés par le tribunal.",
    pros: ["32 % d'appels perdus le lundi matin : douleur prouvée", "La PDG : « si l'IA fait le travail des 2 postes, je signe demain »"],
    cons: ["Marché très encombré aux USA (Avoca valorisé 1 Md$)", "Voix en live = risque technique"],
  },
  {
    id: "revenus",
    title: "D. Nouvelles lignes de revenus",
    pitch: "F-gas « compliance-as-a-service », alertes canicule prédictives, conversion des clients à 3 pannes par an en contrats.",
    pros: ["568 k€/an de chiffre d'affaires F-gas jamais proposé", "Vision « nouvelle entreprise » forte pour le score créativité"],
    cons: ["Moins de « wow » côté technicien", "À combiner avec une autre piste"],
  },
];

export const teamIdeas: Idea[] = [
  {
    id: "equipe-bon-vocal",
    title: "E. Bon d'intervention vocal → facture le jour même",
    pitch: "Le technicien dicte en français dans son camion. L'IA remplit le bon (machine, pièces, gaz F, temps passé) et prépare la facture dans un format unique Paris + Lyon. Bonus : rapprocher interventions et factures pour chiffrer ce qui n'a jamais été facturé.",
    pros: [
      "Le chiffre bonus existe déjà : 398 378 € HT jamais facturés (stock ~23 mois, ≈ 137 k€ sur 12 mois), vérifiable",
      "Supprime la ressaisie du vendredi à Lyon, encaissement plus rapide : vital en sauvegarde",
      "Colle au persona du technicien dans son camion",
    ],
    cons: ["Proche de la piste A : à fusionner", "La démo vocale doit marcher en live"],
  },
  {
    id: "equipe-dispatch",
    title: "F. Dispatch autopilote",
    pitch: "Replanifier les 190 interventions du 1er au 5 décembre selon les deux sites, les compétences, l'historique des machines, le contenu des camions et la météo (canicule = pannes de froid).",
    pros: [
      "Démo live très parlante : avant / après en km, en heures, en taux de réparation au premier passage",
      "Les données existent : interventions_planifiees.csv (190 jobs) + planning_techniciens.csv",
      "Premier passage réel à 69 % : chaque point gagné évite des retours (≈ 5 600/an)",
    ],
    cons: [
      "Optimisation de tournées = risque technique en 7 h",
      "Pas de canicule début décembre : la météo pèse peu dans la démo",
    ],
  },
  {
    id: "equipe-revenus",
    title: "G. Nouveau chiffre d'affaires",
    pitch: "À partir des 28 580 machines (âge, pannes, gaz réglementés), repérer les clients à risque parmi les 5 381 fiches clients, générer les offres de contrat préventif ou de mise en conformité F-gas, et chiffrer le potentiel.",
    pros: [
      "Chiffres déjà calculés : 568 k€/an de contrôles F-gas jamais proposés (CA), 1 955 clients à ≥ 3 pannes/an sans contrat",
      "« On vous fait gagner de l'argent sans embaucher » : le message le plus fort pour une boîte en perte",
      "Le plus ambitieux : score créativité",
    ],
    cons: ["Moins de « wow » côté technicien", "Du chiffre d'affaires, pas de la marge : à défendre en Q&R"],
  },
];

export const pitch = [
  { start: 0, end: 15, title: "Accroche", body: "Un chiffre qui fait mal : « Brévane doit trouver 1 M€. Dans ses propres données, il y a X € qui fuient chaque année. »" },
  { start: 15, end: 75, title: "Démo live", body: "Le technicien parle, les agents agissent : facture, garantie, client prévenu. Sur les vraies données." },
  { start: 75, end: 95, title: "Proposition de valeur", body: "Une phrase : pour qui, quel problème, quel résultat chiffré." },
  { start: 95, end: 115, title: "SWOT express", body: "Forces et opportunités surtout ; une menace assumée et notre réponse." },
  { start: 115, end: 150, title: "Business model et coûts", body: "Ce que ça coûte à faire tourner (IA, infra), ce qu'on facture, la marge." },
  { start: 150, end: 180, title: "L'offre et la demande", body: "Le contrat pour la PDG (prix, ROI) puis le montant qu'on lève et pour quoi faire." },
];

export const swot = {
  forces: ["ROI prouvé sur les données de Brévane, pas sur des promesses", "Zéro appli pour le technicien : WhatsApp et la voix", "Respecte la sauvegarde : pas d'embauche, pas de licenciement, setup < 10 k€"],
  faiblesses: ["Dépend de la qualité des données existantes (46 % des bons de Lyon sans ID machine)", "Une équipe de 2, produit né en 7 heures"],
  opportunites: ["6,87 Md€ de marché froid / clim / cuisines pro en France (2025)", "Des milliers de PME de services terrain avec le même chaos", "Obligations F-gas qui se durcissent : revenu réglementaire récurrent"],
  menaces: ["Les éditeurs de logiciels terrain (Praxedo…) ajoutent de l'IA", "Les gros acteurs US (Avoca, Probook) arrivent en Europe", "Erreurs de l'IA sur une facture : garder un humain qui valide"],
};

export const urgent = [
  { title: "Compléter l'équipe « sentinel »", body: "Elle n'a qu'un membre : Submit reste bloqué tant que vous n'êtes pas deux. Corentin invite Maxim, Maxim accepte." },
  { title: "Corriger l'email du participant 1", body: "Saisi « eugeniacshool » au lieu de « eugeniaschool »." },
  { title: "Check-in avant 12:00", body: "Montrer le QR code au staff, ou se check-in sur la page BuilderBase." },
];

export const builderbaseFields = [
  { label: "Nom d'équipe", done: true },
  { label: "Email participant 1", done: true },
  { label: "Email participant 2", done: true },
  { label: "Lien de l'app en ligne (UI / démo)", done: false },
  { label: "Repo GitHub", done: false },
  { label: "Vidéo de démo ou présentation", done: false },
  { label: "Nom du projet", done: false },
  { label: "Description très courte", done: false },
  { label: "Schéma d'architecture IA", done: false },
];

export const backendStatus = [
  { label: "Schéma Postgres `brevane` : 18 tables, index, RLS, accès public coupé", state: "fait" },
  { label: "Nettoyage Paris + Lyon unifiés (54k visites, 41k factures, 28k machines, 5,4k clients ; seuls 326 doublons exacts retirés)", state: "fait" },
  { label: "Vues prêtes : visites enrichies, interventions non facturées, impayés", state: "fait" },
  { label: "Mails, Teams, appels avec recherche plein texte en français (141 405 lignes, 0 perdue)", state: "fait" },
  { label: "Chargé dans Supabase « Hackathon_kaoly » : 321 786 lignes, 18 tables, 3 vues vérifiées, accès public fermé", state: "fait" },
];

export const supabaseOptions = [
  { title: "1. Schéma séparé dans le projet existant", body: "Brévane dans un schéma `brevane` du projet Naboo. Gratuit, immédiat, isolé du CRM.", reco: true },
  { title: "2. Passer l'organisation en Pro", body: "≈ 25 $/mois pour créer un projet dédié." },
  { title: "3. Projet sur le compte de Corentin", body: "Un projet gratuit sur un autre compte Supabase." },
];

export type AgentIdea = { id: string; layer: string; name: string; does: string; why: string; top?: boolean };

export const agentIdeas: AgentIdea[] = [
  { id: "vocal", layer: "Terrain", name: "Carnet vocal", does: "Vocal WhatsApp du technicien → compte rendu, machine, pièces, garantie, devis à faire, fluide.", why: "Lyon oublie 10,5 % des factures ; 46 % des bons sans ID machine.", top: true },
  { id: "diag", layer: "Terrain", name: "Copilote diagnostic", does: "Le junior décrit la panne à voix haute ; réponse tirée des 54 000 interventions passées.", why: "« Tout est dans la tête des anciens » ; 3 appels/semaine aux seniors.", top: true },
  { id: "plaque", layer: "Terrain", name: "Photo de plaque", does: "Photo de la plaque → machine, contrat, garantie, charge de fluide retrouvés.", why: "Parc incomplet, surtout à Lyon." },
  { id: "cerveau", layer: "Cerveau", name: "Cerveau Brévane", does: "Un seul client, une seule machine, un seul contrat entre Paris et Lyon. « Sous contrat ? » en 1 s.", why: "1 à 2 min × 40 appels/jour par conseiller ; doublons Paris/Lyon.", top: true },
  { id: "contradictions", layer: "Cerveau", name: "Chasseur de contradictions", does: "Confronte ce que disent les équipes aux données.", why: "8 écarts déjà trouvés ; demande n°1 de la PDG." },
  { id: "facturation", layer: "Agents", name: "Agent facturation", does: "Facture brouillon le jour même, couverture du contrat vérifiée.", why: "398 k€ HT non facturés (≈ 137 k€ sur 12 mois) + 48 k€ de litiges/an.", top: true },
  { id: "garanties", layer: "Agents", name: "Agent garanties", does: "Repère la pièce sous garantie, pré-remplit la réclamation, surveille les 60 jours.", why: "29 % seulement des garanties réclamées ; 158 ratées.", top: true },
  { id: "renouv", layer: "Agents", name: "Agent renouvellement", does: "Proposition 60 j avant l'échéance ; relance des 177 clients partis qui appellent encore.", why: "144 k€/an perdus.", top: true },
  { id: "recouvrement", layer: "Agents", name: "Agent recouvrement", does: "Relances graduées, y compris les petites factures jamais relancées.", why: "1,94 M€ en retard, dont 464 k€ en factures < 500 €.", top: true },
  { id: "eta", layer: "Agents", name: "Agent « il arrive quand ? »", does: "Prévient le client par SMS/WhatsApp de l'heure d'arrivée.", why: "19 à 38 % des appels ; 32 % perdus le lundi matin.", top: true },
  { id: "standard", layer: "Agents", name: "Standard vocal", does: "Décroche, identifie le client et son contrat, crée l'intervention P1/P2/P3.", why: "Remplace les 2 postes refusés par le tribunal." },
  { id: "kit", layer: "Agents", name: "Agent kit camion", does: "Recalcule le stock de chaque camion selon les pièces qui causent des retours.", why: "94 % des pièces manquantes absentes du kit de 2019 ; ≈ 5 600 retours/an.", top: true },
  { id: "devis", layer: "Agents", name: "Agent devis express", does: "La note du technicien devient un devis de remplacement.", why: "D'une semaine à le jour même." },
  { id: "dispatch", layer: "Agents", name: "Agent planification", does: "Affecte les P1 selon distance, marque maîtrisée, pièces dans le camion.", why: "Aujourd'hui « à l'œil », sans règle écrite." },
  { id: "fgas", layer: "Revenus", name: "Agent F-gas", does: "Propose et planifie le contrôle d'étanchéité obligatoire.", why: "3 553 machines concernées ; 568 k€/an de chiffre d'affaires.", top: true },
  { id: "canicule", layer: "Revenus", name: "Agent canicule", does: "Météo → pannes probables → préventif et stock avant la vague de chaleur.", why: "Été 2026 : préventif sacrifié, 3 clients Confort menacent de partir." },
  { id: "conversion", layer: "Revenus", name: "Agent conversion", does: "Offre « vous avez payé X, le contrat coûte Y » aux clients à pannes répétées.", why: "1 955 clients avec ≥ 3 pannes/an sans contrat." },
  { id: "brief", layer: "PDG", name: "Brief du lundi de Marion", does: "€ récupérés par les agents, décisions qui attendent son accord.", why: "Elle garde la main ; parle au tribunal.", top: true },
];

export const demoLoop = [
  { step: "1", title: "Le technicien parle", body: "Vocal WhatsApp en français à la fin de l'intervention." },
  { step: "2", title: "Le cerveau retrouve tout", body: "Client, machine, contrat, garantie, Paris ou Lyon." },
  { step: "3", title: "Quatre agents agissent", body: "Facture, réclamation de garantie, devis, offre F-gas ou renouvellement." },
  { step: "4", title: "Marion valide", body: "Son brief du lundi : les euros récupérés, ses décisions en attente." },
];

export const productPrinciple =
  "Aucun poste remplacé : chaque agent prépare le travail, un humain de Brévane valide d'un clic. On ne licencie personne, on rend à chacun les heures perdues en ressaisie, en recherche et en relances.";

export const modules = [
  {
    n: "1",
    name: "Le bon d'intervention qui se remplit tout seul",
    input: "Le technicien envoie un vocal, un texte ou une photo (WhatsApp ou page web), dans son camion, en français.",
    does: [
      "Compte rendu structuré : client, machine, panne, temps passé",
      "Pièces utilisées, sorties du stock du camion",
      "Garantie fabricant repérée (date de mise en service + marque)",
      "Facture brouillon le jour même, contrat vérifié (pas de facture à tort)",
      "Demande de devis si l'appareil est à remplacer",
      "Ligne du registre des fluides si gaz manipulé",
    ],
    helps: "62 techniciens ; l'assistante de Lyon qui ressaisit les bons le vendredi ; l'assistante facturation",
    proof: "Lyon oublie 10,5 % des facturations (≈ 89 k€ HT sur 12 mois) ; 46 % des bons de Lyon sans ID machine",
  },
  {
    n: "2",
    name: "Le chasseur de cash",
    input: "Tourne chaque nuit sur toute la base : interventions, factures, contrats, parc, mails.",
    does: [
      "Repère chaque euro qui fuit et en fait une action prête à valider",
      "Facture oubliée → facture brouillon",
      "Pièce sous garantie → réclamation pré-remplie avant les 60 jours",
      "Facture en retard → relance graduée (mail, puis appel suggéré)",
      "Contrat qui arrive à échéance → proposition de renouvellement",
      "Tableau « récupéré cette semaine » pour Marion et la DAF",
    ],
    helps: "La seule chargée de recouvrement pour 2 sites ; l'acheteuse garanties ; le gestionnaire des contrats ; la DAF",
    proof: "1,94 M€ en retard ; 29 % seulement des garanties réclamées ; 59,6 % des contrats exprès renouvelés",
  },
  {
    n: "3",
    name: "Le radar clients",
    input: "Un score par client, recalculé chaque jour, avec des critères écrits et réglables.",
    does: [
      "Alerte quand un client franchit un seuil (ex. 3e panne sans contrat)",
      "Offre générée et chiffrée : « vous avez payé X, le contrat coûte Y »",
      "Obligations F-gas : contrôle annuel proposé aux clients concernés",
      "Clients à risque de départ repérés avant qu'ils partent",
      "Le commercial reçoit sa liste du lundi, triée par € potentiels",
    ],
    helps: "Les 9 commerciaux terrain ; la responsable QHSE ; le service client",
    proof: "1 955 clients à ≥ 3 pannes/an sans contrat ; 3 553 machines soumises au contrôle F-gas jamais proposé",
  },
];

export const scoringCriteria = [
  { criterion: "Pannes hors contrat sur 12 mois", rule: "≥ 3 → « à convertir »", why: "Il paie déjà plus que le contrat Essentiel" },
  { criterion: "Machines soumises au contrôle F-gas sans contrôle", rule: "≥ 1 → « obligation »", why: "Obligation légale pour le client, vente facile" },
  { criterion: "Contrat qui expire bientôt", rule: "< 60 jours → « à renouveler »", why: "Renouvellement exprès : sans proposition, le contrat meurt" },
  { criterion: "Ancien client sous contrat qui appelle encore", rule: "contrat expiré + panne → « à reconquérir »", why: "177 clients dans ce cas" },
  { criterion: "Âge du parc", rule: "machines > 10 ans + pannes → « à remplacer »", why: "Devis de remplacement" },
  { criterion: "Retard de paiement", rule: "> 60 jours → « à relancer », baisse le score commercial", why: "Ne pas vendre plus à qui ne paie pas" },
  { criterion: "Chiffre d'affaires 12 mois", rule: "pondère la priorité", why: "Commencer par les plus gros enjeux" },
];

export const fgasExplainer = {
  what: "Le règlement européen sur les gaz fluorés oblige l'exploitant d'une machine frigorifique (le restaurant, pas Brévane) à faire contrôler les fuites régulièrement.",
  rule: "Charge en kg × pouvoir de réchauffement du gaz ÷ 1 000 = tonnes équivalent CO2. ≥ 5 t : contrôle tous les 12 mois. ≥ 50 t : tous les 6 mois.",
  example: "Une chambre froide avec 10 kg de R404A : 10 × 3 922 ÷ 1 000 = 39 t → contrôle annuel obligatoire.",
  gap: "Brévane fait ces contrôles pour ses clients sous contrat, mais ne les propose jamais aux autres. 3 553 machines hors contrat sont en retard (2 267 clients), à 135-145 € le contrôle (double si ≥ 50 t) : ≈ 568 k€/an de chiffre d'affaires.",
  pitch: "Pour le client, ce n'est pas une vente : c'est se mettre en règle avant un contrôle de la DREAL.",
};

export const voiceAgent = {
  verdict: "Pas pour aujourd'hui : l'agent « il arrive quand ? » par SMS supprime une partie des appels au lieu d'y répondre, pour bien moins cher.",
  needs: [
    "Brancher la téléphonie existante (Aircall) ou un numéro dédié",
    "Voix française naturelle, en temps réel (reconnaissance vocale + modèle + synthèse vocale)",
    "Lire le cerveau : client, contrat, planning, heure d'arrivée (Paris l'a via l'appli terrain, pas Lyon)",
    "Créer l'intervention avec la bonne priorité P1/P2/P3",
    "Passer la main à un humain dès qu'un P1 ou un client énervé est détecté",
    "Dire au client qu'il parle à une IA (transparence, AI Act) ; enregistrement d'appel = information RGPD",
  ],
  costs: [
    "Volume Brévane : ≈ 46 500 appels/an",
    "Coût IA estimé : quelques centimes à ~0,15 € la minute selon la pile vocale, soit de l'ordre de 5 à 20 k€/an (estimation à vérifier)",
    "Pour Brévane : facturé par appel traité ou au forfait mensuel, à comparer aux 2 postes refusés par le tribunal",
  ],
  risks: ["Latence et compréhension au téléphone", "Un client dont le congélateur est en panne à 7 h ne pardonne pas une erreur", "Marché déjà très financé aux USA (Avoca, Elyos AI)"],
};

export const recap = [
  {
    title: "Le défi",
    items: [
      "Kaoly Hackathon, 19/12, build 10:00-17:30, finale 19:00 (3 min de démo + 2 min de questions) devant 6 fondateurs.",
      "Brévane : 150 personnes, 14,2 M€ de CA, −660 k€, en sauvegarde. Zéro embauche, zéro licenciement, invest. < 10 k€. Il faut ≈ 1 M€/an.",
      "On joue une agence IA qui vend à Marion. Pas un outil d'audit : des agents qui font le travail, et une offre chiffrée à la fin.",
      "Notation : démo live 35, valeur business 30, créativité 25, schéma d'orchestration IA 10. Localhost ou faux chiffres = éliminé.",
    ],
  },
  {
    title: "Ce qu'on a trouvé dans les données",
    items: [
      "Trois familles qu'on n'additionne pas. Résultat perdu : ≈ 137 k€/an non facturés (398 k€ de stock), 158 garanties ratées (≈ 36 k€), retours et litiges. Chiffre d'affaires à reprendre : 144 k€/an de contrats exprès, 568 k€/an de F-gas. Trésorerie : 1,94 M€ d'impayés échus.",
      "8 écarts entre ce que disent les équipes et la réalité (ex. « 9 sur 10 au premier passage » → 69 %).",
    ],
  },
  {
    title: "Ce qu'on a décidé",
    items: [
      "Module 1 : le bon d'intervention qui se remplit tout seul (vocal, texte ou photo du technicien).",
      "Module 2 : le chasseur de cash (factures, garanties, relances, renouvellements), validé par un humain, payé en partie au succès.",
      "Module 3 : le radar clients (score par client, alertes, offres F-gas et contrats).",
      "Principe : aucun poste remplacé, chaque action validée par un salarié de Brévane. Le SAV vocal est mis de côté.",
    ],
  },
  {
    title: "Ce qui est prêt",
    items: [
      "Repo GitHub (collaboration Claude + Codex), fork du repo officiel, transcription du kickoff, lecture des 12 slides.",
      "Backend : 18 tables nettoyées Paris + Lyon, sécurisées, 3 vues pour les agents. Base Supabase « Hackathon_kaoly » chargée (321 786 lignes).",
      "Ce site de brainstorm.",
    ],
  },
  {
    title: "Ce qui manque",
    items: [
      "BuilderBase : compléter l'équipe, corriger l'email, check-in avant 12:00.",
      "Choisir le front, puis construire, déployer en ligne, faire la vidéo, le schéma IA et le README.",
    ],
  },
];

export const frontIdeas = [
  {
    name: "Le fil d'actions",
    body: "Pas de CRM à onglets ni de tableau de bord : chaque salarié ouvre un fil de cartes préparées par les agents. « Facture brouillon 312 € pour Le Comptoir de Jeanne — Valider / Modifier / Ignorer ». Chaque carte montre ses euros et sa source. Le CRM devient invisible : il se tient tout seul.",
    reco: true,
  },
  {
    name: "WhatsApp comme interface",
    body: "Le technicien n'a aucune appli. Pour les juges, une page web qui imite un téléphone : on envoie un vocal, on voit le bon se remplir et les cartes apparaître dans le fil du bureau.",
    reco: true,
  },
  {
    name: "Le compteur de Marion",
    body: "Un seul grand chiffre en direct, « € récupérés depuis lundi », et 3 décisions qui attendent son accord. Ce qu'elle montre à l'administratrice judiciaire.",
    reco: true,
  },
  {
    name: "La carte vivante",
    body: "Paris et Lyon sur une carte : les camions, les interventions du jour, et les fuites d'argent en points rouges. On clique sur un point, on voit l'action.",
  },
  {
    name: "Le cerveau qu'on corrige",
    body: "Chaque fait affiché a sa source et un bouton « c'est faux ». La correction met à jour le cerveau pour tout le monde (couche 2 de Kaoly).",
  },
  {
    name: "Le brief vocal du lundi",
    body: "60 secondes d'audio pour Marion chaque lundi : ce qui a été récupéré, ce qui coince, ce qu'on lui demande de décider.",
  },
];

export const interfaceIdeas: Idea[] = [
  {
    id: "ui-telephone",
    title: "1. Le téléphone du technicien (faux WhatsApp)",
    pitch: "Une page qui imite un téléphone. Le technicien envoie un vocal, un texte ou une photo ; la réponse arrive en français simple : « C'est noté. Facture prête, garantie Polarys détectée, pièce à commander. »",
    pros: ["Colle au persona imposé (45 ans, un téléphone, pas d'ordi)", "Le moment « waouh » de la démo en 10 secondes", "Zéro formation : tout le monde sait utiliser WhatsApp"],
    cons: ["Le vrai WhatsApp demande un compte Business validé : on simule dans le navigateur", "La reconnaissance vocale doit marcher en live (prévoir un texte de secours)"],
  },
  {
    id: "ui-fil",
    title: "2. Le fil d'actions du bureau",
    pitch: "Pas d'onglets ni de tableaux : une pile de cartes préparées par les agents. Chaque carte = une action, ses euros, sa source, et trois boutons : Valider, Modifier, Ignorer. Le CRM se remplit tout seul derrière.",
    pros: ["Montre l'humain dans la boucle (aucun poste remplacé)", "Chaque carte vient d'une vraie ligne de la base : vérifiable par le jury", "Très différent d'un CRM classique"],
    cons: ["Il faut des cartes variées et justes (facture, garantie, relance, renouvellement, F-gas)"],
  },
  {
    id: "ui-pipeline",
    title: "3. Le pipeline du cash",
    pitch: "Un tableau en colonnes, comme un pipeline commercial, mais pour l'argent récupéré : Détecté → Préparé → Validé → Encaissé. On voit les euros avancer de colonne en colonne.",
    pros: ["Parle directement à la DAF et à l'administratrice judiciaire", "Montre le modèle payé au succès (on se paie sur la dernière colonne)"],
    cons: ["Ressemble à un outil de suivi : doit rester branché sur des actions réelles"],
  },
  {
    id: "ui-plan",
    title: "4. Le simulateur du plan de sauvegarde",
    pitch: "Marion déplace des curseurs (« facturer tout Lyon », « 80 % des contrats renouvelés », « F-gas proposé à tous ») et voit son résultat 2027 remonter vers l'objectif de +1 M€ exigé par le tribunal.",
    pros: ["Répond à sa vraie échéance : le plan avant le 30/06/2027", "Fin de pitch très forte : « voici votre plan, chiffré sur vos données »", "Facile à construire, chiffres déjà calculés"],
    cons: ["C'est de la projection : à présenter comme une estimation, pas un résultat"],
  },
  {
    id: "ui-carte",
    title: "5. La carte vivante Paris + Lyon",
    pitch: "Une carte avec les camions, les interventions du jour (1er-5 décembre) et les fuites d'argent en points rouges. On clique sur un point, l'action s'ouvre.",
    pros: ["Très visuel sur un écran de scène", "Montre enfin Paris et Lyon dans une seule vue"],
    cons: ["Les données n'ont pas de coordonnées GPS : il faut géocoder les codes postaux", "Risque de « joli mais inutile »"],
  },
  {
    id: "ui-avant-apres",
    title: "6. L'écran avant / après",
    pitch: "La même intervention racontée deux fois côte à côte. À gauche Brévane 1.0 : bon papier, ressaisie le vendredi, facture 3 semaines plus tard ou jamais. À droite Brévane 2.0 : un vocal, facture le jour même.",
    pros: ["Le jury comprend le problème et la solution en 15 secondes", "Parfait pour l'ouverture de la vidéo de démo"],
    cons: ["C'est un écran de narration, pas un outil de travail : à utiliser en plus d'un autre"],
  },
  {
    id: "ui-zero-ecran",
    title: "7. Le bureau sans écran",
    pitch: "Personne n'ouvre de logiciel : chaque salarié reçoit ses actions là où il est déjà (WhatsApp pour les techniciens, Teams pour le bureau, mail pour Marion) et répond « ok » ou « non ».",
    pros: ["L'idée la plus futuriste : le logiciel disparaît", "Répond à Marion : « pas un outil de plus que personne n'ouvre »"],
    cons: ["Difficile à montrer sur une URL web aux juges", "Intégrations Teams / WhatsApp réelles hors de portée en 6 h"],
  },
  {
    id: "ui-fiche",
    title: "8. La fiche client qui se tient toute seule",
    pitch: "Une page par client, fusionnée Paris + Lyon : ses machines, son contrat, ses pannes, ses impayés, son score, et la prochaine meilleure action proposée par les agents.",
    pros: ["Résout les doublons Paris / Lyon", "Utile au service client (« sous contrat ? » en 1 s)"],
    cons: ["C'est le plus proche d'un CRM classique", "Moins de « waouh »"],
  },
];

export const interfaceReco =
  "Reco : 3 écrans pour une seule histoire. Le téléphone du technicien (1) envoie son vocal → les cartes apparaissent dans le fil d'actions du bureau (2) → Marion voit les euros avancer et son plan de sauvegarde remonter (3 ou 4). L'écran avant / après (6) ouvre la vidéo de démo.";
