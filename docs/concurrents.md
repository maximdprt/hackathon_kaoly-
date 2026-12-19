# Analyse concurrentielle : les autres équipes du hackathon Kaoly (19/12/2026)

> Lecture seule, faite le 19/12 vers 14 h sur des clones `--depth 1` (aucun script exécuté, rien installé). Les dépôts bougent toute la journée : ce qui suit est une photo à l'instant T. Les sites en ligne ont été ouverts avec `curl`, sans connexion.
> Nos chiffres de référence : `docs/spec/02-data-contract.md` § 12 (au 01/12/2026).

| Équipe | Dépôt | En ligne | État |
|---|---|---|---|
| A. « AI desk » (abdelaziz-lounes) | github.com/abdelaziz-lounes/kaoly-hackathon | Aucune URL (README : `your-app.vercel.app`, gabarit) | Code réel mais petit (≈ 900 lignes Python + 3 gabarits HTML). README à moitié rempli |
| B. « One visit » (ismaelmehdid) | github.com/ismaelmehdid/kaoly-hackathon | https://kaoly-hackathon-ruddy.vercel.app (200, en ligne) | Le plus abouti côté démo visuelle : simulation 3D + 5 pages outils + bot Telegram |
| C. « Brévane 2.0 » (NgrimaldiN) | github.com/NgrimaldiN/Kaoly-Hackathon-Brevane | https://brevane-2-0.vercel.app (200) + app technicien https://brevane-terrain.vercel.app (200, app Expo web) | **Concurrent le plus proche de nous** (même thèse : bon dicté → facture juste, garantie, devis, relance ; même persona Marion). Très outillé |
| D. ArthSogh | github.com/ArthSogh/kaoly-hackathon | Aucune URL dans le README (README de 2 lignes) | Code Next.js réel (7 écrans + graphe de connaissance), aucune doc |
| E. « Prome » (oarnettazar2006-arch) | github.com/oarnettazar2006-arch/prome | https://prome-plum.vercel.app (200) | Moteur sérieux, README « travail en cours » |

Aucun dépôt n'est vide ou privé.

---

## A. abdelaziz-lounes : l'accueil SAV par e-mail (« AI desk »)

- **Idée centrale :** l'e-mail de panne arrivant sur `sav@` est lu par l'IA, le client / la machine / le contrat sont retrouvés, les 3 pièces probables et le technicien qui porte déjà la pièce sont proposés, une réponse en français est rédigée ; un humain approuve.
- **Utilisateur :** chargé(e) SAV et planificateur (Paris + Lyon) ; un commercial valide la « boîte ventes ».
- **Fonctionnalités :**
  1. *Desk* (`/`) : coller / choisir un e-mail → fiche pré-remplie (client, machine, contrat, top 3 pièces, technicien, brouillon de réponse) → bouton Approuver (stocké en localStorage, « rien n'est envoyé »).
  2. *Monday board* (`/board`) : les **43 interventions bloquées « en attente de pièce »** du 1-5/12, dont **21 débloquables aujourd'hui** depuis le magasin (15) ou le camion d'un collègue de la même agence qui travaille ce jour-là (6). Un clic par transfert.
  3. *Sales box* (stretch) : contrôle d'étanchéité dû hors contrat, remplacement R404A, renouvellement dû.
- **Données / chiffres :** 32,1 % d'appels perdus lundi 8-10 h (= nous) ; 4 739 appels manqués jamais rappelés sous 24 h ; 15 201 appels « quand vient le technicien ? » ; **1 visite de dépannage sur 5 est un second passage** (20,5 % Paris, 20,9 % Lyon), 72 % à cause d'une pièce ; ≈ 9 600 h-technicien/an en retours (≈ 6 ETP) ; kit camion 2019 : 9 des 40 pièces les plus utilisées, 27 % d'emplacements vides ; 3 321 machines hors contrat dues pour contrôle (≈ 476 k€). **Cohérence :** F-gas plus bas que notre 3 553 / 568 480 € (autre règle et autre prix unitaire ; même ordre de grandeur). Le reste est compatible (nos 68,7 % de réparé au 1er passage ≈ leurs 20 % de seconds passages + les échecs non liés à la pièce).
- **IA :** 2 appels Claude (`claude-opus-5-5`, SDK `anthropic`, sortie JSON contrainte) : `read_email()` (extraction) et `draft_reply()` (rédaction). Tout le reste est une recherche dans un `brain.json` pré-calculé (≈ 5 Mo). Pas d'orchestration multi-agents.
- **Interface :** FastAPI + Jinja + Pico.css, 3 pages. Sobre, « fait main ».
- **Offre / prix :** aucune.
- **Déploiement :** prévu sur Vercel (`vercel.json`, maxDuration 60 s) ; aucune URL publiée.
- **Points forts :** un problème très concret et vérifiable (43 → 21 débloquées), chiffres sourcés fichier par fichier, IA limitée à 2 étapes lisibles.
- **Points faibles :** périmètre étroit (pas de cash, pas de terrain), pas d'URL, README gabarit, pas de base de données, rien n'est persistant.

## B. ismaelmehdid : « One visit: everything done, everything billed »

- **Idée centrale :** avant la visite, prédire la pièce à emporter et regrouper la maintenance due chez le même client ; après, demander au technicien sur **Telegram** ce qu'il a posé et préparer la ligne de facture.
- **Utilisateur :** planificateur, technicien (Telegram), facturation.
- **Fonctionnalités :**
  1. **Simulation 3D** (page d'accueil, three.js) : rejeu de 2 ans de visites réelles dans une ville stylisée, avant / après ; on coche des solutions et on voit trajets, heures et euros changer.
  2. *Parts* : 3 pièces les plus probables, stock camion + magasin, liste de préparation.
  3. *Combine visits* : créer une intervention et y ajouter la maintenance due chez ce client sous 30 jours.
  4. *Billing check* : 429 pièces posées non facturées à Lyon à revoir, approuver, exporter les lignes de facture.
  5. *Bot Telegram* : chat technicien sur les vrais jobs de Lyon 1-5/12 (aperçu dans la page si pas de jeton).
  6. *Winter plan* : déplacer la maintenance due vers octobre-avril, exporter le plan.
- **Données / chiffres :** **89 157 € de pièces posées à Lyon sur 429 factures qui ne facturaient que main-d'œuvre + déplacement** (« Proven ») ; 2 096 visites planifiées Paris à < 30 j d'une autre visite au même client, 527 compatibles avec la journée du 1er technicien (simulé) ; 1 312 h de maintenance faites en juillet-août 2026 ; **bonne pièce dans le top 3 pour 64 % des jobs « pièce manquante »** (données non vues) ; 5 883 / 24 003 dépannages Paris finis en « pièce à commander ». Chaque chiffre porte un label Proven / Measured / Simulated à l'écran. **Cohérence :** leur « pièces posées non facturées » est une fuite **distincte** de nos 1 859 interventions non facturées (eux : facture existante mais sans la pièce). Compatible, cumulable en partie.
- **IA :** Claude `claude-opus-5-5` (fetch direct + fallback serveur) uniquement dans le bot pour choisir parmi des pièces candidates du catalogue ; toute référence hors catalogue est rejetée. Le reste = pipelines Python (modèle de prédiction de pièces par comptage). Build : 1 orchestrateur (Fable 5.2) + 9 sessions parallèles Opus/Sonnet en worktrees, contrat `CONTEXT.md`.
- **Interface :** HTML/JS statique, anglais (!), une scène 3D spectaculaire.
- **Offre / prix :** aucune.
- **Déploiement :** en ligne, statique Vercel ; bot Telegram via `api/telegram.js`.
- **Points forts :** le « wow » visuel 3D, l'honnêteté (labels Proven/Simulated, script `check_pitch_numbers.py`), une fuite d'argent prouvée et chiffrée au centime.
- **Points faibles :** interface en anglais pour un jury français et des techniciens lyonnais ; pas de cockpit dirigeant, pas d'impayés, pas d'offre commerciale ; pas de base de données ; « ne revendique aucun gain » (prudent, mais moins vendeur).

## C. NgrimaldiN : « Brévane 2.0 » (Kaoly × Brévane) — concurrent direct

- **Idée centrale :** Brévane garde ses outils ; une mémoire commune Paris + Lyon et des agents au-dessus. Le technicien dicte son bon dans la camionnette → facture juste, réclamation de garantie, visite planifiée ou devis le jour même ; chaque euro calculé par le code et validé d'un tap.
- **Utilisateur :** technicien (app mobile), bureau, Marion la PDG (« Bonjour Marion, voici ce que les agents ont préparé ce matin »).
- **Fonctionnalités :**
  1. **Landing « cas client Kaoly »** qui copie le design system de kaoly.fr (logo Kaoly, couleurs, police Geist) : « Les fuites », « La méthode », « Le produit », « L'offre », FAQ.
  2. **App technicien séparée** (Expo / React Native, export web) : `/dicter?job=PLAN-…` → note vocale → bon rangé sur le bon client et la bonne machine.
  3. **Bureau** (`/bureau`) : fil d'actions préparées (relances, factures, renouvellements, devis).
  4. **Console** : `actions` (tableau d'actions), `appels` (rejeu d'appels), `gains` (tableau des gains), `planning`, `sources` (histoire des sources), `terrain`.
  5. **Planning optimisé** (`/planning`) : solveur OR-Tools hors ligne, plans par jour 1-5/12, re-planification « live » par un agent Pydantic AI qui utilise le solveur comme outil ; `publish_plan` / `order_parts` après validation du manager.
  6. **« Outils » simulés** (`/outils/crm`, `compta`, `messagerie`, `teams`, `whatsapp`, `standard`) : de faux Sellsy, Sage/EBP, Outlook, Teams, WhatsApp, Aircall où l'on voit les actions des agents **atterrir dans les outils que Brévane utilise déjà** ; route WhatsApp `envoyer` + webhook.
  7. Agents métier (`ml/agents`) : invoice (facture oubliée, facture à tort, garantie), quote (devis à envoyer / à relancer), collections (relances), contracts (renouvellements), orchestrateur ; « number gate » qui refuse tout montant ou date non calculé par le code.
- **Données / chiffres (landing) :** 114 k€/an de travail jamais facturé (564 bons, dont 86 k€ à Lyon ; 316 k€ sur 24 mois) ; **83 k€/an facturés à tort à des clients sous contrat (549 factures)** ; 70 % des garanties jamais réclamées, 19 719 €/an d'avoirs perdus ; **10 029 h de techniciens en retours faute de pièce = 284 k€/an** ; 144 k€ de contrats perdus faute de relance (44 % des exprès) ; 1,02 M€ de trésorerie à libérer (DSO 67 j → 45 j) ; « ce matin » : 1 001 relances jamais faites (832 k€ TTC), 328 bons encore facturables (68 k€ HT), 34 devis prêts jamais envoyés (527 645 € HT), 80 renouvellements à envoyer (105 970 €/an). Médiane de facturation : 15 j sur papier vs 1 j avec l'app Paris ; devis acceptés 42 % si envoyés sous 2 j. **Cohérence avec notre § 12 :** très proche. Non facturé : eux 316 k€/24 mois vs nous 398 k€/≈23 mois (ils excluent > 6 semaines / autre fenêtre) ; impayés 2 380 · 1,98 M€ vs nos 2 339 · 1,94 M€ ; DSO 67 j = nous ; garanties 30 % vs nos 29 % ; contrats exprès 144 k€ = nos 144 380 €. **Seuls chiffres qu'ils ont et pas nous : facturé à tort (83 k€/an), retours faute de pièce (284 k€/an), devis jamais envoyés (527 k€).**
- **IA :** honnêtement annoncée comme surtout **hors ligne** : les 28 brouillons sont écrits à l'avance par Sonnet (`claude -p`), 8 notes pré-calculées par Haiku ; les agents runtime sont des boucles Pydantic AI avec une **politique scriptée (FunctionModel, sans LLM)**. Lecture de la note vocale par Haiku « seulement sur le réseau de l'équipe ». Build : orchestrateur Opus + sous-agents Sonnet, 6 lots / 6 branches / tickets GitHub, 4 « moniteurs de critères » (démo 35 %, valeur 30 %, créativité 25 %, archi 10 %), agents `jury-simule`, `red-team-agents`, `chasseur-de-wow`.
- **Interface :** la plus « marketing » : landing éditoriale façon Kaoly, console shadcn, app mobile native-like.
- **Offre / prix :** « **Gratuit jusqu'au premier agent. Ensuite, un forfait.** » Pour commencer 0 € (fiche parlée à Lyon installée en 48 h, lecture seule de Sellsy/Sage/EBP) ; Formule Agents (forfait mensuel par agent, sans frais de mise en place) ; Formule Ingénieur IA. Aucun montant chiffré.
- **Déploiement :** 2 apps Vercel en ligne.
- **Points forts :** même histoire que nous, très bien racontée ; la scène « l'action atterrit dans le vrai Sellsy / WhatsApp » ; le planning avec solveur ; la FAQ objections (CNIL, sauvegarde, « l'IA peut-elle se tromper sur un montant ») ; se présenter comme un cas client Kaoly flatte le jury.
- **Points faibles :** IA quasi absente au runtime (brouillons pré-écrits, politique scriptée) : un juré qui teste une entrée nouvelle verra du figé ; pas de prix chiffré ; pas de base de données live (JSON statiques) ; README non rempli (nom d'équipe, liens démo en gabarit) ; pas de F-gas, pas de conversion en contrat ; pas de nom de produit.

## D. ArthSogh : outil de pilotage + graphe de connaissance

- **Idée centrale :** un « outil de pilotage » Brévane bâti sur un **graphe de connaissance** (185 014 fiches, 409 178 liens tirés des 20 exports, SQLite), avec un cycle complet support → technicien → compte rendu → facture.
- **Utilisateur :** support / planification, technicien, gestion des factures.
- **Fonctionnalités :**
  1. `/kg` « La mémoire de Brévane » : carte interactive du graphe Paris + Lyon, clic sur un point pour explorer ; API `/api/kg/[tool]` (5 petits outils pour un agent).
  2. `/support` : saisie d'intervention + pièces nécessaires.
  3. `/terrain` : **compte rendu dicté** (micro du navigateur), extraction des champs, stock du prototype en localStorage.
  4. `/gestion` : factures générées depuis les comptes rendus (moteur `pricing.ts` qui applique grille 2026 + couverture Essentiel/Confort/Premium ; « l'IA ne calcule jamais un prix »), e-mail de facture.
  5. `/agenda` : interventions à replanifier, nouvelle revisite.
  6. `/tournee` : **tournée géographique du technicien** et position estimée.
  7. `/technicien` : planning par technicien.
- **Données / chiffres :** profilage complet des 20 fichiers (lignes, clés, taux de jointure 100 %) ; pas de chiffre business mis en avant.
- **IA :** `/api/ask` = appel brut `claude-opus-5-5` sans contexte ni outils (simple chat) ; `/api/extraire` pour la dictée. Tests unitaires (vitest) sur pricing, facture, tournée.
- **Interface :** Next.js, sobre, français.
- **Offre / prix :** aucune. **Déploiement :** `vercel.json` présent, aucune URL publiée.
- **Points forts :** le graphe visuel (effet « mémoire de l'entreprise »), la tournée cartographiée, le moteur de prix testé.
- **Points faibles :** aucun README, aucun chiffre d'impact, aucun récit pour le jury, pas d'URL, chat IA générique.

## E. Prome (Oscar & Amdy) : l'appel client, le brief technicien et la boucle d'apprentissage

- **Idée centrale :** « Prome écoute, propose, et apprend de chaque réparation. » L'appel client est transcrit en direct → fiche + gravité ; 3 pièces probables + où elles sont + technicien ; brief audio au technicien ; compte rendu en une phrase ; des « leçons » testées sur l'année passée et gardées seulement si elles améliorent les suggestions.
- **Utilisateur :** équipe appel et planning, technicien (téléphone), présidente, « journal de nuit » sur grand écran.
- **Fonctionnalités :**
  1. `/appel` : un juré appelle en jouant le client (Crêpes & Co, `EQ-242112`), il raccroche et la fiche, la gravité argumentée, les 3 pièces, leur emplacement et le technicien sont prêts.
  2. `/technicien` (cadre téléphone) : brief audio (« qui est venu, pourquoi, ce qui a été changé »), alerte panne répétée (pompe changée 3 fois en 6 mois, 13 visites par 11 techniciens), compte rendu dicté.
  3. `/direction` : **une seule décision** avec prix et effet : « 9 931 € de pièces (15 références) pour compléter les camions, ≈ 300 retours évités » (sous le seuil de 10 k€).
  4. `/journal` : les règles testées, gardées ou rejetées (apprentissage mesuré : 57 % → 71 % de bonne pièce dans le top 3).
  5. API : `/api/appels`, `/api/machines/[id]/brief`, `/api/apprentissage/examen`, `/api/decisions`, `/api/propositions`, `/api/comptes-rendus`.
- **Données / chiffres (CHIFFRES.md, très riche) :** 69 % Paris / 68 % Lyon au 1er passage (= nous) ; 2 020 prestations jamais facturées > 6 sem. ≈ 418 k€ HT + 331 < 6 sem. ≈ 68 k€ (≈ nos 398 k€) ; **629 factures Lyon facturées à tort à des clients sous contrat ≈ 94 k€** ; 1,94 M€ TTC d'échus dont 804 k€ jamais relancés (= nos 1,94 M€) ; 223 contrats perdus 306 k€/an (tous contrats, pas seulement exprès) ; devis : 8 j en moyenne, 42 % acceptés sous 2 j vs 24 % après 20 j ; garanties 65 / 219 réclamées (≈ nos 72 / 247) ; kit camion : pièce à bord dans 25 % des cas ; 283 fois la même pièce reposée sur la même machine en < 1 an (technicien différent 96 %) ; **contre-résultats** : renvoyer le même technicien ne change rien (69 % vs 69 %), pas d'effet domino. **Cohérence :** bonne avec nos chiffres.
- **IA :** moteur sur un **Mac local en haut de l'amphi** (modèles locaux), secours Claude puis règles simples ; transcription voix ; gravité / pièces / technicien = calculs explicables (comptage). Garde anti-injection sur l'appel (`guard.ts`).
- **Interface :** Next.js + shadcn, thème clair (bureau) / sombre (terrain, journal), cadre téléphone ; français.
- **Offre / prix :** « Prix à fixer » (non fait à 13 h 30).
- **Déploiement :** https://prome-plum.vercel.app en ligne (page d'accueil avec 4 espaces).
- **Points forts :** la démo « un juré appelle » (participation du jury), la panne répétée racontée sur une vraie machine, la boucle d'apprentissage mesurée, l'honnêteté (contre-résultats publiés), la décision unique < 10 k€ pour la présidente.
- **Points faibles :** pas de cash (impayés, facturation, garanties, contrats hors périmètre volontairement) ; dépend d'un Mac et d'un tunnel sur scène ; prix absent ; README « travail en cours ».

---

## Tableau fonctionnalité × équipe (vs Sentinel)

Légende : ● fait / visible · ◐ partiel ou simulé · — absent

| Fonctionnalité | **Sentinel (nous)** | A. AI desk | B. One visit | C. Brévane 2.0 | D. ArthSogh | E. Prome |
|---|---|---|---|---|---|---|
| Cockpit dirigeant chiffré, chaque € relié à sa source | ● `/` + `/source` | — | ◐ (labels Proven) | ● landing + bureau | — | ◐ `/direction` |
| Fiche client 360 | ● `/clients` | ◐ (dans la fiche e-mail) | — | — | ◐ via graphe | — |
| Parc machines / F-gas (contrôles dus, campagne) | ● `/machines` | ◐ (sales box) | — | — | — | — |
| Pipeline commercial (conversion en contrat, renouvellements) | ● `/commercial` | ◐ | — | ● (renouvellements, devis) | — | — |
| Cash : impayés, relances | ● `/cash` | — | — | ● | — | — |
| Interventions non facturées | ● | — | ● (pièces non facturées Lyon) | ● | ◐ | — |
| Garanties fabricant | ● | — | — | ● | — | — |
| **Facturé à tort (clients sous contrat)** | — | — | — | ● (83 k€/an) | ◐ (moteur de couverture) | ◐ (chiffré) |
| **Devis jamais envoyés / relance devis** | — (devis seulement dans le bon) | — | — | ● (34 devis, 527 k€) | — | — |
| Agents IA multiples avec circuit Détecté → Préparé → Validé | ● `/agents` | ◐ (2 appels) | — | ◐ (scriptés, brouillons pré-écrits) | — | ◐ |
| Service client par SMS / messagerie | ● (agent SMS) | ● (e-mail) | ◐ (Telegram technicien) | ◐ (WhatsApp simulé) | — | — |
| Accueil appel téléphonique en direct | — | — | — | ◐ (rejeu d'appels) | — | ● (appel live) |
| Bon d'intervention dicté (vocal) | ● technicien | — | ◐ (chat Telegram) | ● | ● | ● |
| **Prédiction des 3 pièces à emporter + où est le stock** | — | ● | ● | ◐ | ◐ | ● |
| **Jobs bloqués « attente pièce » débloquables (stock magasin / camion collègue)** | — | ● (43 → 21) | ◐ | ◐ (order_parts) | — | ◐ |
| **Planning / tournée optimisés, regroupement de visites** | — | — | ● (combine + hiver) | ● (OR-Tools) | ● (tournée carte) | — |
| **Brief technicien avant visite / alerte panne répétée** | — | — | — | — | — | ● |
| **Décision « kit camion < 10 k€ »** | — | ◐ (constat) | — | — | — | ● |
| **Boucle d'apprentissage mesurée (règles gardées / rejetées)** | — | — | ◐ (64 % top 3) | — | — | ● |
| Graphe de connaissance visuel | — | — | — | ◐ (« graphe de contexte » illustré) | ● | — |
| Simulation / rejeu visuel avant-après | ◐ (`/demo`) | — | ● (3D) | ◐ (rejeu appels) | — | — |
| Actions qui atterrissent dans les outils existants (Sellsy, WhatsApp…) | ◐ | — | ◐ (export) | ● (faux outils) | — | — |
| Offre commerciale chiffrée | ● `/offre` (4 900 € + ≈ 1 200 €/mois + 10 %) | — | — | ◐ (0 € puis forfait non chiffré) | — | — |
| Contrat prêt à signer | ● `/contrat` | — | — | — | — | — |
| Pitch intégré | ● `/pitch` | ◐ (doc) | ◐ (vidéo) | ◐ (landing) | — | ◐ (doc) |
| App mobile terrain | ◐ `/m` (en cours : tech, bureau, direction) | — | ◐ (Telegram) | ● (app Expo) | ◐ (pages web) | ● (cadre téléphone) |
| Base de données réelle (SQL) | ● Supabase, 18 tables | — (JSON) | — (JSON) | — (JSON) | ◐ (SQLite) | — (JSON générés) |
| IA live sur entrée nouvelle (pas pré-calculée) | ● | ● | ◐ (bot) | ◐ (réseau équipe seulement) | ◐ (chat brut) | ● |
| URL en ligne | ● | — | ● | ● | — | ● |
| Interface en français | ● | ◐ (anglais) | — (anglais) | ● | ● | ● |

---

## Ce qu'ils ont et pas nous

Classé par **impact sur un jury de CEO** (H / M / B) puis par effort. Effort = minutes pour le réimplémenter nous-mêmes, à notre façon, sans copier leur code. Chaque spec est prête à donner à un agent. Tables à vérifier dans `docs/spec/02-data-contract.md` avant d'écrire (noms exacts de colonnes).

### 1. Facturé à tort aux clients sous contrat — impact H, effort ≈ 45 min
Fuite de **résultat** (pas du CA), qu'on n'affiche pas ; C l'annonce à 83 k€/an, E à 94 k€ (Lyon). Elle aide directement l'objectif +1 M€ et c'est aussi un risque client (avoirs, litiges).
- **Écran :** nouvelle carte dans `/cash` (et tuile cockpit « Facturé à tort, à corriger ») + type d'action agent `facture_a_tort` dans `/agents`.
- **Données :** factures (Sage + EBP) jointes à l'intervention → machine (`parc`) → contrat (formule Essentiel / Confort / Premium, dates de validité) ; règle de couverture : déplacement couvert pour les 3 formules, main-d'œuvre couverte en Confort et Premium, pièces couvertes en Premium (vérifier dans `documents/conditions_contrats_2026.md`). Ligne suspecte = montant facturé sur un poste couvert alors que le contrat était actif à la date de l'intervention. Nouvelle vue SQL `v_facture_a_tort` (id facture, client, agence, formule, poste, trop-facturé HT).
- **Comportement :** l'agent prépare un avoir (montant calculé par le code, jamais par le modèle) + un message d'excuse ; Sandrine valide. Afficher le chiffre 12 mois et l'ajouter au § 12.

### 2. Jobs bloqués « attente pièce » débloquables aujourd'hui — impact H, effort ≈ 50 min
La démo la plus « lundi matin » qui soit (A : 43 bloqués → 21 débloquables). Montre qu'on agit sur l'opérationnel, pas seulement le cash.
- **Écran :** onglet « Pièces » dans `/m/bureau` + bloc « À débloquer aujourd'hui » dans le cockpit.
- **Données :** `interventions_planifiees` (statut / `piece_attendue`) × `stock_magasins` (même agence) × `stock_vehicules` (technicien de la même agence présent ce jour-là dans `planning_techniciens`). Vue `v_jobs_debloquables` (planif_id, pièce, source = magasin | camion de X, quantité).
- **Comportement :** une ligne par job, bouton « Transférer la pièce » → action agent `transfert_piece` (Préparé) ; validation = notification au technicien sur `/m/tech`. Compteur « 21 / 43 débloqués ».

### 3. Retours faute de pièce + pièces probables à emporter — impact H, effort ≈ 60 min
Tous les concurrents opérationnels l'ont (A, B, E ; C chiffre 284 k€/an et ≈ 10 000 h). C'est du **résultat** (heures rendues sans embauche) qui manque à notre total.
- **Écran :** tuile cockpit « Retours faute de pièce : N h/an, ≈ X € » ; sur la fiche d'une intervention planifiée (et `/m/tech`) : « 3 pièces probables », avec présence dans mon camion / au magasin.
- **Données :** interventions IDF + Lyon avec résultat « pièce à commander » / revisite ; `pieces_utilisees` de la visite de retour ; durée trajet + sur place ; coût horaire (prendre la grille). Modèle simple par comptage : (type de machine, marque, symptôme) → fréquence des `ref_piece` posées sur l'année 1, mesure du top 3 sur l'année 2 (afficher le taux mesuré, pas un chiffre emprunté).
- **Comportement :** déterministe, aucun LLM pour le choix ; le modèle peut seulement reformuler. Label « mesuré sur données non vues ».

### 4. Décision unique « compléter les camions pour < 10 k€ » — impact H, effort ≈ 40 min (après le n° 3)
E le fait très bien : une seule décision pour la PDG, sous le seuil de l'administrateur judiciaire. Parfait pour Marion.
- **Écran :** carte « Décision de la semaine » sur `/` (rôle PDG) et `/m/direction`.
- **Données :** références posées lors des retours de l'année 1 absentes du camion (`stock_vehicules`), coût d'achat (`catalogue_pieces`), sélection gloutonne sous 10 000 €. Effet = retours de l'année 2 qui auraient été évités.
- **Comportement :** bouton « Valider la commande » → action agent ; afficher « simulation sur vos données ».

### 5. Devis jamais envoyés / à relancer — impact M-H, effort ≈ 35 min
C : 34 devis prêts jamais envoyés (527 k€) ; E : 42 % acceptés sous 2 jours vs 24 % après 20 jours. Gros montants très parlants (c'est du CA, à étiqueter comme tel).
- **Écran :** colonne « Devis » dans `/commercial` + type d'action `relance_devis`.
- **Données :** `commerce/devis` (statut, date de demande / d'envoi, montant, `intervention_liee`). Vue `v_devis_en_attente`.
- **Comportement :** l'agent rédige l'envoi ou la relance (montant recopié de la base) ; validation humaine ; afficher le taux d'acceptation selon le délai.

### 6. Alerte panne répétée + brief avant visite — impact M-H, effort ≈ 40 min
E : « même pompe changée 3 fois en 6 mois, 13 visites, 11 techniciens » ; 283 cas de même pièce reposée en < 1 an. Émotionnel et vérifiable.
- **Écran :** bandeau rouge sur la fiche machine (`/machines/[id]`) et sur la carte d'intervention de `/m/tech` ; bouton « Écouter le brief » (synthèse vocale du navigateur, `speechSynthesis`).
- **Données :** interventions par `equipement_id` + `pieces_utilisees` : même `ref_piece` ≥ 2 fois en 12 mois ; nombre de techniciens distincts.
- **Comportement :** le brief (3 phrases : qui est venu, ce qui a été changé, quoi vérifier) est rédigé par le modèle à partir de faits calculés ; jamais de pièce inventée. Bonus : proposer le contrat (lien vers notre agent conversion).

### 7. Regroupement de visites / tournée — impact M, effort ≈ 60 min
B (combine 30 jours) et D (tournée sur carte), C (solveur). Montre des heures rendues.
- **Écran :** dans `/m/bureau` : « Visites à regrouper » ; sur la carte d'une intervention : « À faire aussi chez ce client : contrôle F-gas dû, maintenance due ».
- **Données :** interventions planifiées × échéances (maintenance, F-gas de `parc`) du même client sous 30 jours.
- **Comportement :** bouton « Ajouter à la visite » → action Préparé ; chiffre « N déplacements évités » (étiqueté simulé). Se branche naturellement sur notre campagne F-gas (avantage : on vend le contrôle pendant la visite).

### 8. « L'action atterrit dans l'outil existant » — impact M, effort ≈ 30 min
C montre de faux Sellsy / WhatsApp / Sage où arrivent les actions validées. Répond à l'objection « encore un outil ».
- **Écran :** après validation d'une action dans `/agents`, panneau « Envoyé vers » avec un aperçu (SMS au client, ligne dans l'export Sage/EBP en CSV téléchargeable, e-mail).
- **Données :** table d'actions existante (`statut = valide`) → génération d'un export CSV au format facture Sage/EBP.
- **Comportement :** export réel téléchargeable, étiqueté « démo : rien n'est envoyé ».

### 9. Labels de preuve « Prouvé / Mesuré / Simulé » sur chaque chiffre — impact M, effort ≈ 20 min
B et E rassurent le jury « vérificateur ». Nous avons déjà le lien source ; il manque l'étiquette.
- **Écran :** petit badge à côté de chaque KPI du cockpit et de `/pitch`.
- **Données :** une constante par indicateur (`preuve: 'prouve' | 'mesure' | 'simule' | 'chiffre_affaires'`).
- **Comportement :** au survol, la méthode en une phrase et le lien `/source`.

### 10. Démo participative « un juré appelle / écrit » — impact M, effort ≈ 30 min
E fait appeler un juré ; A traite un e-mail collé. Nous avons l'agent SMS : il suffit de le scénariser.
- **Écran :** sur `/demo`, un bouton « À vous : écrivez comme un client » avec une carte de rôle (client réel de la base, machine réelle) ; la réponse de l'agent SMS et la fiche pré-remplie s'affichent.
- **Comportement :** entrée libre, traitement live (preuve que rien n'est pré-calculé), garde anti-injection (le message client est traité comme une donnée).

### 11. Boucle d'apprentissage mesurée — impact M, effort ≈ 90 min (à garder si temps)
E : 57 % → 71 % avec une leçon testée sur l'année 2. Très fort en Q&A « que se passe-t-il quand l'IA se trompe ».
- Spec minimale : sur le n° 3, mesurer le top 3 de base, puis une règle (ex. pondérer par marque) ; afficher « gardée » ou « rejetée » selon le score sur l'année 2. Page `/agents` onglet « Journal ».

### 12. Graphe de la mémoire / simulation 3D — impact B-M (effet waouh), effort ≈ 90-120 min
D (graphe 185 k fiches) et B (ville 3D). Coûteux, peu de valeur business ; à ne faire que si tout le reste est fini. Une alternative à 30 min : une vue « client 360 » en graphe radial (client → machines → interventions → factures) sur `/clients/[id]`.

---

## Ce qu'on a et pas eux (arguments différenciants pour le pitch)

1. **La seule équipe avec une offre chiffrée et un contrat prêt à signer** : 4 900 € de mise en place (sous le seuil de 10 k€ de l'administratrice), ≈ 1 200 €/mois, 10 % au succès, et `/contrat`. C dit « forfait » sans montant ; A, B, D, E n'ont pas de prix.
2. **Une vraie base de données (Supabase, 18 tables) et une IA live** : les autres servent des JSON pré-calculés ; C pré-écrit ses brouillons et fait tourner des agents scriptés sans LLM. Chez nous, une entrée nouvelle est traitée en direct et validée. À dire et à montrer (« tapez ce que vous voulez »).
3. **La couverture la plus large du cash** : non facturé + impayés + garanties + renouvellements + F-gas + conversion en contrat, avec un seul circuit Détecté → Préparé → Validé. Personne d'autre n'a le F-gas comme produit à vendre (A l'a en « stretch ») ni la conversion des clients à pannes répétées (1 955 clients).
4. **La discipline résultat vs chiffre d'affaires** : on ne somme pas le CA (F-gas, contrats) avec le résultat (non facturé, garanties) face à l'objectif +1 M€/an. C additionne trésorerie, CA et résultat sur sa landing : un CEO financier le remarquera.
5. **Trois rôles réels dans une seule app** (PDG / bureau / technicien) avec sélecteur sans identifiant, plus une version mobile `/m` qui partage les mêmes données que le bureau (C a deux apps séparées).
6. **Service client par SMS** : un agent qui répond au client (« où est le technicien ? » = 18,8 % des appels). Seul A touche le client, et par e-mail.
7. **Chaque euro cliquable jusqu'à la ligne source** (`/source/[table]/[id]`), plus un pitch, une démo et une vidéo intégrés. README complet ; ceux de A, C, D et E sont des gabarits ou « travail en cours ».
8. **Interface entièrement en français** : B est en anglais, A en partie.

**Recommandation (ordre pour l'après-midi) :** 1 (facturé à tort) → 2 (jobs débloquables) → 9 (labels de preuve) → 5 (devis) → 3 + 4 (pièces probables + décision kit < 10 k€) → 6 (panne répétée). Ça ferme les trous que C et E exploitent, sans changer notre histoire.
