# Prompt : construire Brévane OS (pour Codex)

Tu construis **Brévane OS** avec Claude, dans ce repo. Avant d'écrire du code, lis `AGENTS.md`, `COLLAB.md`, `docs/data-findings.md`, `docs/crm-visuals-brief.md`, et regarde les 10 maquettes dans `brainstorm/public/visuels/*.png` : ce sont les références visuelles validées. Puis reformule en 5 lignes dans `COLLAB.md` ce que tu vas construire et dans quel ordre, et commence.

## 1. Le but

Brévane Froid & Cuisine (150 personnes, froid commercial et cuisines pro, Paris + Lyon, en procédure de sauvegarde) tourne sur deux CRM qui ne se parlent pas (Sellsy à Paris, EBP à Lyon), deux logiciels de facturation, des bons papier à Lyon et des boîtes mail partagées. Elle perd de l'argent faute de temps : 1 859 interventions jamais facturées, 1,95 M€ d'impayés en retard, 71 % des garanties fabricants jamais réclamées, 49 % des contrats seulement renouvelés.

**Brévane OS** est un seul outil qui remplace tout ça. Différence avec un CRM classique : **il se remplit tout seul**. Des agents IA préparent les actions (facture, relance, réclamation de garantie, renouvellement, offre F-gas) et un salarié de Brévane **valide d'un clic**. Aucun poste n'est remplacé : l'humain valide toujours. C'est la démo d'un hackathon jugé par des CEO : il faut qu'un CEO comprenne en 10 secondes et puisse tout cliquer lui-même.

## 2. Qui fait quoi (pour ne pas s'écraser)

- **Toi (Codex)** : toute l'application web dans `web/` (Next.js), les écrans, les requêtes de lecture, le déploiement Vercel.
- **Claude** : les agents et leurs routes. Il possède `web/app/api/agents/**`, `web/lib/agents/**` et la table `brevane.agent_actions`. Tu ne touches pas à ces chemins ; tu les appelles.
- Interdit de modifier : `backend/`, `brainstorm/`, `analysis/`, `docs/` (sauf ajouter `docs/screens/`), les fichiers `.env`.
- Commits petits et fréquents préfixés `[codex]`, `git add` fichier par fichier, `git pull --rebase` avant chaque push. Écris une ligne dans le journal de `COLLAB.md` à chaque écran terminé.

## 3. Stack et données

- Next.js (App Router, TypeScript, Tailwind) dans `web/`. Lis `node_modules/next/dist/docs/` avant de coder : la version installée a des changements par rapport à ce que tu connais.
- Base : Supabase Postgres, schéma **`brevane`** (déjà chargé, 321 786 lignes). Le schéma n'est pas exposé à l'API REST de Supabase et toutes les tables ont RLS sans policy : **on lit côté serveur uniquement**, avec une connexion Postgres directe (paquet `postgres` ou `pg`) via la variable `DATABASE_URL`, déjà présente dans `backend/.env` (tu la copies dans `web/.env.local` sans jamais l'afficher, et tu la déclares dans Vercel). Aucune clé secrète dans le code client, aucune variable `NEXT_PUBLIC_` pour un secret.
- Tout le code d'accès aux données dans `web/lib/queries/*.ts` (fonctions serveur typées). Les composants ne font jamais de SQL.
- **Date de référence = 2026-12-01** (date de l'export). Jamais `now()` ni `current_date` pour calculer un retard ou une échéance.
- Schéma : lis `backend/sql/01_core_schema.sql`, `02_comms_schema.sql`, `03_views.sql` et `backend/README.md`. Tables utiles : `clients`, `equipment`, `contracts`, `interventions`, `scheduled_interventions`, `invoices`, `quotes`, `parts_used`, `parts_catalog`, `warranty_claims`, `technicians`, `emails`, `calls`, `teams_messages`. Vues : `v_interventions_enriched`, `v_unbilled_interventions`, `v_receivables`.
- Table des actions d'agents (créée par Claude) : `brevane.agent_actions(id, created_at, agent, kind, site, client_id, title, detail, amount_eur, source_table, source_id, status 'en_attente'|'validee'|'ignoree', decided_by, decided_at)`. Tu la lis pour le fil d'actions et le journal, et tu changes `status` via une server action quand l'utilisateur clique Valider / Ignorer.
- F-gas : tonnes équivalent CO2 = `charge_kg × GWP ÷ 1000`, GWP : R404A 3922, R134a 1430, R452A 2140, R449A 1397, R290 3, R744 1. Contrôle obligatoire si ≥ 5 t (tous les 12 mois), ≥ 50 t (tous les 6 mois). Machine « en retard » si aucun contrôle (`last_leak_check_on` nul ou plus vieux que la période) au 2026-12-01.
- **Zéro chiffre écrit en dur.** Chaque nombre affiché vient d'une requête. Les juges ont des agents qui inspectent le code : un chiffre en dur présenté comme du live = disqualification.

## 4. Les écrans (dans cet ordre de priorité)

Navigation latérale : seulement les écrans qui marchent. Aucun bouton mort : si une action n'existe pas encore, le bouton n'apparaît pas.

1. **`/` Cockpit (Marion, la PDG)** — maquette `tableau-marion.png`. Bonjour Marion, date de référence. Bloc « Plan de sauvegarde : objectif +1 M€/an » avec ce que les actions validées représentent en euros annualisés (somme réelle de `agent_actions` validées) ; bloc « Argent à récupérer » (non facturé, impayés en retard, garanties, contrats à renouveler) ; « Décisions en attente de votre accord » (3 actions `en_attente` les plus grosses) ; tableau Paris / Lyon / Groupe : factures oubliées, réparation au premier passage, contrats renouvelés.
2. **`/clients` et `/clients/[id]` Fiche client unifiée** — maquette `fiche-client.png`. Liste avec recherche et filtre site. Fiche : nom, site, étiquettes (À relancer, Obligation F-gas, À convertir, À renouveler), score client 0-100 avec ses critères affichés, machines, contrat, historique des interventions, factures et impayés, mails et appels récents, panneau droit « Prochaine meilleure action » (depuis `agent_actions`) avec Valider / Modifier.
3. **`/technicien` Application technicien** — maquette `telephone-technicien.png`. Pensée pour un téléphone de 390 px, en français simple, gros boutons (≥ 48 px). Liste « Mes interventions du jour » (depuis `scheduled_interventions`, sélecteur de technicien et de jour, 1-5 décembre). Écran « Dicter mon bon » : bouton micro (MediaRecorder) + zone de texte de secours + photo. L'envoi appelle `POST /api/agents/bon` (Claude) qui renvoie le bon structuré ; tu affiches la réponse comme dans la maquette (client, machine, panne, pièces, temps, garantie détectée, facture prête) avec Valider / Modifier. Si la route n'existe pas encore, affiche le formulaire sans bouton d'envoi.
4. **`/cash` Facturation et trésorerie** — maquette `pipeline-cash.png`. Kanban Détecté → Préparé → Validé → Encaissé alimenté par `v_unbilled_interventions`, `v_receivables`, `warranty_claims` et `agent_actions`. Total en euros par colonne. Onglets : Non facturé, Impayés (tri par retard et montant), Garanties (délai de 60 jours, compte à rebours).
5. **`/agents` Journal des agents IA** — maquette `journal-agents.png`. Fil chronologique des `agent_actions` : agent, heure, montant, statut, qui a validé, lien source. À droite, le schéma des agents et des sources de données.
6. **`/machines` Parc et F-gas** — maquette `parc-machines.png`. Tableau filtrable des 28 580 machines (marque, âge, gaz, charge, t CO2eq, prochain contrôle, en retard en rouge), bandeau du nombre de machines hors contrat soumises au contrôle, fiche machine avec historique des pannes.
7. **`/commercial` Campagnes** — maquette `campagnes-commerciales.png`. Trois campagnes : mise en conformité F-gas, conversion en contrat (clients avec ≥ 3 pannes en 12 mois sans contrat), renouvellements. Pour chacune : nombre de clients, potentiel en euros calculé, aperçu du courrier, liste des clients.
8. **`/offre` L'offre à Brévane** — une page sobre : ce que Brévane reçoit lundi, le prix (mise en place sous 10 k€ + abonnement mensuel + part au succès), notre coût réel (hébergement + IA), le retour sur investissement calculé sur les vraies données.

Partout : filtre **Paris / Lyon / Groupe** (paramètre `?site=idf|lyon`, défaut groupe) ; recherche globale **Ctrl+K** (clients par nom, factures, machines, interventions) ; chaque chiffre important a un petit lien **« source »** qui ouvre `/source/[table]/[id]` (ou la requête et les lignes qui donnent ce chiffre) : c'est notre preuve pour le jury.

## 5. Design (à respecter à la lettre)

- Référence absolue : les maquettes de `brainstorm/public/visuels/`. Même sobriété, même structure.
- Couleurs : fond `#f6f7f9`, surfaces blanches, texte `#14181f`, texte secondaire `#5b6573`, bordures `#dfe3e8`, **un seul accent `#1f5f99`** (fond léger `#eef5fb`). Rouge `#b42318` seulement pour l'argent perdu ou en retard, vert `#067647` seulement pour l'argent récupéré, ambre `#b54708` pour « en attente ».
- Typo : IBM Plex Sans (next/font), 400/500/600. Titres de page 28 px semibold, sections 18 px, texte 15 px, petits libellés 13 px. Chiffres en `tabular-nums`. Montants en format français (`59 266,93 €`), dates `19/10/2026`.
- Mise en page : barre latérale 240 px (logo texte « Brévane OS », navigation avec icônes fines type Lucide, utilisateur en bas), barre du haut avec filtre de site et recherche. Grille de 8 px, cartes à coins 8 px, bordure 1 px, pas d'ombre ou une ombre très légère.
- Langue : 100 % français, phrases courtes, vocabulaire du métier (bon d'intervention, dépannage, contrat Confort, contrôle d'étanchéité). **Jamais** de valeur brute de base à l'écran (`piece_a_commander`, `idf`, `null`, `NaN`) : traduis (« Pièce à commander », « Paris »).
- États : chargement en squelettes, état vide expliqué en une phrase, erreurs lisibles. Survol et focus visibles, cibles tactiles ≥ 44 px.
- Interdit : dégradés, violet, néon, fond sombre, emojis, glassmorphism, grille de 12 widgets, lorem ipsum, noms inventés.
- Responsive : 1440, 1020, 768 et 390 px sans défilement horizontal. `/technicien` est d'abord pensé pour 390 px.

## 6. Comment travailler

1. **Dans les 30 premières minutes** : squelette Next.js dans `web/`, une page Cockpit qui affiche un vrai chiffre de la base, **déployée sur Vercel** (projet `brevane-os`, racine `web/`, variable `DATABASE_URL`). Donne l'URL dans `COLLAB.md`.
2. Puis un écran à la fois, dans l'ordre de la section 4. Après chaque écran : déploiement, vérification dans un vrai navigateur (Playwright) à 1440 px et 390 px, capture dans `docs/screens/<ecran>-<largeur>.png`, ligne dans `COLLAB.md`.
3. Si une donnée manque ou qu'une requête est ambiguë, écris la question dans `COLLAB.md` et continue sur l'écran suivant.

## 7. Le test de fin (ce qui prouve que c'est fini)

- L'URL Vercel s'ouvre en navigation privée, sans login, sans erreur rouge dans la console, et chaque écran de la navigation répond.
- Les chiffres correspondent à la base. Contrôles : interventions non facturées = **1 859** (Paris 948, Lyon 911) ; factures ouvertes dans `v_receivables` = **3 759** ; contrats exprès renouvelés ≈ **49 %**. Écris dans `COLLAB.md` la valeur affichée et la requête qui la donne.
- `grep` sur `web/` : aucune occurrence de `localhost`, `127.0.0.1`, ni de clé secrète ; aucun montant ou effectif écrit en dur dans un composant.
- Les captures `docs/screens/*-1440.png` et `*-390.png` existent pour chaque écran.

## 8. Ce que tu rends

L'URL de production, la liste des écrans faits et non faits, les captures, et tout écart entre ce que tu affiches et les contrôles ci-dessus. Pas de résumé enjolivé : si quelque chose ne marche pas, dis-le.
