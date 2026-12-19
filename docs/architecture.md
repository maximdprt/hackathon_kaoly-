# Architecture de Brévane OS

Ce document explique comment Brévane OS est construit, pourquoi chaque choix technique a été fait, et comment on vérifie ce que produit l'IA. Le schéma visuel est dans [`orchestration.svg`](orchestration.svg) et dans la section 6 du [README](../README.md#6-schéma-dorchestration-ia). Pas de prompts bruts ici : les règles qui comptent sont dans le code (`web/lib/agents/`).

---

## 1. Vue d'ensemble

```
20 fichiers bruts Kaoly (Paris : Sellsy, Sage 100, appli mobile · Lyon : EBP, bons papier ressaisis)
  │  backend/etl/clean_core.py      CRM, parc, contrats, interventions, factures, devis, stock, RH
  │  backend/etl/clean_comms.py     mails, appels Aircall, messages Teams
  │  backend/etl/check_csv_vs_sql.py   en-têtes = colonnes SQL, types lisibles, clés uniques
  ▼  backend/etl/load.py
Supabase Postgres · schéma brevane · 18 tables · 321 786 lignes
  │  vues : v_interventions_enriched, v_unbilled_interventions, v_receivables (db/03_views.sql)
  │         v_unbilled_priced (backend/sql/05_priced_views.sql)
  ├──► web/lib/queries/*      lectures serveur des écrans (cockpit, cash, clients, technicien, offre)
  └──► web/lib/agents/*       6 agents d'analyse · agent bon vocal · rédaction des brouillons
         │
         ▼
       brevane.agent_actions  (en_attente → validee | ignoree, decided_by, decided_at)
         │
         ▼
       Brévane OS · Next.js 16 sur Vercel (région cdg1, Paris)
       Marion (cockpit) · Sandrine (cash, validations) · Manon (téléphone de terrain)
```

## 2. Choix techniques et pourquoi

| Choix | Pourquoi |
|---|---|
| **Une base unifiée Paris + Lyon** (Postgres, schéma `brevane`) | Le problème de Brévane, ce sont deux systèmes jamais fusionnés depuis le rachat de 2023. Le produit ne peut rien prouver tant que `CLI-xxxxx` (Sellsy) et `411LYxxxx` (EBP), `FA…` (Sage) et `LY-F…` (EBP) ne vivent pas dans les mêmes tables. Le nettoyage traite les pièges relevés dans [`data-findings.md`](data-findings.md) : séparateur `;` et décimales françaises à Lyon, dates mélangées, durées « 1h16 », initiales de techniciens non uniques, factures de Lyon sans référence de bon (rapprochées par client et date). |
| **Supabase** | Postgres hébergé en quelques minutes, pooler de transactions compatible avec les fonctions serverless de Vercel, RLS natif. La copie publique du schéma et des données est dans [`../db/`](../db/README.md). |
| **Vues SQL plutôt que calculs dans le front** | Un chiffre n'est calculé qu'à un seul endroit. Exemple : `v_unbilled_priced` applique la grille tarifaire 2026 aux interventions sans facture ; le cockpit, le cash et l'agent facturation lisent tous la même colonne `estimated_amount_ht`. |
| **Next.js 16, Server Components et server actions** | Lecture de la base côté serveur uniquement : aucun secret ni accès direct à la base dans le navigateur. La seule écriture de l'interface est la décision (`status`, `decided_by`, `decided_at`) et l'édition d'un brouillon. |
| **Vercel, région Paris** | Déploiement en une commande, URL publique stable, latence faible pour une base en Europe. |
| **Table `agent_actions` comme contrat** | Les agents (côté Claude) et l'interface (côté Codex) ont été construits en parallèle. Une table commune, avec agent, type, client, montant, source et statut, a permis aux deux de travailler sans se bloquer. Une contrainte unique sur (agent, type, table source, ligne source) empêche les doublons quand un agent tourne deux fois. |
| **Claude Sonnet 5.5 en production, côté serveur** | Bon compromis entre compréhension du français parlé de terrain (« une heure vingt », « le joint de porte qui était déchiré ») et temps de réponse : l'aperçu du bon arrive en quelques secondes. Le modèle répond par un outil à schéma fixe, donc un objet structuré, pas du texte libre à interpréter. |
| **Règles de secours** | Si la clé manque ou si le modèle ne répond pas, un extracteur déterministe (catalogue de pièces, durées, mots clés) produit le bon. La réponse indique `mode: llm` ou `mode: regles`. La démo ne dépend donc jamais d'un seul service externe. |
| **Web Speech API (`fr-FR`)** | Dictée gratuite, sans clé, directement dans le navigateur du téléphone. La zone de texte reste toujours visible : si le micro est refusé, le technicien écrit. |

## 3. Les agents

| Agent | Lit | Prépare | Type d'action |
|---|---|---|---|
| Facturation | `v_unbilled_priced` | facture brouillon d'une intervention terminée sans facture | `facture_oubliee` |
| Garanties | interventions, pièces posées, parc, durées de garantie des fabricants | réclamation pré-remplie avant la fin du délai de 60 jours | `reclamation_garantie` |
| Relances | `v_receivables` (factures échues au 01/12/2026) | relance d'impayé | `relance_impaye` |
| Renouvellements | contrats à renouvellement exprès arrivés à échéance | proposition de renouvellement | `renouvellement` |
| F-gas | parc, gaz, charge, PRG du fluide, derniers contrôles | proposition de contrôle d'étanchéité obligatoire | `controle_fgas` |
| Radar | clients hors contrat qui enchaînent les pannes | offre de contrat | `offre_contrat` |
| Bon vocal | dictée du technicien + planning, machine, catalogue | bon d'intervention, facture du jour, réclamation de garantie | `bon_intervention` et actions liées |

Les six agents d'analyse sont des requêtes SQL vérifiées : ils ne font pas appel au modèle pour trouver ou chiffrer. Le modèle intervient à deux endroits seulement :
1. **Comprendre la dictée** (agent bon vocal) : client, machine, panne, travail effectué, pièces choisies dans le catalogue fourni, temps passé, résultat, manipulation de fluide.
2. **Rédiger un brouillon** (`/api/agents/draft`) : texte de relance, courrier de renouvellement, formulaire de réclamation, à partir des faits de l'action.

Routes : `GET /api/agents/health`, `POST /api/agents/bon` (aperçu, n'écrit rien), `POST /api/agents/bon/confirm` (crée les actions en attente), `POST /api/agents/run`, `POST /api/agents/draft`, `POST /api/agents/demo/reset`.

## 4. Comment l'IA est vérifiée

**Pendant la construction**
- **Chaque chiffre est passé par une requête exécutée sur la base réelle** avant d'entrer dans la spec. [`spec/02-data-contract.md`](spec/02-data-contract.md) donne, pour chaque requête, le nombre de lignes, le temps mesuré et des lignes d'exemple. Les écarts entre l'analyse du matin et la base ont été tranchés dans [`spec/07-decisions.md`](spec/07-decisions.md) : renouvellement exprès 59,6 % sur 12 mois (et non 49 %) une fois la définition fixée ; F-gas 3 553 machines avec la règle des 12 et 6 mois ; impayés affichés depuis `v_receivables` (1 935 922 € TTC, dont 458 686 € à plus d'un an) plutôt qu'un « 1,95 M€ » écrit à la main ; garanties 247 éligibles, 72 réclamées (29 %), 158 ratées (36 128 €), 17 encore réclamables, au lieu des « 165 ratées, ≈ 21 k€ » du matin. Les chiffres de référence sont en tête de [`data-findings.md`](data-findings.md).
- **La formule de facturation a été confrontée aux vraies factures** : estimation sur la grille / montant facturé = 1,00 à Paris, 0,93 à Lyon.
- **Une seule source de constantes** : `web/lib/config/business.ts`, marqué « hypothèses commerciales, pas des données Brévane » (prix de l'offre, coûts estimés, minutes économisées). Tout le reste vient d'une requête.
- **Contrôle du nettoyage** : `check_csv_vs_sql.py` vérifie que les fichiers nettoyés correspondent au schéma (colonnes, types, clés uniques) avant chargement.
- **Revue croisée** : Codex a relu la spec écrite par Claude ([`spec/codex-review.md`](spec/codex-review.md)) ; Claude a relu les écrans de Codex. Chaque écran a été parcouru dans un navigateur à 1 440 et 390 px, avec captures dans `docs/screens/`.

**En production**
- **Le modèle ne fixe aucun montant.** Il choisit des références de pièces dans un catalogue qu'on lui fournit, et toute référence absente de ce catalogue est écartée ; le serveur retrouve ensuite le prix, la marque, la date de mise en service et la durée de garantie dans la base.
- **Recalcul à la confirmation.** `POST /api/agents/bon/confirm` recalcule garantie et facture à partir du bon (éventuellement corrigé par le technicien). Les montants envoyés par le navigateur sont ignorés.
- **Sortie structurée.** Le modèle répond par un outil à schéma fixe ; une réponse sans résultat structuré est rejetée et l'extracteur à règles prend le relais.
- **Humain dans la boucle.** Rien n'est envoyé dehors. Chaque action reste « en attente » jusqu'à ce que Marion ou Sandrine la valide, la modifie ou l'ignore ; la décision est datée et signée.
- **Traçabilité.** Chaque action porte `source_table` et `source_id` ; l'écran `/source/<table>/<id>` montre la ligne d'origine.

## 5. Sécurité

- RLS activé sur toutes les tables du schéma `brevane`, sans policy : les rôles `anon` et `authenticated` de Supabase ne lisent rien.
- Accès à la base uniquement depuis le serveur Next.js, par `DATABASE_URL` (variable d'environnement Vercel) ; clé Anthropic également côté serveur.
- Aucune URL `localhost` dans le code livré ; `scripts/check_submission.py` du repo officiel le vérifie.
- « Rejouer la démo » ne remet en attente que les décisions marquées `demo:` et supprime seulement les actions créées par le bon vocal.

## 6. Comment on a construit (organisation des agents)

- **Claude Code**, orchestrateur : brainstorm et chiffrage, spec de build (`docs/spec/`), base et ETL, agents serveur, commits et documentation. Il a lancé des sous-agents en parallèle sur des fichiers disjoints : chiffrage des fuites (scripts `analysis/leak1.py` à `leak8.py`), nettoyage du cœur, nettoyage de la messagerie, contrat de données SQL vérifié, une équipe de build par écran, documentation.
- **Codex** : revue de la spec, maquettes générées (`brainstorm/public/visuels/`), front-end Next.js, illustrations 3D, recherche design sur des CRM open source ([`design-research.md`](design-research.md)).
- **Coordination** : [`../COLLAB.md`](../COLLAB.md) (tâches, fichiers réservés, journal horodaté) et git. Le bac à sable de Codex bloquait `.git` : Claude commitait ses fichiers sur demande, d'où les commits « [codex] … (commit fait par Claude pour Codex) ».
- **Humains** : Maxim et Corentin choisissent le produit, tranchent les arbitrages, testent et présentent.

## 7. Limites connues

Voir la section « Limites, honnêtement » du [README](../README.md#9-limites-honnêtement) : données synthétiques, pas d'authentification (sélecteur de rôle pour le jury), montants estimés sur la grille 2026, garanties en borne basse, stock non facturé sur environ 23 mois, pas de colonne « Encaissé », dictée dépendante du navigateur, agents lancés à la demande.
