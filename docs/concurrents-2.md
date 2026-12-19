# Analyse concurrentielle, 2e passe : les nouvelles équipes du hackathon Kaoly (19/12/2026, vers 14 h 30)

> Lecture seule. Recherche par l'API GitHub publique (`kaoly`, `kaoly hackathon`, `kaoly-hack`, `brevane`, `hackathon_kaoly`, triés par mise à jour), clones `--depth 1` dans le scratchpad, **aucun script exécuté, rien installé**. Sites en ligne testés avec `curl` (code HTTP seulement). Dépôts hors sujet écartés (KaOS, kaos-rt, portfolios « Kao »…).
> Déjà couverts dans `docs/concurrents.md` : abdelaziz-lounes, ismaelmehdid, NgrimaldiN, ArthSogh, oarnettazar2006-arch/prome. Changements depuis 13 h UTC (voir § 0).
> `maximdprt/hackathon_kaoly-` = notre dépôt. `abhinxx/*` et `celinlin/*` = organisateurs.

## 0. Équipes déjà analysées : ce qui a bougé depuis 14 h

| Équipe | Commits depuis 14 h | Changement notable |
|---|---:|---|
| abdelaziz-lounes | 6 | Relook, « étapes IA visibles » sur le desk, bandeau d'impact sur le board, boîte de réception mobile. Rien de nouveau sur le fond. |
| ismaelmehdid | 10 | **Pivot** : un seul produit « répartiteur » (demande → technicien → pièces → devis) exposé en API HTTP, **serveur MCP** et **bot Telegram** ; majoration samedi +50 %. La simulation 3D n'est plus le cœur. |
| NgrimaldiN | 39 | Fusion des lots (UI, appli technicien, **ROI total** `lib/brevane/roi.ts`). Même thèse que nous, toujours le plus proche. |
| ArthSogh | 1 | Scénario démo agent (téléphone + back-office en direct, décision par Claude Haiku avec repli). |
| Prome | 5 | Durcissement de la dictée (pièces à commander, ce que le modèle propose et que le code rejette). |

Aucun ne justifie une nouvelle analyse complète.

## 1. Tableau des nouveaux dépôts

| # | Équipe / dépôt | Produit | En ligne | État |
|---|---|---|---|---|
| F | soheil1lotfi/brevane-brain | « Money brain » + 3 apps (client, technicien, bureau) | https://brevane.vercel.app (200) | Abouti, README complet |
| G | neurotheist/kaoly-ss (Safaa & Sara) | « Cockpit Brévane », 5 rôles, gouvernance stricte | https://kaoly-ss.vercel.app (200) | **Le plus abouti et le plus dangereux** |
| H | cyprienoudart/KAOLY | « Recette » : file d'actions cash du matin | https://kaoly-ruby.vercel.app (200) | Abouti, très rigoureux sur les chiffres |
| I | abestaev/brevane-os (Thermos) | Dictée → facture J0, recouvrement, kit camion, APK Android | https://brevane-os-three.vercel.app (200) | Abouti |
| J | fabianbirchh/brevane (Sitôt) | Panne client → bureau → technicien → facture, pièce probable | https://sitot.onrender.com (200) | Abouti |
| K | HamzaKashif023/brevane-customer-hub | Hub service client : « quand arrive mon technicien ? » | https://brevane-customer-hub.onrender.com (200) | Abouti, n8n + Twilio |
| L | adnane-errazine/brevane-2 (Monday Morning Joy) | Un ticket vu par 4 personnes, lien de suivi client | https://brevane-2-six.vercel.app (200) | En cours |
| M | aspekts/avant-depart | Annuler les revisites déjà résolues | https://avant-depart.vercel.app (200) | Niche |
| N | CaadriFR/brevane-v2 (Team 24) | Grille cochée → facture selon contrat | https://brevane-v2.vercel.app (200) | README minimal |
| O | elilourens/kaoly-brevane-brain | Agent de factures fournisseurs (PDF), anti-injection, backtest | aucune URL | Hors sujet Brévane terrain, pas de README racine |
| P | laynebuilds/paris-kaoly-hack | Kit préparé **avant** l'événement (gabarit README vide) | aucune URL | Risque « projet préexistant » |
| Q | amilkourd/kaoly-hack | README = copie du repo officiel ; code : landing + modèle ML `packages/ml` | aucune URL | Peu avancé |
| — | CaadriFR/team24-kaoly | 1 fichier | — | Vide |

## 2. Fiches par équipe

### F. soheil1lotfi — « Brévane 2.0 : the money brain »
- **Idée :** un « cerveau » unique Paris + Lyon et trois couches reliées par un même flux d'événements : chat client (FR, mobile), appli technicien (FR, voix), cockpit bureau (EN).
- **Fonctionnalités :** le client signale une panne et voit le technicien et l'heure d'arrivée ; la demande apparaît sur le téléphone du technicien (pièces à emporter, dictée) ; le rapport arrive au bureau qui valide les propositions. Résolution d'identité avec méthode et confiance par lien (5 381 → 5 259 clients ; 2 492 interventions Lyon laissées « ambiguës » plutôt que devinées). Contrôle « zéro perte de ligne » PASS.
- **Chiffres :** tableau des fuites « dans le plan 1 M€ » = **1,06 M€/an** (clients à pannes sans contrat 312 k€, contrats exprès perdus 188 k€, F-gas 154 k€, non facturé 143 k€, retours 124 k€ de capacité, renouvellements à venir 122 k€, garanties 18 k€) ; impayés 1,936 M€ et facturé à tort 82 k€ classés « cash, hors plan ». ⚠️ Ils comptent du chiffre d'affaires comme du « profit » : attaquable.
- **IA :** facultative, désactivée par défaut (badge « AI off · rules-based ») ; Claude via AI SDK pour rédiger. Upstash Redis pour les événements.
- **Offre :** A = 4 500 € + 900 €/mois ; B = 1 500 € + 15 % du cash récupéré. Coût réel affiché 30-75 €/mois. Pilote 5 techniciens en semaine 2.
- **Déploiement :** Vercel + Redis. Base SQLite en lecture seule embarquée.

### G. neurotheist — « Cockpit Brévane »
- **Idée :** fusionner les deux agences ; clients et techniciens **parlent**, des agents à permissions verrouillées **rédigent**, le code **calcule chaque euro**, un humain **signe**, tout est **journalisé**.
- **Fonctionnalités :** `/client` (note vocale → résumé, couverture, créneau, rien n'est envoyé avant « Confirmer ») ; `/tech` ; `/admin` en **5 guichets** (recouvrement, facturation, devis, service client, garanties) avec états « Prêt à signer / Besoin de vous / Bloqué / Pas encore » ; `/direction` avec **cascade résultat** (−660 k€ → chaque levier converti en effet sur le résultat avec marges signées par la DAF → ce qui manque) ; **score payeur A-D** et politique de relance par score (A/B : un rappel ; D : paiement en 2-3 fois, appel, mise en demeure, « Paiement d'abord » sur la fiche technicien pour les visites non urgentes) ; **mode fantôme** : moteur de facturation rejoué sur **28 347 factures Paris, 97,8 % d'accord à ±10 %** ; double signature dès 5 000 € ; export Sage/EBP ; `/dossier` = rapport d'une page pour l'administratrice ; `/console` grand écran.
- **IA :** Claude Opus 5.5 (sorties structurées), agents intake / field / matcher / forecast, chacun ne peut créer qu'un type d'objet (gatekeeper) ; anonymisation avant envoi ; Open-Meteo pour la prévision.
- **Offre :** contrat au résultat sous le plafond de 10 k€ (`/contrat`).
- **Déploiement :** Vercel + Upstash Redis ; pipeline pandas pré-calculé.

### H. cyprienoudart — « Recette »
- **Idée :** chaque matin, une **courte file d'actions cash** (bons non facturés, contrats qui expirent, litiges), chacune avec sa preuve jusqu'à la ligne source, validée par un humain, inscrite dans un journal chaîné SHA-256.
- **Chiffre clé (le plus intéressant de la journée) :** **les relances ne changent rien au paiement** : 91,4 % des factures relancées payées sous 6 mois contre 91,1 % sans relance ; à 90 j, 60,4 % contre 58,0 % ; **aucune facture impayée après 180 jours n'a jamais été payée** (502 factures). Ils classent donc les actions par **euros que l'action elle-même rapporte** (écart mesuré), pas par montant brut ; les litiges > 180 j valent 0 € et vont à la DAF.
- **Autres chiffres :** 613 visites Lyon non facturées (129,9 k€ HT sur 23 mois) ; contrats à durée fixe perdus 90,8 % sans proposition contre 36,2 % avec ; 72 expirent avant le 01/03/2027 (95 880 €/an).
- **IA :** Claude Haiku 5.5 (AI Gateway) structure la dictée, aucun LLM ne calcule d'argent. Page « Rejeu » : « si Recette avait tourné depuis décembre 2024 ».
- **Offre :** 4 900 € + **390 €/mois** + **4 % du cash encaissé seulement là où il ne serait pas venu sans Recette** ; **sortie si objectifs manqués à 8 semaines**.
- **Déploiement :** Vercel + Upstash ; JSON pré-calculés régénérés par `build.py`.

### I. abestaev — « Brévane OS » (Thermos)
- **Idée :** le technicien dicte, Brévane facture le jour même ; la DAF relance en un clic ; chaque camion reçoit les pièces qui lui manquent.
- **Fonctionnalités :** `/recouvrement` (Sage + EBP unifiés, classement montant × ancienneté, enseignes regroupées, relance rédigée) ; appli technicien Expo + **APK Android** (tournée 1-5 déc., itinéraire Google Maps, géocodage api-adresse.data.gouv.fr) ; `/kit` (kit par camion < 10 k€ : 981 retours évités/an, 1 700 h libérées).
- **Chiffres :** Lyon ne facture pas **27 %** (périmètre différent du nôtre) ; 1,9 M€ échus dont 873 k€ > 90 j ; 734 factures jamais relancées ; devis en 2 j acceptés 42 % contre 24 % après 20 j ; retours 21 % des deux côtés.
- **IA :** Mistral Voxtral (transcription) + Mistral Medium (extraction de références dans une liste fermée) ; prix en code.
- **Offre :** non chiffrée dans le README.
- **Déploiement :** Vercel + Neon Postgres.

### J. fabianbirchh — « Sitôt »
- **Idée :** une panne va du client au bureau, au technicien et à la facture, **avec la bonne pièce dans le camion**.
- **Fonctionnalités :** le client décrit la panne → panne et pièces probables (modèle appris sur l'historique, **pièce manquante dans le top 3 : 71 %** sur des visites non vues) ; le bureau confirme qui part (distance, pièce, charge) ; le technicien dit ce qu'il a fait (Haiku) ; facture ; le modèle apprend de chaque visite confirmée ; le client dit si ça marche.
- **Chiffres :** ≈ 131 k€ non facturés sur 12 mois ; premier passage 68 % ; DSO 72 j ; leur prix colle aux vraies factures à 98 % Paris / 90 % Lyon.
- **IA :** Claude Haiku 5.5, ≈ 0,0006 $ par rapport ; boutons de secours sans modèle.
- **Déploiement :** Render, serveur Python sans dépendance.

### K. HamzaKashif023 — « Hub service client »
- **Idée :** répondre à « quand arrive mon technicien ? » **avant** que le client appelle.
- **Fonctionnalités :** client 360 Paris + Lyon ; frise de l'intervention construite uniquement sur des enregistrements réels (pièce commandée → reçue → visite fixée → technicien en route → terminé) ; **e-mails de statut automatiques** via n8n → Gmail (boîte de démo) ; agent d'appel (transcription → changement de planning) ; fiche appelant qui s'ouvre avant de décrocher (Twilio → n8n) avec alertes (contrat expiré, F-gas dû).
- **Chiffres :** 32 % d'appels perdus lundi 8-10 h ; 50 % des appels sans motif ; `suivi_intervention` = 1er motif (38 % des motifs renseignés) ; 12 % des appels viennent d'un client qui a déjà appelé le jour même ; **22 des 43** interventions « attente pièce » attendent une pièce que **l'autre magasin** a en stock.
- **IA :** OpenAI (JSON strict, transcription). **Déploiement :** Render.

### L. adnane-errazine — « Brévane 2.0 » (Monday Morning Joy)
- Un ticket par demande vu par 4 personnes. **Lien de suivi client `/suivi/...` sans compte** (statut + créneau ; un code à 4 chiffres affiche la facture validée) ; le planificateur voit le message qui partirait. `/planning` avec alertes (client sous contrat servi après un moins urgent, pièce absente du camion). Mistral Voxtral + Mistral Small. Vercel + Supabase. README « en cours ».

### M. aspekts — « Avant Départ »
- Avant une revisite, vérifier qu'une intervention ultérieure n'a pas déjà réglé la panne avec la pièce attendue → proposer de libérer le créneau (jamais automatiquement). **22 revisites sur 95** candidates. Neon, gpt-5.4-mini optionnel. Très honnête, mais périmètre minuscule.

### N. CaadriFR — « chaque intervention payée » (Team 24)
- Le technicien coche une grille, la facture est calculée selon le contrat ; un agent récupère l'argent perdu pour la présidente. Neon + AI Gateway. README de 10 lignes, pas de chiffre.

### O / P / Q. elilourens, laynebuilds, amilkourd
- **elilourens** : agent d'intake de factures **fournisseurs** PDF, défense anti-injection à 3 couches, vérificateur adversarial, backtest. Technique, mais hors des attendus (pas l'entreprise terrain, pas d'URL).
- **laynebuilds** : premier commit = kit préparé avant l'événement (file d'approbation, journal, outils d'agents) ; README encore gabarit. Risque d'élimination « projet préexistant ».
- **amilkourd** : README copié du repo officiel, une landing et un modèle de prédiction ML. Pas de produit en ligne.

## 3. Ce que les concurrents vont montrer au jury (et que le jury verra donc ailleurs)

- Au moins **4 équipes** (F, G, K, L) ont une **face client** (chat, note vocale, lien de suivi). Sentinel n'en a pas.
- Au moins **3 équipes** (G, H, F) mesurent la **justesse de leur moteur** sur l'historique et l'affichent.
- **H** a une démonstration chiffrée qui fragilise tout le monde sur les relances (dont nous).
- Les prix observés : 390 à 900 €/mois, mise en place 1 500 à 4 900 €, part au succès 4 à 15 %. Notre 1 200 €/mois est **le plus cher** des abonnements affichés : à défendre.

## 4. À prendre ou pas (sévère)

Critères : (1) répond aux attendus officiels (35 démo / 30 valeur business / 25 créativité / 10 orchestration ; vraies données ; utilisable par des non-techniciens ; zéro embauche) ; (2) absent de Sentinel (vérifié dans `README.md` et `web/app/**`) ; (3) renforce le pitch devant des CEO.

### Retenu 1. Lien de suivi client « Où en est mon intervention ? » — impact **H**, effort ≈ **50 min**
- **Pourquoi :** c'est la 3e question de Marion au CODIR (« l'IA peut-elle absorber la charge du service client ? », 2 recrutements refusés). « Où est le technicien ? » = 18,8 % de tous les appels (notre propre chiffre) et 32 % d'appels perdus le lundi. Sentinel n'a **aucune face client** alors que 4 concurrents en ont une. C'est aussi une ligne de pitch simple : « un appel sur cinq disparaît ».
- **Impact :** valeur business (heures de service client rendues sans embauche) + démo (on ouvre le lien sur un téléphone).
- **Spec :** page publique `/suivi/[plan_id]` (mobile, FR, sans compte), lue sur `interventions_planifiees` du 1-5/12 : client, machine, créneau, technicien (prénom seulement), étapes réelles (demandée → pièce attendue/reçue → visite planifiée → terminée) ; étape non atteinte = grisée, jamais inventée. Côté bureau, sur la fiche client et dans `/m/bureau` : bouton « Copier le SMS de suivi » qui affiche le texte qui partirait (« Bonjour, votre technicien passe jeudi entre 8 h et 10 h : brevane.fr/suivi/… »), **rien n'est envoyé**. Un KPI sur le cockpit : « appels “où est le technicien” évitables : 18,8 % ». Pas d'n8n, pas de Twilio.

### Retenu 2. Relances classées par **encaissement réellement attribuable** + part au succès sur l'incrémental — impact **H**, effort ≈ **40 min**
- **Pourquoi :** l'équipe H montre sur les vraies données que les relances ne changent presque rien (91,4 % contre 91,1 % payées sous 6 mois) et qu'**aucune facture impayée après 180 j n'a jamais été payée**. Un juré qui a vu leur démo nous demandera : « vous prenez 10 % d'un argent qui serait rentré de toute façon ? ». Sentinel affiche 1,94 M€ échus et touche 10 % de « ce qui est récupéré » : c'est exactement l'objection. Les organisateurs ont dit « We will check your claims » et « whether you undersell or oversell, we'll ask you why ».
- **Impact :** crédibilité business (30 pts) ; transforme une faiblesse en preuve de sérieux.
- **Spec :** (a) requête à refaire nous-mêmes sur `factures` (taux de paiement sous 6 mois des factures échues de 30, 90, 180 j, relancées ou non) avant d'afficher quoi que ce soit ; (b) dans `/cash` onglet Impayés, tri par défaut « encaissement attendu » = montant × taux mesuré de la tranche d'âge ; factures > 180 j sorties de la file de relance et marquées « contentieux / décision DAF » ; (c) sur `/offre` et `/contrat` : la part au succès sur les impayés ne porte que sur les factures **> 90 j** (ou sur l'écart mesuré), pas sur tout l'encaissé ; la part au succès reste pleine sur le non facturé et les garanties (là, sans l'outil, l'argent ne rentre jamais). Une phrase de pitch : « on ne se paie pas sur l'argent qui serait venu tout seul ».

### Retenu 3. « Le moteur de facturation rejoué sur l'historique » affiché dans l'app — impact **M-H**, effort ≈ **30 min**
- **Pourquoi :** G (97,8 % à ±10 % sur 28 347 factures) et J (98 % / 90 %) en font une preuve de démo. Sentinel a déjà mesuré l'écart (ratio 1,00 Paris, 0,93 Lyon, README § 9) mais **ne le montre nulle part dans l'app**. Pour le critère « démo, preuve live » et la règle « chiffres codés en dur = éliminatoire », c'est la preuve que la facture du bon vocal est juste.
- **Impact :** démo (35) + orchestration/vérification (10) ; quasi gratuit car le calcul existe.
- **Spec :** requête SQL (dans `lib/queries`) qui recalcule avec la grille 2026 les factures d'intervention réelles et renvoie la part à ±10 % par site ; badge `Evidence kind="mesure"` à côté de la facture du jour sur `/technicien` et `/demo` : « Notre calcul tombe à ±10 % de la vraie facture dans X % des cas (Paris) / Y % (Lyon) » + lien `<Src sql>`. Ne pas reprendre leurs chiffres : recalculer.

### Retenu 4 (seulement si 1 à 3 sont faits). Cascade « du −660 k€ au +1 M€ » sur le cockpit — impact **M**, effort ≈ **45 min**
- **Pourquoi :** c'est la question n° 1 de Marion (« où on perd de l'argent, avec un chiffre ») et la présentation que lira l'administratrice. Sentinel sépare déjà résultat / trésorerie / potentiel et montre une barre « % de l'objectif », mais ne convertit pas les leviers en effet sur le résultat. G le fait avec des marges signées par la DAF.
- **Spec :** un graphique en cascade simple sur `/` (rôle Marion) : résultat 2026 −660 k€ → + non facturé (12 derniers mois, marge 100 %) → + garanties → + retours évités (heures × coût horaire) → + F-gas et contrats convertis avec une **marge hypothèse affichée et modifiable** (badge « Simulé ») → écart restant jusqu'au plan. Les impayés n'y entrent jamais (trésorerie). Si on n'a pas de coût horaire sourcé, ne pas le faire.

### Rejeté (une ligne chacun)
- **Score payeur A-D + « Paiement d'abord » sur la fiche technicien** (G) : bon, mais redondant avec le Retenu 2 et touche au service client sensible ; à garder comme phrase de vision, pas à coder.
- **Chat client / note vocale client** (F, G) : le lien de suivi (Retenu 1) donne 80 % de la valeur pour 20 % de l'effort ; un chatbot est ce que le jury a dit ne pas vouloir.
- **E-mails automatiques n8n, Twilio, fiche appelant** (K) : dépend d'intégrations externes, fragile en démo live, et contredit notre règle « rien ne part sans validation ».
- **Journal chaîné SHA-256** (H) : gadget technique, aucun CEO ne l'achète ; notre journal daté et signé suffit.
- **Double signature dès 5 000 €, gatekeeper par type d'objet, matrice de permissions** (G) : bonne gouvernance mais invisible en 3 minutes ; à citer à l'oral, pas à coder.
- **APK Android** (I) : notre `/m` responsive couvre le besoin ; un APK n'apporte rien au jury qui teste en 1 clic.
- **Kit camion par technicien < 10 k€** (I) : déjà dans Sentinel (`/atelier` vue « Kit camion »).
- **Devis envoyés sous 2 j acceptés 42 % contre 24 %** (I) : déjà dans Sentinel (`/devis`, KPI délai d'envoi).
- **Pièces probables à partir de la description client, modèle qui apprend** (J) : demande une face client et un modèle à valider ; trop long pour l'après-midi.
- **Pièce disponible dans l'autre magasin** (K : 22/43) : déjà couvert par « À débloquer » dans `/atelier` (magasin + camion de collègue) ; vérifier seulement que le magasin de l'autre site est bien pris en compte.
- **Libérer les revisites déjà résolues** (M) : 22 cas sur 95, trop petit pour un CEO.
- **Prévision météo, console grand écran, export Sage/EBP** (G) : gadgets ou détail d'intégration.
- **Rejeu « si l'outil avait tourné depuis 2024 »** (H) : séduisant mais réclame des hypothèses d'encaissement qu'on ne peut pas prouver (notre README le dit : pas de colonne « Encaissé ») ; risque « chiffres simulés présentés comme réels ».
- **Rapport d'une page pour l'administratrice** (G `/dossier`) : `/contrat` et `/pitch` couvrent déjà l'administratrice ; ajouter une page de plus diluerait.
- **Offre « succès seulement » (1 500 € + 15 %)** (F) ou **sortie à 8 semaines** (H) : notre contrat est déjà résiliable chaque mois sans engagement ; la seule correction utile est celle du Retenu 2.

## 5. Arguments de pitch à préparer face à ces équipes

- **Prix :** notre abonnement (≈ 1 200 €/mois) est au-dessus de F (900 €) et H (390 €). Défense : 62 techniciens équipés, bon vocal + facture du jour + garantie, et un abonnement inférieur à 1 % du non facturé récupérable. Si le jury pousse, l'argument du Retenu 2 (succès seulement sur l'incrémental) montre qu'on ne surfacture pas.
- **Chiffres comptés comme « profit » chez F** (1,06 M€ incluant F-gas et contrats) : nous séparons résultat, trésorerie et chiffre d'affaires ; c'est un avantage à dire.
- **Lyon « 27 % non facturé » chez I** contre notre 10,5 % : périmètres différents (règle des 6 semaines, interventions « facturables ») ; être prêt à expliquer notre définition en une phrase.
