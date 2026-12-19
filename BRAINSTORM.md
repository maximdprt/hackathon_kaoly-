# Brainstorm — Kaoly Hackathon (19/12/2026, build 10:00-17:30)

Source du défi : https://github.com/abhinxx/kaoly-hackathon-2026 (cloné dans `../kaoly-hackathon-2026`).

## Le terrain en 30 secondes

- Brévane Froid & Cuisine : 150 personnes, froid commercial et cuisines pro, Paris (HQ) + Lyon (racheté 2023, jamais intégré).
- CA 14,2 M€, perte nette −660 k€ en 2026. Procédure de sauvegarde depuis le 14/10/2026.
- Contraintes du tribunal : **pas d'embauche, pas de licenciement, pas d'investissement > 10 k€**.
- Il faut **~1 M€/an de résultat en plus** et du cash dès le 1er semestre, plan avant le 30/06/2027.
- La PDG : « Dites-moi où on perd de l'argent, avec un chiffre, et quoi faire lundi. » « Pas un outil de plus que personne n'ouvre. Mes techniciens ont 45 ans et un téléphone. »
- Persona imposé : un technicien français, pas d'anglais, peu d'ordi, dans sa camionnette.

## Notation (100 pts)

35 démo live + preuve sur les vraies données · 30 valeur business réelle · 25 créativité · 10 schéma d'orchestration IA.
Finale : 3 min de pitch live + 2 min de Q&R. Déployé en ligne obligatoire (localhost = disqualifié). Pas de faux chiffres en dur.

## Ce que le kickoff ajoute (voir `docs/kickoff-transcript.md`)

- Rôle : **une agence IA / forward deployed engineer qui vend à Brévane**. Jury = uniquement des CEO : « faites quelque chose qu'ils voudraient acheter ».
- **Pas un outil d'audit** : « make a new company entirely », un « brain » et des outils, réimaginer l'entreprise.
- Le pitch de 3 min doit contenir la démo **et un contrat / une offre chiffrée pour la PDG** (« you do your price based on the tool »). Si on sous-vend ou sur-vend, ils demanderont pourquoi.
- Pas de chatbot. Un vrai cas d'usage business, de la créativité et de l'ambition.
- Ils vérifient nos affirmations (« we will check your claims »).
- Le .md d'orchestration des agents est important : « we want to see you as an architect ».

## Fuites d'argent visibles dans les entretiens (à chiffrer dans les données)

1. Lyon : bons papier ressaisis des semaines plus tard ; règle « non facturé à 6 semaines = jamais facturé ».
2. Retours chez le client : 1 panne sur 5 selon le directeur des opérations ; kit véhicule de 2019 (thermostats, joints) alors que les pannes sont des cartes et des ventilateurs EC.
3. Garanties fabricants : « on en rate la moitié », délai de 60 jours, personne n'est responsable.
4. Clients sous contrat facturés à tort à Lyon → litiges → retards de paiement.
5. Renouvellement exprès depuis 2023 : le contrat meurt si personne n'envoie la proposition.
6. Recouvrement : une seule personne pour 2 sites, DSO ~50 j, les petites factures ne sont jamais relancées.
7. SAV : 1 appel sur 3 perdu le lundi matin, la moitié des appels = « quand arrive le technicien ? ».
8. Devis : de 2 jours à 1 semaine ; les demandes des techniciens arrivent sur un bout de papier.
9. F-gas : des clients hors contrat sont obligés de faire un contrôle annuel, on ne le leur propose jamais.
10. Doublons clients Paris/Lyon, technicien identifié par ses initiales à Lyon (et 2 paires identiques).

## Pistes

### A. « La voix du technicien » (WhatsApp vocal → toute la chaîne)
Le technicien envoie un vocal en français après l'intervention. L'IA produit le compte rendu, les pièces, détecte la garantie, déclenche la facture le jour même, crée la demande de devis, remplit le registre fluides. Zéro nouvelle appli : WhatsApp.
- Pour : colle parfaitement au persona, démo très parlante, tue plusieurs fuites d'un coup (Lyon non facturé, garanties, devis, F-gas).
- Contre : la démo vocale doit marcher en live.

### B. « Chasseur de cash » (agents qui trouvent et récupèrent l'argent perdu)
Des agents scannent tous les systèmes, trouvent chaque euro qui fuit (interventions non facturées, garanties, contrats à renouveler, relances, F-gas) et transforment chaque fuite en action prête à valider : facture, réclamation de garantie pré-remplie, mail de renouvellement, relance.
- Modèle business : **rémunéré au succès (% du cash récupéré)** → zéro investissement pour une PME en sauvegarde (respecte la règle des 10 k€). Très parlant pour des investisseurs.
- Pour : répond mot pour mot à la PDG (« un chiffre, et quoi faire lundi »), valeur business maximale.
- Contre : risque de ressembler à un dashboard si on ne montre pas l'action.

### C. Standard SAV IA (agent vocal)
Répond aux appels : « quand arrive le technicien », vérifie le contrat, crée l'intervention. Remplace les 2 postes refusés par le tribunal.
- Concurrence forte aux USA (Avoca valorisé 1 Md$, Elyos AI), peu en France.

### D. Nouvelles lignes de revenus
Alertes canicule prédictives (météo → pannes → pré-chargement des camions), F-gas « compliance-as-a-service », conversion des clients hors contrat qui ont 3 pannes par an.

## Recommandation de départ (à discuter avec Codex)

**B comme moteur business + A comme interface humaine.**
Attention au kickoff : B ne doit pas être un outil d'audit. Les fuites chiffrées servent de **preuve du ROI dans l'offre** ; le produit, ce sont des agents qui **font le travail** (facturer, réclamer la garantie, renouveler, relancer, prévenir le client) à partir de ce que le technicien dit dans WhatsApp.
Pitch : « Brévane doit trouver 1 M€. En 7 heures, nos agents en ont trouvé X dans ses données, et le technicien n'a qu'à parler à WhatsApp pour que ça ne se reproduise plus. »
Startup : l'agent qui récupère l'argent perdu des PME de services terrain, payé au succès.

## Répartition proposée

- **Codex** : front-end (vue technicien mobile en français + vue PDG « où part l'argent »), vidéo de démo, visuels, déploiement Vercel.
- **Claude** : analyse des données et calcul des fuites, agents / pipeline (backend, API), business plan, pitch 3 min, schéma d'orchestration IA, README de soumission.
