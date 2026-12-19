# Analyse complète du sujet Kaoly × Brévane, et audit de Brévane OS

*Rédigée le 19/12/2026 vers 13:30, à partir de : transcription du kickoff (`docs/kickoff-transcript.md`), repo officiel `kaoly-hackathon-2026` (README, docs 01 à 06, 13 mémos et 15 entretiens en anglais), slides `presentation.html` (12 slides), site kaoly.fr, app en ligne https://brevane-os.vercel.app (11 pages récupérées en HTML à 13:20, toutes en 200) et notre repo (README, `docs/attendus.md`, `docs/qa-jury.md`, `docs/data-findings.md`).*

*Limite de l'audit : les pages ont été lues dans leur HTML rendu côté serveur, plus une capture existante de `/demo`. Les interactions (dictée, bouton Valider, Ctrl+K, filtres) n'ont pas été cliquées dans un navigateur pour ce document : il faut les tester à la main (voir plan, étape 1).*

---

## 1. Ce que veulent vraiment les organisateurs

### 1.1 Ce qu'ils disent explicitement

| Attente | Citation (source) |
|---|---|
| **Quelque chose qui se vend**, pas un exercice | « The goal is not just to use those informations, but it's to be something that could be sellable. Let's assume you guys have an AI agency and you need to sell to this company. » (Tom, kickoff 01:31) |
| **Un jury de PDG** qui doit avoir envie d'acheter | « In the jury tonight, there will be only CEOs. So your main goal is to do something that they would want to buy for their company. » (Tom, 01:44). Jury réel (slide 9) : Yanis Grigy (Fleuret AI), Ludovic Granger (Leadbay, YC F25), Amaury de Thibault (Stakha), Julien Chiboune (JAB), Tom Voire et Abhinav Singh (Kaoly). |
| **Pas un outil d'audit** : réinventer l'entreprise | « We don't want you to make like an auditing tool. We want you to see how you can make a new company entirely. » (Abby, 03:22). Repo : « Don't patch Brévane. Build Brévane 2.0. » |
| **Ils vont vérifier nos chiffres** | « So you will check your claims, you know. » (03:52). docs/05 : un agent de vérification automatique clone le repo et teste l'URL pour détecter les mocks et vérifier l'exactitude des chiffres. |
| **Une offre et un contrat pour la PDG** dans la démo | « You need to do a demo of what you built but you also need to draft a contract with an offer for the CEO… you do your price based on the tool that you made. We will judge on this. » (04:40) ; « whether you undersell or oversell, we'll ask you questions why » (06:57). |
| **Pas de chatbot** | « We don't want to see a chat box, right? We want to see a real business use case. » (07:03). docs/02 : « A generic Chat with your CSVs wrapper » rarement gagnant. |
| **En ligne, jamais en local** | « If it is local most, it's rejected. » (05:15). docs/04 Rule #1 : disqualification immédiate. |
| **Le schéma d'orchestration IA**, vu comme un *forward deployed engineer* | « We want to see how good you are at using AI agents and orchestration… a .md file… like a flow chart. » (06:10). docs/04 Rule #3 : modèles, sous-agents, parcours données → archi → code → QA → déploiement, sans copier les prompts. |
| **Architecture propre** | « We want to see you as an architect. » (07:34) |
| **L'humain d'abord** | North Star du repo : « un technicien français qui ne parle pas anglais et utilise à peine un ordinateur, au volant de sa camionnette ». |
| **Le « aha » en moins de 60 s** sur l'URL | docs/02, litmus test n°3. |
| **Comparer les entretiens aux données** | docs/05 : « bonus points if you compare what interviews claim vs. what raw exports prove! » ; docs/01 : « chasse au trésor », pas de liste de bugs fournie. |

### 1.2 Ce qu'ils veulent sans le dire

1. **Voir leur propre produit poussé plus loin.** Kaoly vend exactement « audit IA + cerveau d'entreprise + agents ». Ils veulent repartir avec des idées qu'ils pourraient vendre à leurs vraies PME. Un projet qui ressemble à « Kaoly couche 3 qui marche vraiment sur une PME » les parle directement.
2. **De l'honnêteté chiffrée.** Leur propre site écrit « économies estimées, aucun gain mesuré à ce jour ». Ils sont sensibles à la différence entre chiffre prouvé, estimation et potentiel. Toute confusion entre chiffre d'affaires et résultat sera attaquée en Q&A (« oversell »).
3. **Le respect des contraintes de la sauvegarde** : pas d'embauche, pas de licenciement, **pas d'investissement > 10 k€ sans l'administratrice** (mémo `procedure_sauvegarde`). Le slide 7 donne même un modèle « 4 500 € + 300 €/mois » calibré sous ce plafond.
4. **Le contrat compte même s'il « n'est pas noté »** : le slide 7 dit « Strictly for the real-world demo simulation, not scored as a separate rubric criterion », mais Abby dit « we will judge on this ». Conclusion : il ne vaut pas de points à part, mais il pèse dans « Démo » (35) et « Valeur business » (30). Format attendu (slide 7) : en 20 secondes, (1) ce que Brévane reçoit lundi, (2) notre vrai coût d'hébergement et d'IA face au prix, (3) pourquoi Marion signe sous la règle zéro embauche, zéro licenciement.
5. **L'extérieur est un plus** : météo/canicule, trafic, SIRET, WhatsApp, voix (docs/02, slide 5). L'OCR basique ne compte pas.

---

## 2. Kaoly

### 2.1 Le modèle
- Positionnement (kaoly.fr) : « L'ingénieur IA que votre équipe n'a jamais recruté ». Société française, Paris et San Francisco, fondateurs Tom (ex-conseil en opérations) et Simon (graphes de process).
- **Prix** : audit + premier agent **gratuits, installés en 48 h** ; ensuite **forfait mensuel par agent**, sans frais de mise en place et **sans jours facturés** ; ou formule « Ingénieur IA » (ils suivent la carte des process et ajoutent eux-mêmes les agents).
- Argument face aux cabinets : 4 à 6 semaines d'entretiens pour un process chez un cabinet, contre une carte complète 24 h après la dernière réponse ; agents sur mesure à 15-50 k€ chez les autres, contre des agents « assemblés à partir de composants éprouvés ».
- Principe produit : **validation humaine au-delà d'un seuil, chaque action tracée, reliée à sa source ; vos outils ne changent pas** (lecture seule).

### 2.2 Les 3 couches (docs/01, slide 2)
1. **Audit IA et entretiens en 48 h** : brancher les exports, interroger chaque salarié, séparer les faits des impressions.
2. **Cerveau d'entreprise vivant** : unifier CRM, compta, mails, appels, règles dans une mémoire commune qui se met à jour quand un humain corrige un fait.
3. **Agents à côté des salariés** : des flux IA adaptés au vrai travail du lundi matin, l'humain garde la main.

### 2.3 Ce qui les ferait aimer notre projet
- Que notre produit **soit leur couche 3 en état de marche** sur Brévane, en réutilisant leurs propres codes : action préparée → seuil → validation humaine → trace → lien source. C'est déjà notre architecture (Détecté → Préparé → Validé, lien `/source/…`). Il faut le dire avec leurs mots.
- Que l'offre **ressemble à leur modèle** (forfait mensuel, pas de jours facturés, pilote rapide) tout en restant sous 10 k€ d'investissement.
- Que l'on montre un bout de **couche 2** (la fiche client unifiée Paris + Lyon, doublons signalés) et de **couche 1** (contradictions entretiens / données affichées dans l'app).
- Que ce soit **réplicable à d'autres PME** (« deployable for real European SMBs », slide 8) : notre moteur d'agents est générique (vues SQL + règles + brouillon + validation).

---

## 3. Brévane

### 3.1 La situation
- PME de 150 salariés, froid commercial et cuisines pro, fondée en 1994 à Gennevilliers ; Lyon (Rhône Froid Service, Vénissieux) racheté en avril 2023 à crédit (3,2 M€, 2,1 M€ restants). Les systèmes n'ont **jamais été fusionnés**.
- Comptes (mémo `comptes_simplifies`) : CA 12,2 → 13,1 → 14,15 M€ ; EBITDA 120 → 50 → **−50 k€** ; résultat net −180 → **−410** → **−660 k€** (prévision 2026). Créances clients **3,47 M€ TTC** au 30/11/2026. Découvert de 800 k€ non renouvelé au 30/09/2026.
- **Sauvegarde ouverte le 14/10/2026** : pas d'embauche, pas de remplacement des départs, pas d'intérim en plus, pas d'investissement > 10 k€ sans Maître Claire Dorval ; plan à déposer **avant le 30/06/2027** montrant **≈ +1 M€/an de résultat** et du cash dès le premier semestre. Les deux recrutements demandés (SAV, ADV) ont été refusés au CODIR du 19/11.
- Les trois questions de la PDG pour fin d'année (CODIR 19/11) : où perd-on de l'argent, chiffré ; ce qui peut changer dès janvier sans embaucher ; **l'IA peut-elle absorber la charge du service client et de l'ADV**.

### 3.2 Les acteurs
Marion (PDG, fille du fondateur), le DAF, le directeur des opérations (110 personnes), le directeur de l'agence de Lyon, la responsable service client (10 téléconseillers dont un intérimaire), 3 planificateurs à Paris + 1 à Lyon, 62 techniciens au planning (44 Paris, 18 Lyon), 3 assistantes ADV, 1 chargée de recouvrement pour les deux sites, 1 acheteuse garanties, 1 responsable QHSE, la commerciale terrain, l'administratrice judiciaire. Côté clients : 5 259 clients selon le slide (5 381 fiches dans notre base, doublons compris).

### 3.3 Les 15 entretiens, une ligne chacun

| # | Rôle | Douleur principale | Phrase clé |
|---|---|---|---|
| 01 | PDG | Pas de chiffre fiable sur où part l'argent ; ne peut pas embaucher | « If AI can do the work of the two people I'm not allowed to recruit for the call center, I'll sign tomorrow. » / « I don't want yet another tool that nobody opens. » |
| 02 | DAF | Consolidation à la main (2 j/mois), DSO, doublons clients, pas de compta analytique par agence | « Our DSO is around 50 days. » |
| 03 | Dir. opérations | Kit véhicule de 2019, préventif sacrifié l'été, pas de chiffres | « I'd like to know which parts to put in which truck, and which customers we're going to lose. » |
| 04 | Resp. service client | Lundi 8-10 h saturé ; la moitié des appels = « quand arrive le technicien » ; motif d'appel jamais rempli | « On Mondays between 8 and 10, we lose one call out of three. » |
| 05 | Téléconseillère SAV | Vérifier le contrat d'un client prend 1-2 min, 40 fois par jour ; 1 demande sur 5 arrive par mail/WhatsApp à recopier | « I look in the equipment fleet file, in Sellsy, sometimes I ask the contract manager. » |
| 06 | Planificateur Paris | Caser les P1 (2 h/j), ne sait pas quand la pièce arrive, affectation « à l'œil » | « On the first visit we fix 9 breakdowns out of 10. » |
| 07 | Planificatrice Lyon | Bons papier rapportés le vendredi, contrats invisibles depuis Lyon, initiales en double | « We sometimes bill the call-out fee to Confort customers and they complain. » |
| 08 | Technicien senior Paris | Retours faute de pièce (2-3 fois/semaine, 1 h 30), kit inadapté, garantie oubliée | « The warranty? If I remember to check the box. » |
| 09 | Technicien junior Lyon | Pas de base de pannes, appelle les anciens, oublie ses bons dans le camion | « Everything is in the veterans' heads. » |
| 10 | Acheteuse garanties | Repérer une pièce sous garantie à la main, formulaires PDF Glacéo/Vulcane/Kalda | « I feel like we miss half of them. » |
| 11 | Chargée de recouvrement | Relances une par une, les petites factures jamais relancées, chaînes à 90-120 j | « The small invoices, I never get to them. » |
| 12 | Commercial terrain | Ne voit pas les clients à 3 pannes/an sans contrat ; devis lents | « Those are my best prospects and I don't see them. » |
| 13 | ADV devis | Demandes de devis sur un bout de papier, découvertes une semaine après ; devis de remplacement répétitifs | « A replacement quote is always the same thing. » |
| 14 | QHSE fluides | Ne sait pas quelles machines lyonnaises sont soumises au contrôle ; le contrôle n'est jamais proposé aux clients hors contrat | « Out-of-contract customers who have a large R404A cold room… We never offer it to them. » |
| 15 | Directeur Lyon | Doublons créés par Paris, veut l'appli | « Lyon is more profitable than Paris… We have half as many return visits. » |

### 3.4 Contradictions entre le discours et les données (nos calculs, `docs/data-findings.md` + app)

| Affirmation | Réalité | Source |
|---|---|---|
| « On facture tout ce qu'on fait » (PDG) | 1 859 interventions terminées jamais facturées (398 k€ HT sur ≈ 23 mois, 137 k€ sur 12 mois) ; Lyon oublie 10,5 % de ses visites facturables | `/cash` |
| « DSO ≈ 50 jours » (DAF) | ≈ 67 jours ; 1,94 M€ TTC échus sur 2 339 factures | `/cash` |
| « 9 sur 10 au premier passage » (planificateur) / « 80 % » (dir. ops) | 68,9 % Paris, 68,0 % Lyon | data-findings |
| « Lyon a deux fois moins de retours » (dir. Lyon) | 34,0 % Lyon contre 33,5 % Paris : aucune différence | data-findings |
| « On rate la moitié des garanties » (acheteuse) | Pire : 29 % seulement réclamées | `/cash` |
| « Le kit de 2019 est dépassé » | Confirmé : 94 % des pièces qui causent un retour n'y sont pas | data-findings |
| « Un appel sur trois perdu le lundi matin » | Confirmé : 32,1 % | data-findings |
| « Un tiers des charges fluides manquent à Lyon » (QHSE) | 27,3 % (Paris 4,3 %) | data-findings |
| « La moitié des appels = où est le technicien » | 18,8 % de tous les appels, 37,6 % de ceux qui ont un motif ; motif vide sur 30 % | data-findings |

Ces contradictions sont exactement le « bonus » demandé en docs/05. **Aujourd'hui, elles sont dans le README mais pas visibles dans l'app.** Une carte « Ce qu'on vous a dit / ce que montrent vos données » sur le cockpit ou dans `/pitch` coûterait peu et vaut cher.

### 3.5 Ce que la donnée et les règles imposent (à connaître pour le Q&A)
- Règle comptable interne : **un bon non facturé 6 semaines après la visite n'est jamais facturé** (`conditions_contrats_2026`). Notre agent Facturation propose des factures de visites « terminées il y a 53 jours » : c'est justement ce que la règle laisse perdre. Il faut l'assumer à l'oral (« la règle crée la fuite, on la supprime ; et à partir de lundi, la facture part le jour même »), sinon un juré pointera la contradiction.
- Garanties : le fabricant rembourse **le prix d'achat de la pièce + 65 € HT forfaitaires de main-d'œuvre**, sous 60 jours, hors consommables.
- Contrats depuis 2023 : **renouvellement exprès** ; sans proposition envoyée un mois avant, le contrat meurt.
- F-gas : ≥ 5 t CO2eq → contrôle tous les 12 mois, ≥ 50 t → tous les 6 mois ; tarif 145 € Paris / 135 € Lyon.
- Cash : la sauvegarde gèle les dettes antérieures au 14/10, mais exige du cash au premier semestre : les impayés (1,94 M€ TTC) sont le levier le plus rapide.

---

## 4. La grille de notation, critère par critère

Notes de 1 à 5 par critère (docs/05), pondérées 35 / 30 / 25 / 10. Sélection du top 8-10 entre 17:35 et 19:00 sur la base du brief de l'agent vérificateur, de la vidéo de démo et d'un clic sur l'URL.

### 4.1 Démo, clarté et preuve live (35 pts)
**Pour 5/5** : URL en 1 clic sans login ; problème clair en une phrase ; une boucle complète sur de vraies données en moins de 60 s ; **lien de démo vidéo** qui la montre ; aucun écran vide, aucun texte brut, aucun chiffre qui change d'une page à l'autre.

**Note probable aujourd'hui : 3/5.** Pourquoi :
- (+) Boucle `/demo` réelle (bon dicté → facture + garantie + bon reçu → validation), 72 actions préparées par les agents, liens source avec la requête SQL réelle sur chaque chiffre, endpoint `/api/agents/health` qui répond `mode: llm`.
- (−) **Pas de lien de démo** (« à venir » dans le README) alors que c'est « what judges will actually see » (Abby, 06:05). C'est le premier filtre avant la finale.
- (−) Cockpit : la barre de l'objectif affiche **« 0 € /an » et « 0 % »** tant que personne n'a validé. En sélection, un juré qui ouvre `/` voit d'abord un zéro.
- (−) Chiffres incohérents entre pages et documents (voir 5.13).
- (−) Noms de clients bruts mis en avant dans la démo (« LE LE CELTIC NORD 12 », « Le Le Bellevue Bis 35 »).

### 4.2 Valeur business réelle (30 pts)
**Pour 5/5** : on répond aux trois questions de Marion (CODIR 19/11), dans la contrainte zéro embauche, avec des euros crédibles qui distinguent résultat, trésorerie et potentiel ; quelqu'un l'utiliserait lundi.

**Note probable : 4/5.** Pourquoi :
- (+) Questions 1 et 2 de Marion couvertes : où on perd (chiffré, sourcé), quoi faire lundi (actions prêtes à valider). Humain dans la boucle, rien ne part seul. Séparation récurrent / trésorerie / potentiel sur le cockpit : c'est mûr.
- (−) **Question 3 non couverte : « l'IA peut-elle absorber le service client et l'ADV ».** C'est la phrase d'achat la plus forte des entretiens (« I'll sign tomorrow ») et le CODIR la répète. Nous n'avons rien sur les appels (« où est le technicien », 18,8 % des appels, 32 % de perdus le lundi) ni sur les devis.
- (−) Risque d'« oversell » : `/pitch` additionne 568 k€ de contrôles F-gas (du **chiffre d'affaires** qui demande ≈ 3 500 visites de technicien) avec 137 k€ de non-facturé (marge quasi pure) et l'affiche face à un objectif de **+1 M€ de résultat net**. Un PDG du jury posera la question de la capacité et de la marge.
- (−) Le kit véhicule et les retours (≈ 9 500 h technicien/an selon nos calculs) ne sont pas traités, alors que c'est ce qui libère la capacité pour faire les contrôles F-gas sans embaucher.

### 4.3 Créativité et vision (25 pts)
**Pour 5/5** : réinventer le fonctionnement (cerveau vivant, saisie vocale terrain, nouvelles lignes de revenus, nouveaux canaux clients), un « aha » mémorable, une vision au-delà de Brévane.

**Note probable : 3/5.** Pourquoi :
- (+) Bon vocal en français dans le camion (exactement le North Star), F-gas « compliance-as-a-service » (une des étincelles citées en docs/02), campagne de conversion en contrats.
- (−) L'ensemble se lit encore comme un « chasseur de cash » : très solide, mais proche d'un outil de contrôle de gestion. Il manque une phrase de vision qui dise « voici Brévane 2.0 » (une entreprise où l'intervention se termine quand elle est facturable, où le client est prévenu sans appeler, où Lyon et Paris partagent un seul cerveau) et qui raccroche au modèle Kaoly réplicable.
- (−) Pas de donnée extérieure (météo/canicule pour anticiper les pannes de l'été, rappelé au CODIR du 17/09). Bonus, pas obligatoire.

### 4.4 Workflow IA et architecture (10 pts)
**Pour 5/5** : schéma clair et honnête (modèles, agents parallèles, de l'exploration des données au déploiement), code qui exécute vraiment, les deux équipiers capables de l'expliquer.

**Note probable : 4/5.** Schéma `docs/orchestration.svg` dans le README, base Supabase publique décrite dans `db/`, requêtes SQL visibles, 7 agents nommés, modèle déclaré. Point à vérifier : le schéma doit refléter les écrans ajoutés à 12:21 (Machines, Commercial, Contrat, Pitch) et le fait que les agents ont tourné en lot (horodatage 11:49) puis à la demande sur le bon vocal. Le point « compréhension des deux équipiers » dépend de la répétition de `docs/qa-jury.md`.

**Total estimé : ≈ 66/100** (35×3/5 + 30×4/5 + 25×3/5 + 10×4/5 = 21 + 24 + 15 + 8). Avec la vidéo, les chiffres alignés, le cockpit non vide et un module « appels » même minimal : 78-85 possible.

---

## 5. Audit de l'app en ligne, page par page

Navigation commune : Pilotage (Cockpit, Agents IA), Clients (Clients, Parc machines, Commercial), Opérations (Technicien, Cash), Présenter (Démo, L'offre, Contrat, Pitch) ; sélecteur de rôle Marion / Sandrine / Technicien ; recherche Ctrl+K ; filtre Paris / Lyon / Groupe ; bandeau « Données au 1er décembre 2026 ». Toutes les pages répondent en 200, sans login.

**Problème transversal** : chaque page sert d'abord « Chargement des données… » dans le HTML initial. Si le chargement côté client est lent (Supabase en veille, réseau de la salle), le juré voit un écran de chargement. À vérifier en navigation privée.

### 5.1 `/` Cockpit (Marion)
- Marche : « Bonjour, Marion · Mardi 1er décembre 2026 » ; 72 décisions en attente ; 1,94 M€ d'impayés échus ; 850 k€ de potentiel par an ; tuiles Non facturé 398 378 € HT (1 859) / Factures en retard 1 935 922 € TTC (2 339) / Garanties 4 568,92 € HT (17) / Contrats à renouveler sous 60 j 47 030 € HT/an (37). Liens source dépliables avec la requête SQL réelle.
- Manque / bugs : **objectif +1 M€ affiché à « 0 € /an » et « 0 % »** (aucune décision validée) ; montant affiché avec centimes **« 850 198,39 € »** en titre (à arrondir partout : 850 k€) ; « 4 568,92 € » ici contre « 4 569 € » sur `/cash` ; la tuile non-facturé montre le stock (398 k€) alors que le potentiel annuel en reprend 137 k€ : sans explication visible, ça ressemble à une incohérence.
- Pas de bloc « ce qu'on vous a dit / ce que montrent vos données ».

### 5.2 `/agents` Journal des agents
- Marche : 72 actions préparées, filtres par agent (Facturation, Garanties, Relances, Renouvellements, Radar commercial, F-gas, Bon vocal) et par statut ; chaque carte a montant, explication, Valider / Modifier / Ignorer, lien vers le bon source ; schéma « Sources et agents ».
- Bugs / textes bruts : noms clients non nettoyés (« Le Le Bellevue Bis 35 », « LA DES AMIS NORD 32 », Lyon en MAJUSCULES) ; compteurs « Validées 0 », « 0 € HT », « Temps estimé gagné 0 min » ; actions horodatées « samedi 19 décembre 2026 11:49 » alors que tout le reste est « au 1er décembre 2026 » (expliquer : données figées au 01/12, agents lancés aujourd'hui) ; les factures proposées datent de 49-53 jours, au-delà de la règle des 6 semaines (voir 3.5).
- Les 50 premières cartes visibles sont toutes « Agent Facturation » : un juré ne voit pas la variété des 7 agents sans filtrer.

### 5.3 `/clients` Radar clients
- Marche : 5 381 fiches Paris + Lyon, tri (nom, impayés, score), filtres (À relancer, Obligation F-gas, À convertir, À renouveler), badges, score, impayés TTC. La fiche signale les doublons entre agences (bon point « cerveau »).
- Manque : le tri par défaut est alphabétique, donc la première vue est une liste de « Au Fournil Carré… » sans intérêt. **Trier par score décroissant par défaut** pour que le premier écran montre les clients qui comptent. Casse des noms Lyon non harmonisée. Les doublons sont signalés mais pas fusionnés (dire « fusion proposée, validée par un humain » si c'est prévu, sinon ne pas promettre).

### 5.4 `/machines` Parc machines et F-gas
- Marche : 5 424 machines soumises (≥ 5 t CO2eq) ; 4 112 hors contrat dont 3 553 en retard ; 568 480 € HT/an à proposer à 2 267 clients ; règle de calcul affichée ; 302 machines sous contrat en retard (Brévane ne tient pas son propre engagement : argument fort) ; 1 902 jamais contrôlées ; filtres gaz / contrôle / contrat ; tri par t CO2eq ; mention « chiffre minimum » car charges manquantes.
- Manque : rien de bloquant. Les 302 machines **sous contrat** en retard sont un risque DREAL pour Brévane : à mettre en avant.

### 5.5 `/commercial` Campagnes
- Marche : campagne Mise en conformité F-gas (568 480 €, 2 267 clients), aperçu de courrier « Modèle, non envoyé » avec montant calculé (ex. Resto'Campus Paris-16e, 6 machines, 1 160 € HT/an), 20 premiers clients ciblés ; campagne Conversion en contrat (potentiel 1 731 180 € HT/an).
- Risque : le chiffre de 1,73 M€ de conversion est très au-dessus du reste ; il n'est pas compté dans le 850 k€, tant mieux, mais il faut le qualifier « potentiel, faible confiance » (data-findings le classe « basse-moyenne »).

### 5.6 `/cash` (Sandrine)
- Marche : non facturé 398 378 € HT (1 859 visites ; 137 338 € sur 12 mois) ; impayés 1,94 M€ TTC sur 2 339 factures dont 458 686 € TTC à plus d'un an ; garanties 4 569 € HT encore réclamables (17 pièces dans les 60 jours), 158 ratées (36 128 €), 29 % réclamées ; pipeline Détecté / Préparé / Validé.
- Incohérences : voir 5.13 (garanties et « > 1 an »).

### 5.7 `/technicien` (téléphone de terrain)
- Marche : choix du nom dans la liste des techniciens du planning 1-5 décembre (44 Paris + 18 Lyon environ, avec leur nombre d'interventions), tutoiement, gros boutons ; texte « Ce que voit Manon dans son camion ».
- Bug : **« 1 interventions »** (pluriel) sur plusieurs lignes. Liste longue de 62 noms sans recherche visible en haut sur mobile (un champ « Cherche ton nom » existe, à vérifier à 390 px).
- Identifiant : la démo affiche « technicien (E106) » pour Manon de Lyon alors que Lyon utilise des initiales : vérifier que c'est voulu (matricule unifié = argument « cerveau »).

### 5.8 `/demo` Du camion au bureau
- Marche : téléphone de Manon François (Lyon, jeudi 3 décembre, P1 08:00, chambre froide Kalda KAL-CF260, R744, hors contrat) à gauche, bureau de Lyon à droite ; après « Dicter mon bon » puis « Valider le bon » : facture 231,42 € HT (69 € déplacement + 1,5 h × 86 € + joint 33,42 € + ventilateur EC Kalda à 0 € car sous garantie), réclamation garantie Kalda 183,7 € HT avant le 01/02/2027, bon reçu ; bouton « Rejouer la démo ».
- Bugs / risques : client **« LE LE CELTIC NORD 12 »** en titre (choisir une intervention avec un nom propre, ou nettoyer l'affichage) ; « 183,7 € HT » au lieu de « 183,70 € » ; « Le texte de Manon est disponible en secours » : à dire honnêtement à l'oral (le texte de secours passe quand même par l'agent LLM, sinon l'agent vérificateur peut le classer « hardcoded »). Question probable : « la pièce est à 0 € pour le client et vous réclamez aussi la main-d'œuvre forfaitaire de 65 € au fabricant, alors que vous facturez 1,5 h au client ? » Préparer la réponse (le forfait fabricant rembourse Brévane, il ne remplace pas la main-d'œuvre d'un client hors contrat ; à vérifier dans le mémo garanties).

### 5.9 `/offre`
- Marche : « Un pilote à Lyon dès lundi, puis Paris » ; abonnement **1 178 € HT/mois (62 techniciens × 19 €)**, mise en place **4 900 €** (sous les 10 k€), part au succès **10 %** des sommes encaissées ; coût réel annuel 1 790,28 € (hébergement 600 €, 26 292 bons × 0,04 €, 13 860 relances × 0,01 €) ; ROI simulé à 30/50/70 % d'encaissement (à 30 % : 255 059,52 € encaissés pour 44 541,95 € payés, 5,73 € par euro) ; « Pourquoi Marion signe » en 4 points. Les trois éléments du slide 7 sont là.
- Bugs : centimes partout (« 1 051,68 € », « 12 345,72 € », « 850 198,39 € ») : arrondir. La « marge technique 12 345,72 € » exclut la mise en place sans le dire.
- Risques Q&A : (1) première année ≈ 44,5 k€ au total : est-ce un « investissement > 10 k€ » soumis à l'administratrice ? Réponse à préparer : abonnement = charge d'exploitation résiliable, mise en place 4 900 € sous le plafond, part au succès payée seulement sur encaissement ; proposer de soumettre l'offre à Maître Dorval. (2) La part au succès sur des **impayés** que Brévane aurait peut-être encaissés de toute façon : définir « grâce aux actions validées » (relance préparée par l'agent puis payée sous 30 jours). (3) 19 €/technicien est moins cher que la licence de l'appli terrain que Lyon n'a pas pu payer (39 €/mois) : bon argument à dire.
- Comparer au modèle Kaoly (audit + premier agent gratuits, forfait mensuel par agent) : notre offre pourrait reprendre « pilote Lyon offert 30 jours » pour coller à leur logique.

### 5.10 `/contrat`
- Le HTML serveur ne contient que le titre « Projet de contrat · Brévane OS » : la page est rendue entièrement côté client. **À ouvrir dans un navigateur pour vérifier qu'elle s'affiche et s'imprime** (c'est l'objet que le kickoff demande explicitement).

### 5.11 `/pitch`
- Marche : 7 slides ; slide 1 : « Brévane doit trouver 1 M€ par an. Ses propres données en montrent 850 k€ » : F-gas 568 k€ + contrats non renouvelés 144 k€ + non-facturé 137 k€, écart restant 150 k€, impayés 1,94 M€ comptés à part ; « Chiffres calculés en direct sur la base ».
- Risque majeur : **mélange chiffre d'affaires et résultat** (voir 4.2). Reformuler : « 850 k€ de chiffre d'affaires récupérable par an, dont ≈ X k€ de marge » ou « 137 k€ de travail déjà fait, donc de marge pure ; 144 k€ de contrats à marge élevée ; 568 k€ de contrôles qui demandent ≈ 3 500 visites, financées par les heures de retours qu'on supprime ».

### 5.12 `/api/agents/health`
- Répond `{"ok":true, agents: [7], "model":"claude-sonnet-5-5", "mode":"llm", "actions":72, "pending":72}`. Bonne preuve d'exécution pour l'agent vérificateur : à citer dans le README.

### 5.13 Chiffres incohérents entre pages et documents

| Sujet | App | README | data-findings.md | Action |
|---|---|---|---|---|
| F-gas | 3 553 machines, 2 267 clients, 568 480 €/an | identique | **3 481 machines, 2 233 clients, 549 k€** | mettre data-findings à jour |
| Garanties | `/cash` : 158 ratées, 36 128 €, 29 % réclamées ; cockpit 4 568,92 € vs `/cash` 4 569 € | **247 éligibles, 72 réclamées, 71 % ratées** | **165 ratées, ≈ 21 k€** | une seule source : la requête de l'app ; corriger README et data-findings |
| Renouvellement exprès | `/pitch` : 144 k€ perdus | **59,6 % renouvelés** | **49 % renouvelés**, 111 contrats / 144 k€ | choisir un taux, l'écrire partout |
| Impayés > 1 an | 458 686 € TTC | — | 498 k€ | aligner (date de coupure différente) |
| Impayés échus | 1 935 922 € TTC / 2 339 | identique | 1,95 M€ | ok |
| Non facturé | 398 378 € stock / 137 338 € sur 12 mois | 398 378 € | ≈ 124 k€/an | expliquer stock vs annuel |
| Clients | 5 381 fiches | — | — | slide dit 5 259 clients : dire « 5 381 fiches, doublons compris » |

L'agent vérificateur des organisateurs va comparer README et app : ces écarts sont la façon la plus simple de perdre des points « chart honesty / data accuracy ».

---

## 6. Risques de disqualification restants

| Risque (docs/05 §3) | État | Ce qu'il faut faire |
|---|---|---|
| Localhost / installation requise | OK : Vercel, sans login | Vérifier toutes les pages en navigation privée à 1440 et 390 px, y compris `/contrat`, juste avant 17:15. |
| **Item de soumission manquant** | **Lien de démo absent** (README « à venir ») ; schéma à téléverser sur BuilderBase ; email participant 1 à corriger (« eugeniacshool ») | Produire la vidéo ≈ 2 min, lien public sans demande d'accès, dans le README et sur BuilderBase. |
| Chiffres codés en dur présentés comme du live | Faible : requêtes SQL réelles derrière chaque chiffre, agents en mode LLM | Formuler honnêtement le « texte de secours » de la démo et les 72 actions générées en lot à 11:49. Ne jamais dire « en direct » pour un chiffre calculé hors ligne. Vérifier que les nouvelles pages (Commercial, Pitch, Offre) ne contiennent aucun chiffre écrit à la main dans le code. |
| Projet antérieur | OK : commits du 19/12 uniquement, repo public `maximdprt/hackathon_kaoly-` à jour avec `origin/main` | Ne pas réécrire l'historique. |
| Incompréhension en Q&A | `docs/qa-jury.md` prêt (30 réponses) | Les deux équipiers répètent, surtout : origine de chaque chiffre, rôle du LLM vs SQL, prix et plafond 10 k€, règle des 6 semaines, garantie et main-d'œuvre. |
| Secrets publiés | `.env` et `.mcp.json` dans `.gitignore`, non suivis | Vérifier le dossier non suivi `web/public/illustrations/2.5d/` avant de l'ajouter (taille, aucune donnée sensible). |
| Script officiel | Non lancé à notre connaissance | `python scripts/check_submission.py --url https://brevane-os.vercel.app` depuis le repo officiel. |

---

## 7. Plan d'action pour les 4 heures restantes (soumission 17:30, finale 19:00)

Ordre de priorité : d'abord ce qui peut faire perdre la sélection, puis ce qui fait gagner des points, enfin le bonus.

| Créneau | Tâche | Critère visé | Qui |
|---|---|---|---|
| **13:30-14:00** | **Test manuel en navigation privée** des 11 pages + clics : dictée, Valider, Rejouer, Ctrl+K, filtres, rôles, `/contrat` imprimable, mobile 390 px. Lister les bugs. | Démo 35 | 1 personne |
| 13:30-14:15 | **Aligner les chiffres** : une seule source (les requêtes de l'app) ; corriger README, `data-findings.md`, `qa-jury.md` (tableau 5.13) ; arrondir tous les montants affichés (k€ ou euros entiers) ; corriger « 1 interventions », « 183,7 € ». | Démo, Archi | 1 agent |
| 14:00-14:45 | **Cockpit jamais à zéro** : afficher l'objectif avec le potentiel identifié (850 k€ / 1 M€) en barre secondaire, et le « 0 € validé » comme point de départ explicite ; ajouter le bloc « Ce qu'on vous a dit / ce que montrent vos données » (6 lignes du 3.4, liens source). | Démo, Créativité | 1 agent |
| 14:00-14:30 | **Nettoyer les noms clients à l'affichage** (« Le Le », majuscules Lyon) ou choisir une autre intervention pour `/demo` ; tri `/clients` par score par défaut ; dans `/agents`, mélanger les agents dans la vue par défaut. | Démo | 1 agent |
| 14:30-15:30 | **Reformuler résultat vs chiffre d'affaires** dans `/pitch` et `/offre` (marge pure du non-facturé, marge des contrats, capacité pour les contrôles F-gas) ; ajouter la réponse « 10 k€ » et « part au succès » dans l'offre ; option « pilote Lyon offert 30 jours » façon Kaoly. | Valeur 30 | 1 personne |
| 14:30-15:45 | **Bonus à fort impact si le temps le permet** : un agent « Où est mon technicien » qui prépare, pour chaque intervention du planning 1-5 décembre, le SMS d'heure d'arrivée au client (brouillon à valider, jamais envoyé), avec le chiffre 18,8 % des appels et 32 % de perdus le lundi. Répond à la phrase « I'll sign tomorrow ». Si ce n'est pas faisable proprement, le mettre en slide « phase 2 » plutôt qu'un écran à moitié fait. | Valeur, Créativité | 1 agent |
| **15:45-16:30** | **Vidéo de démo ≈ 2 min** : problème (Marion, 1 M€, sauvegarde) → Manon dicte → le bureau valide → cockpit → l'offre. Voix française ou sous-titres. Lien public (YouTube non répertorié ou Drive en lecture publique), tester en navigation privée. | Démo 35 (filtre de sélection) | 1 personne |
| 16:00-16:30 | **Mettre à jour le schéma d'orchestration** (écrans ajoutés, agents en lot + à la demande, modèles) ; README : lien de démo en haut, `/api/agents/health` cité comme preuve. | Archi 10 | 1 agent |
| 16:30-16:50 | Déployer, re-tester en navigation privée, lancer `check_submission.py`. Geler le code à 16:50. | Tous | les 2 |
| **16:50-17:15** | **BuilderBase** : corriger l'email, nom d'équipe, repo, URL, lien vidéo, nom du projet, description courte, téléverser le schéma (SVG + PNG). **Soumettre avant 17:15.** | Disqualification | 1 personne |
| 17:15-19:00 | Répéter le pitch de 3 min chronométré (le tableau 5.13 doit être réglé) et le Q&A à deux : chaque équipier doit pouvoir expliquer seul l'architecture, la source des chiffres, le prix. Ouvrir à l'avance `/demo`, `/` et `/offre` dans des onglets, avec « Rejouer la démo » prêt. | Finale | les 2 |

**Ne pas faire** : nouvelle refonte visuelle complète, nouvelles pages non testées après 16:30, promesses orales sur des fonctions absentes (envoi réel de mails ou SMS, fusion automatique des doublons).

**Phrase de pitch qui couvre les trois attentes du slide 7** : « Lundi, Lyon dicte ses bons et le bureau valide les factures, les garanties et les relances que les agents ont préparées. Ça nous coûte moins de 2 000 € par an à faire tourner, on le vend 1 178 € par mois plus 4 900 € de mise en place, sous le plafond de l'administratrice, et on ne gagne plus que sur l'argent réellement encaissé. Marion signe parce que la même équipe fait le travail des deux postes qu'on lui a refusés, sans un licenciement. »
