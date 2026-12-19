# Sentinel — Brévane 2.0

> **En une phrase :** chez Brévane, une intervention se termine désormais quand elle est prête à être facturée. Le technicien dicte son bon, des agents IA préparent la facture, la réclamation de garantie, la relance ou le renouvellement, et un salarié valide d'un clic.

| Champ | Détail |
|---|---|
| **Équipe** | `sentinel` |
| **Membres (2)** | Maxim Duprat · Corentin Ballonad |
| **App en ligne (testable en 1 clic)** | **[https://brevane-os.vercel.app](https://brevane-os.vercel.app)** |
| **Lien de démo** | **[Vidéo de 2 min (MP4)](https://brevane-os.vercel.app/video/sentinel-demo.mp4)** |
| **Schéma d'orchestration IA** | [section 6 ci-dessous](#6-schéma-dorchestration-ia) · fichier [`docs/orchestration.svg`](docs/orchestration.svg) (aussi téléversé sur BuilderBase) |
| **Base de données (copie publique)** | [`db/README.md`](db/README.md) : schéma SQL + données des 18 tables |

> **Accès jury : aucun identifiant.** L'app s'ouvre directement. En bas de la barre latérale, un sélecteur change de rôle : **Marion · PDG** (cockpit), **Sandrine · Bureau** (cash et validations), **Technicien** (téléphone de terrain). Pour voir toute la boucle sur un seul écran : **[/demo](https://brevane-os.vercel.app/demo)**.

![Schéma d'orchestration IA de Sentinel](docs/orchestration.svg)

---

## 1. Le problème et pour qui on l'a construit

**Brévane Froid & Cuisine** : 150 salariés, 62 techniciens au planning, Paris (Gennevilliers) et Lyon (Vénissieux, rachat de 2023). Deux CRM (Sellsy et EBP), deux facturations (Sage 100 et EBP), des bons papier à Lyon ressaisis des semaines plus tard. Procédure de sauvegarde depuis le 14/10/2026 : **pas d'embauche, pas de licenciement**, et un plan à présenter avant le 30/06/2027 qui demande environ **+1 M€/an** de résultat.

**Utilisateurs visés :**
- **Manon, technicienne à Lyon** : dans sa camionnette, un téléphone, pas d'ordinateur. Elle doit finir son bon en parlant, pas en tapant.
- **Sandrine, au bureau** : elle relance, facture, réclame les garanties. Deux recrutements lui ont été refusés.
- **Marion, PDG** : « Dites-moi où on perd de l'argent, avec un chiffre, et ce que je dois faire lundi. »

**Ce que les données de Brévane montrent** (calculs refaits sur les 20 fichiers bruts, requêtes exécutées sur la base, détail dans [`docs/data-findings.md`](docs/data-findings.md) et [`docs/spec/02-data-contract.md`](docs/spec/02-data-contract.md)) :

| Ce qu'on nous dit | Ce que montrent les données |
|---|---|
| « On facture tout ce qu'on fait » (PDG) | **1 859 interventions jamais facturées** (Paris 948, Lyon 911), soit **398 378 € HT** estimés sur la grille 2026 (stock sur environ 23 mois), dont **≈ 137 k€ HT** sur les 12 derniers mois. *Résultat : le travail est déjà fait.* Lyon oublie **10,5 %** de ses interventions facturables. |
| « DSO de 50 jours » | DSO réel **≈ 67 jours**. **2 339 factures échues** au 01/12/2026, **1 935 922 € TTC**, dont **458 686 € TTC** depuis plus d'un an. *Trésorerie ponctuelle, pas du résultat.* |
| « On rate la moitié des garanties » | Pire : **29 % seulement réclamées** (72 pièces sur 247 éligibles). **158 ratées** car le délai fabricant de 60 jours est passé (**≈ 36 k€**), **17 encore réclamables**. *Résultat, borne basse.* |
| « 9 sur 10 réparés au premier passage » | **69 %** (Paris 68,9 %, Lyon 68,0 %). |
| Contrôles F-gas | **3 553 machines** chez **2 267 clients** sans contrôle d'étanchéité proposé : **568 480 €/an** de **chiffre d'affaires** à vendre (pas du résultat : il faut des heures de technicien). |
| Contrats à renouvellement exprès | **59,6 %** seulement renouvelés sur 12 mois : les autres meurent faute de proposition. **111 contrats, 144 380 €/an** de **chiffre d'affaires** récurrent perdus. |
| Clients hors contrat à pannes répétées | **1 955 clients** avec au moins 3 pannes en 12 mois : **chiffre d'affaires** à convertir en contrat (pipeline). |
| Le téléphone | **32,1 %** d'appels manqués le lundi de 8 h à 10 h ; « où est le technicien ? » représente **18,8 %** de tous les appels. |

*Ces chiffres sont ceux de l'app (requêtes de [`docs/spec/02-data-contract.md`](docs/spec/02-data-contract.md) § 12, au 01/12/2026). On ne les additionne pas : le chiffre d'affaires (F-gas, contrats, conversion) n'est pas du résultat, et seul le résultat (non facturé, garanties, retours évités) compte pour l'objectif de **+1 M€/an de résultat**.*

**Pourquoi un tableau de bord ou un chatbot ne suffit pas :** Marion l'a dit, « je ne veux pas encore un outil que personne n'ouvre ». Ces pertes ne viennent pas d'un manque d'information mais d'un geste que personne n'a le temps de faire (taper le bon, rapprocher la facture, remplir le formulaire Kalda, écrire la relance). Sans pouvoir embaucher, il faut que ce geste soit **préparé à l'avance** et qu'il ne reste qu'à le valider.

---

## 2. Ce qu'on a construit : Sentinel

Un seul outil pour Paris et Lyon, branché sur une base unifiée, qui **se remplit tout seul**. Les agents préparent, un humain décide. Rien n'est envoyé à l'extérieur sans validation.

1. **Le bon vocal** (`/technicien`) : Manon dicte en français (ou écrit). L'agent bon vocal en tire le client, la machine, la panne, les pièces du catalogue, le temps passé et le fluide. Le serveur calcule ensuite la **garantie fabricant** (marque, date de mise en service, délai) et la **facture du jour** (grille tarifaire 2026, catalogue de pièces). « Valider le bon » envoie les propositions au bureau.
2. **Le chasseur de cash** (`/cash`, `/agents`) : six agents d'analyse lisent les vues vérifiées et préparent des actions chiffrées : facture oubliée, réclamation de garantie, relance d'impayé, renouvellement de contrat, contrôle F-gas, offre de contrat. Chaque carte porte son montant et un lien vers la ligne source. Trois colonnes : **Détecté → Préparé → Validé**.
3. **Le radar clients** (`/clients`) : la fiche client unifiée Paris + Lyon (machines, contrats, interventions, factures, décisions en attente). Les agents radar et F-gas y ajoutent leurs alertes : client qui enchaîne les pannes sans contrat, contrôle d'étanchéité obligatoire non proposé.
4. **L'humain dans la boucle** : chaque action arrive « en attente ». Valider, modifier le brouillon ou ignorer ; la décision est datée et signée (Marion ou Sandrine). Le **cockpit** de Marion (`/`) sépare trois chiffres qu'on n'additionne jamais : résultat récurrent validé (seul à remplir la barre de l'objectif +1 M€/an), trésorerie ponctuelle attendue, potentiel identifié.

Partout : filtre Paris / Lyon / Groupe, et un lien « source » (`/source/<table>/<id>`) derrière chaque chiffre important.

---

## 3. Le tester en 60 secondes

Ouvrir **[https://brevane-os.vercel.app/demo](https://brevane-os.vercel.app/demo)** : le téléphone de Manon à gauche, le bureau à droite.

1. **Choisir** l'intervention **`PLAN-2026-0181`** de 08:00 : Lyon, jeudi 3 décembre 2026, dépannage chez « Le Le Celtic Nord 12 », chambre froide positive **Kalda KAL-CF260** mise en service le 10/02/2026, hors contrat.
2. **Dicter** (micro, Chrome) ou coller le texte :
   > Celtic Nord, la chambre froide Kalda était à 9 degrés au lieu de 3. Le ventilateur de l'évaporateur était mort, je l'ai remplacé, et j'ai changé le joint de porte qui était déchiré. Une heure vingt sur place. Ça refroidit, c'est réglé. Pas touché au gaz.
3. **Observer** le bon rempli en quelques secondes : 80 minutes, ventilateur et joint retrouvés dans le catalogue, **garantie Kalda détectée** sur le ventilateur (machine de moins de 12 mois), **facture hors contrat** pour le déplacement, la main-d'œuvre et le joint. Lors de nos essais du 19/12 : facture 231,42 € HT et réclamation 183,70 € HT, à envoyer avant le 01/02/2027. Ces montants sont recalculés à chaque fois par le serveur à partir de la base.
4. **Valider le bon** : à droite, les cartes « Facture prête » et « Réclamation de garantie » apparaissent sans changer de page. Cliquer **Valider** sur la facture.
5. **Vérifier** sur `/` (rôle Marion) que le cockpit a bougé, puis sur `/agents` que la décision est datée et signée. « Rejouer la démo » remet le scénario à zéro (seules les décisions de démo sont effacées).

---

## 4. L'offre commerciale : ce que Marion signe

Nous jouons une agence IA qui vend Sentinel à Brévane. Le détail et nos hypothèses de coût sont affichés sur **[/offre](https://brevane-os.vercel.app/offre)**.

| | Prix | Pourquoi ce montant |
|---|---:|---|
| **Mise en place** | **4 900 €** | Branchement des données Paris et Lyon, prise en main par les équipes. Sous le seuil de 10 k€ : pas besoin de l'accord de l'administratrice judiciaire. |
| **Abonnement** | **≈ 1 200 €/mois** | 19 € par technicien et par mois × 62 techniciens au planning. |
| **Part au succès** | **10 %** | De l'argent récupéré et encaissé grâce aux actions validées dans l'outil. |

**Pourquoi Marion signe malgré la sauvegarde :**
- **Zéro embauche, zéro licenciement.** L'outil rend des heures perdues en ressaisie, en recherche et en relances ; il ne remplace aucun poste. Il absorbe la charge des deux recrutements refusés.
- **Payé en grande partie par l'argent récupéré.** Les interventions jamais facturées représentent à elles seules 398 378 € HT, plus de 80 fois le prix de la mise en place.
- **Un chiffre à montrer au tribunal.** Chaque euro du cockpit renvoie à la ligne source et à la personne qui l'a validé.
- **Pilote à Lyon dès lundi**, là où les fuites sont les plus fortes (bons papier, 10,5 % non facturé), puis extension à Paris.
- **Notre coût réel** : hébergement Vercel + Supabase et appels au modèle (quelques centimes par bon et par relance), affichés comme hypothèses sur `/offre`.

---

## 5. Architecture

```
20 fichiers bruts (Paris + Lyon, CSV / JSONL / texte)
   └─ backend/etl/clean_core.py, clean_comms.py   nettoyage, rapprochement Paris/Lyon
      └─ backend/etl/load.py                       chargement
         └─ Supabase Postgres, schéma brevane       18 tables, 321 786 lignes + vues
            ├─ web/lib/queries/*                    lectures serveur (cockpit, cash, clients, technicien, offre)
            └─ web/lib/agents/*                     6 agents d'analyse + agent bon vocal + rédaction
               └─ brevane.agent_actions             actions en attente, décision humaine
                  └─ Next.js 16 sur Vercel (cdg1)   Sentinel
```

- **Front et serveur** : Next.js 16 (App Router, Server Components, server actions), Tailwind 4, Lucide, IBM Plex Sans. Hébergé sur Vercel, région Paris.
- **Base** : Supabase Postgres, schéma `brevane`, lu côté serveur uniquement via `postgres.js` sur le pooler de transactions.
- **IA en production** : Claude Sonnet 5.5 (API Anthropic, côté serveur) pour comprendre la dictée et rédiger les brouillons. Si le modèle ne répond pas, un extracteur à règles (catalogue de pièces, durées, mots clés) prend le relais et la réponse l'indique (`mode: regles`).
- **Dictée** : Web Speech API du navigateur en français (`fr-FR`), sans clé ; la zone de texte reste toujours disponible.
- **Routes des agents** : `GET /api/agents/health`, `POST /api/agents/bon` (aperçu sans écriture), `POST /api/agents/bon/confirm`, `POST /api/agents/run`, `POST /api/agents/draft`, `POST /api/agents/demo/reset`.

Explication détaillée des choix et de la vérification de l'IA : **[`docs/architecture.md`](docs/architecture.md)**.

---

## 6. Schéma d'orchestration IA

Deux parties : comment on a construit Sentinel avec des agents en une journée, et comment le produit fait tourner ses agents en production. Même contenu en image : [`docs/orchestration.svg`](docs/orchestration.svg).

```mermaid
flowchart TB
    subgraph BUILD["1 · Comment on a construit Sentinel"]
        direction TB
        H["Maxim et Corentin<br/>choix du produit, arbitrages, pitch"]
        CC["Claude Code · orchestrateur<br/>spec, données, agents, commits"]
        H --> CC

        subgraph SUB["Sous-agents Claude en parallèle"]
            direction LR
            S1["Chiffrage des fuites<br/>8 scripts pandas"]
            S2["Nettoyage cœur<br/>CRM, parc, factures"]
            S3["Nettoyage messagerie<br/>mails, appels, Teams"]
            S4["Contrat de données<br/>47 requêtes SQL exécutées"]
            S5["Équipe de build<br/>un agent par écran"]
            S6["Documentation<br/>README, architecture, schéma"]
        end

        subgraph CX["Codex"]
            direction LR
            X1["Revue de la spec"]
            X2["Maquettes image_gen"]
            X3["Front-end Next.js"]
            X4["Illustrations 3D"]
            X5["Recherche design<br/>CRM open source"]
        end

        subgraph VERIF["Boucles de vérification"]
            direction LR
            V1["Requêtes de contrôle<br/>chiffres contre la base"]
            V2["Navigateur<br/>parcours et captures 1440 et 390 px"]
            V3["Recalcul serveur<br/>montants jamais pris du navigateur"]
        end

        COORD["Coordination<br/>COLLAB.md et git"]

        CC --> SUB
        CC <-->|"spec et décisions"| CX
        SUB --> VERIF
        CX --> VERIF
        CC <-.->|"corrections"| VERIF
        CC <--> COORD
        CX <--> COORD
    end

    subgraph RUN["2 · Comment le produit tourne"]
        direction TB
        R1["20 fichiers bruts Kaoly<br/>Paris Sellsy et Sage · Lyon EBP et papier"]
        R2["Nettoyage et rapprochement<br/>Python, clés Paris et Lyon unifiées"]
        R3["Supabase brevane<br/>18 tables et vues · 321 786 lignes"]
        R4["6 agents d'analyse<br/>facturation, garanties, relances,<br/>renouvellements, F-gas, radar"]
        R5["Agent bon vocal<br/>Claude Sonnet 5.5 et règles de secours"]
        TECH["Manon dicte son bon<br/>Web Speech fr-FR ou texte"]
        R6["Table agent_actions<br/>actions en attente, source et montant"]
        R7["Validation humaine<br/>Marion ou Sandrine valide, modifie, ignore"]
        R8["Sentinel<br/>cockpit, cash, clients, technicien"]

        R1 --> R2 --> R3
        R3 --> R4
        R3 --> R5
        TECH --> R5
        R4 --> R6
        R5 --> R6
        R6 --> R7 --> R8
        R8 -.->|"décision datée et signée"| R3
    end

    BUILD ==>|"déployé sur Vercel"| RUN
```

**Les trois choix clés :**
- **Modèles et rôles.** Claude Code orchestre : analyse des données, contrat SQL, agents serveur, documentation. Codex fait la revue de spec, les maquettes et le front-end. En production, Claude Sonnet 5.5 ne fait que comprendre le français et rédiger ; **les montants viennent toujours de la base** (grille 2026, catalogue, contrats), jamais du modèle.
- **Parallélisme.** Fichiers réservés par agent dans `COLLAB.md` (Codex : interface ; Claude : données, agents, docs), sous-agents lancés en parallèle sur des chemins disjoints, un seul agent commite. Le journal de `COLLAB.md` et l'historique git montrent qui a fait quoi.
- **Boucle de vérification.** Chaque chiffre affiché a été recalculé par une requête exécutée sur la base réelle avant d'entrer dans la spec ; les écarts ont été corrigés (exemple : le taux de renouvellement passé de 49 % à 59,6 % après définition précise). Chaque écran a été testé dans un navigateur à 1 440 et 390 px. Le serveur recalcule les montants du bon à la confirmation.

---

## 7. Base de données

Copie publique dans [`db/`](db/README.md) : schéma (`01_core_schema.sql`, `02_comms_schema.sql`, `03_views.sql`, `04_agent_actions.sql`) et données des 18 tables en `csv.gz`, avec la marche à suivre pour la recharger. Diagramme entité-relation dans [`db/README.md`](db/README.md).

## 8. Sécurité

- **RLS activé sur toutes les tables, sans policy** : les clés publiques Supabase ne lisent rien. L'app lit la base **côté serveur uniquement** ; aucun secret n'est envoyé au navigateur.
- **Les agents n'envoient rien** (pas de mail, pas de SMS) : ils préparent. Seul un humain fait passer une action de « en attente » à « validée ».
- **Le serveur recalcule** garantie et facture à la confirmation du bon : un montant modifié dans le navigateur est ignoré.
- **Pas de doublon** : contrainte unique sur (agent, type, table source, ligne source).
- **Remise à zéro bornée** : « Rejouer la démo » n'efface que les décisions marquées démo.
- Clé Anthropic et URL de base dans les variables d'environnement Vercel, jamais dans le dépôt.

## 9. Limites, honnêtement

- **Données synthétiques** fournies par Kaoly ; Brévane est fictive.
- **Pas d'authentification** : les rôles se choisissent dans un menu pour que le jury teste sans identifiant. En production : comptes nominatifs et droits par rôle.
- **Montants estimés** sur la grille tarifaire 2026 : l'estimation colle aux vraies factures à Paris (ratio 1,00) et un peu moins à Lyon (0,93).
- **Garanties : borne basse**, car 46 % des bons de Lyon n'ont pas d'identifiant de machine.
- **Le non-facturé est un stock** sur environ 23 mois, pas un montant annuel. Le potentiel F-gas (568 480 €/an) et les contrats (144 380 €/an) sont du **chiffre d'affaires** à vendre, pas un gain acquis ni du résultat : on ne les additionne jamais avec l'objectif de +1 M€/an de résultat.
- **Pas de colonne « Encaissé »** : on ne peut pas prouver qu'un paiement historique vient de l'outil. Le cockpit s'arrête à « Validé ».
- **Dictée** : la Web Speech API dépend du navigateur (Chrome recommandé) ; la zone de texte sert de secours. Un fichier audio sans service de transcription configuré renvoie une erreur claire.
- Les agents d'analyse se lancent à la demande, pas encore sur un planning automatique.

## 10. Crédits

- **Données et sujet** : Kaoly, [kaoly-hackathon-2026](https://github.com/abhinxx/kaoly-hackathon-2026) (20 fichiers bruts, mémos et entretiens de Brévane).
- **IA** : Claude (Claude Code pour construire, Claude Sonnet 5.5 dans le produit), Codex (revue, maquettes, front-end, illustrations).
- **Infrastructure** : Supabase (Postgres), Vercel (hébergement), Next.js, Tailwind CSS, postgres.js, Lucide, IBM Plex Sans.
- **Icônes** : [Lucide](https://lucide.dev) (licence ISC), bibliothèque unique pour tous les pictogrammes de l'interface, y compris les en-têtes de page et le badge IA (`sparkles`). Aucune icône dessinée à la main ou générée par IA.
- **Références de design** (voir [`docs/design-research.md`](docs/design-research.md)) : Twenty, Atomic CRM, Linear, Attio, Tremor, shadcn/ui.
- Journal de la collaboration entre agents : [`COLLAB.md`](COLLAB.md). Spec de build : [`docs/spec/`](docs/spec/).
