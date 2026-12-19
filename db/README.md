# Copie de la base Brévane OS (Supabase Postgres, schéma `brevane`)

Demandé par les organisateurs : une copie publique de la base hébergée, pour lire le schéma et les données.

- **Schéma** : `01_core_schema.sql` (CRM, parc, contrats, interventions, factures, devis, stock, RH), `02_comms_schema.sql` (mails, Teams, appels, recherche plein texte en français), `03_views.sql` (vues utilisées par l'app et les agents), `05_priced_views.sql` (montant estimé des interventions non facturées), `04_agent_actions.sql` (actions préparées par les agents, validées par un humain). Copies des fichiers de `backend/sql/`, qui font foi.
- **Données** : `data/<table>.csv.gz`, une table par fichier, en-tête = colonnes de la table. Produites depuis les 20 fichiers bruts du repo officiel par `backend/etl/clean_core.py` et `backend/etl/clean_comms.py` (données 100 % synthétiques).
- **Recharger** : créer une base Postgres, mettre `DATABASE_URL` dans `backend/.env`, décompresser `data/*.gz` dans `backend/out/`, puis `python backend/etl/load.py`.
- **Sécurité** : RLS activé sur toutes les tables, sans policy ; aucun accès pour `anon` et `authenticated`. L'application lit côté serveur uniquement.

| Table | Lignes | Contenu |
|---|---:|---|
| calls | 93 113 | appels Aircall, reliés au client quand possible |
| interventions | 53 893 | interventions Paris + Lyon unifiées |
| invoices | 41 324 | factures Sage (Paris) + EBP (Lyon) |
| emails | 37 462 | boîtes partagées, références extraites |
| technician_roster | 30 817 | planning des techniciens |
| equipment | 28 580 | parc installé, gaz et charge |
| teams_messages | 10 830 | messages Teams |
| parts_used | 9 128 | pièces posées |
| clients | 5 381 | clients Sellsy (Paris) + EBP (Lyon) |
| quotes | 4 864 | devis |
| van_stock | 2 480 | stock des camions |
| contracts | 1 675 | contrats de maintenance |
| warehouse_stock | 1 142 | stock des magasins |
| parts_catalog | 571 | catalogue de pièces |
| scheduled_interventions | 190 | planning du 1er au 5 décembre 2026 |
| employees | 160 | salariés |
| technicians | 92 | techniciens (initiales de Lyon résolues) |
| warranty_claims | 84 | réclamations de garantie |
| **Total** | **321 786** | |

```mermaid
erDiagram
  clients ||--o{ equipment : possede
  clients ||--o{ contracts : signe
  clients ||--o{ interventions : demande
  clients ||--o{ invoices : recoit
  clients ||--o{ quotes : recoit
  equipment ||--o{ interventions : concerne
  contracts ||--o{ equipment : couvre
  interventions ||--o{ parts_used : utilise
  interventions ||--o| invoices : facturee_par
  interventions ||--o{ warranty_claims : declenche
  technicians ||--o{ interventions : realise
  technicians ||--o{ technician_roster : planifie
  technicians ||--o{ van_stock : transporte
  parts_catalog ||--o{ parts_used : reference
  clients ||--o{ emails : echange
  clients ||--o{ calls : appelle
  clients ||--o{ agent_actions : cible
```
