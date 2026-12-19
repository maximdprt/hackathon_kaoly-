# 01 · Contexte complet (tout ce qu'il faut savoir avant de coder)

## 1. L'événement

- **Kaoly Hackathon**, Paris (Albert School), samedi 19 décembre 2026. Build 10:00 → **soumission 17:30 stricte** sur BuilderBase. Équipe « sentinel » : Maxim + Corentin.
- Finale à 19:00 pour le top 8-10 : **3 min de démo live + 2 min de questions**.
- **Jury** (6 personnes, presque toutes fondatrices) : Yanis Grigy (CEO Fleuret AI, sponsor), Ludovic Granger (CEO Leadbay, YC F25), Amaury de Thibault (fondateur Stakha), Julien Chiboune (fondateur JAB), Tom Voire (fondateur Kaoly), Abhinav Singh (co-organisateur Kaoly).
- **Notation sur 100** :
  - 35 — Démo, clarté, preuve live : produit en ligne testable en 1 clic, sur les vraies données Brévane.
  - 30 — Valeur business réelle : utile lundi matin à des salariés non techniques sous la règle zéro embauche / zéro licenciement.
  - 25 — Créativité et vision : réinventer l'entreprise (cerveau, saisie terrain sans effort, nouveaux revenus), pas un chatbot sur des CSV.
  - 10 — Schéma d'orchestration IA + vérification du code (vraie exécution, l'équipe comprend son architecture).
- **Éliminatoire** : app seulement en localhost ; chiffres codés en dur présentés comme du live ; projet préexistant ; équipe incapable d'expliquer son code.
- **9 champs BuilderBase** : nom d'équipe, 2 emails, lien de l'app en ligne, repo GitHub public, lien vidéo/présentation, nom du projet, description très courte, schéma d'architecture IA.
- Le repo officiel fournit `scripts/check_submission.py` : il vérifie que l'URL répond (pas localhost), que le README contient un diagramme Mermaid ou une image, l'URL live et le lien de démo, et qu'aucun `localhost` n'apparaît dans le code.

## 2. Ce que les organisateurs ont dit (kickoff, citations exactes)

- « Let's assume you guys have an AI agency and you need to sell to this company. » → on est une agence IA qui vend à Brévane.
- « In the jury tonight, there will be only CEOs… do something that they would want to buy for their company. »
- « We don't want you to make an auditing tool. We want you to see how you can make a new company entirely. »
- « You need to draft a contract with an offer for the CEO… you do your price based on the tool that you made. » + « whether you undersell or oversell, we'll ask you questions why ».
- « We will check your claims. »
- « Imagine yourself as a forward deployed engineer… we want to see you as an architect. »
- Slides : la slide contrat (≈ 20 s, non notée à part) doit dire (1) ce que Brévane reçoit lundi, (2) notre vrai coût d'hébergement/IA face au prix, (3) pourquoi Marion signe malgré la règle zéro embauche / zéro licenciement. Exemples de prix donnés : 1 000 €/mois tout compris ; 4 500 € de mise en place + 300 €/mois ; paliers 600 → 1 500 €/mois + part au succès.
- Les 3 couches de Kaoly (à reprendre) : 01 audit IA et entretiens en 48 h ; 02 cerveau vivant de l'entreprise ; 03 agents à côté des équipes, l'humain garde la main.

## 3. L'entreprise : Brévane Froid & Cuisine SAS (fictive, construite sur de vrais audits)

- Fondée en 1994 à Gennevilliers. **PDG : Marion** (fille du fondateur, depuis 2015). 150 salariés, **62 camions** (44 Paris, 18 Lyon), **5 259 clients** (restaurants, cafés, boulangeries, hôtels, cantines), **28 580 machines** installées.
- Rachat de Rhône Froid Service (Vénissieux, Lyon) en 2023 à crédit : **systèmes jamais fusionnés**.

| | Paris (Gennevilliers, siège) | Lyon (Vénissieux) |
|---|---|---|
| CRM | Sellsy (`CLI-xxxxx`) | EBP (`411LYxxxx`) |
| Facturation | Sage 100 (`FA…`) | EBP (`LY-F…`), décimales françaises |
| Comptes rendus | appli mobile depuis juin 2025 | bons papier ressaisis des semaines plus tard |
| Techniciens | matricule `E111` | initiales de 3 lettres, pas uniques |
| Canaux | Aircall + 6 boîtes partagées + Teams | sav-lyon@ + WhatsApp + #dispatch-lyon |

- Finances : CA 14,15 M€ (2026), **résultat net −660 k€**. Banque a coupé le découvert de 800 k€. **Procédure de sauvegarde depuis le 14/10/2026** : pas d'embauche, pas de licenciement, pas d'investissement > 10 k€ sans l'administratrice judiciaire (Maître Claire Dorval). **Plan de sauvegarde avant le 30/06/2027** : il faut ≈ **+1 M€/an** de résultat et du cash dès le premier semestre.
- Ce que Marion demande (CODIR du 19/11) : (1) où on perd de l'argent, chiffré ; (2) ce qui peut changer dès janvier sans embaucher ; (3) si l'IA peut absorber la charge du service client et de l'ADV (2 recrutements refusés).
- Verbatims utiles : « Je ne veux pas encore un outil que personne n'ouvre. Mes techniciens ont 45 ans en moyenne et un téléphone. » ; « Dites-moi où on perd de l'argent, avec un chiffre, et ce que je dois faire lundi. » ; « 150 familles derrière. »
- **Persona imposé par les organisateurs** : un technicien français qui ne parle pas anglais, utilise à peine un ordinateur et conduit une camionnette pour réparer des frigos commerciaux.

## 4. Ce que les données prouvent (analyse faite le matin, chiffres vérifiés)

Fuites d'argent (montants annuels) :
- Contrôles F-gas jamais proposés aux clients hors contrat : ≈ **549 k€/an** de chiffre d'affaires (3 481 machines ≥ 5 t CO2eq sans contrôle depuis 12 mois).
- Visites de retour : ≈ 5 600/an, déplacement jamais refacturable : ≈ **428 k€/an** + ≈ 9 500 h de technicien. **94 % des pièces qui causent un retour ne sont pas dans le kit camion de 2019.**
- Contrats à renouvellement exprès qui meurent faute de proposition : **49 %** seulement renouvelés, ≈ **144 k€/an** perdus.
- Interventions jamais facturées : **Lyon 10,5 %** des interventions facturables (≈ 102 k€/an) ; Paris 0,7 % depuis l'appli. Base : **1 859** interventions non facturées (Paris 948, Lyon 911).
- Clients sous contrat facturés à tort à Lyon : 630 factures, 624 mails de réclamation : ≈ 48 k€/an + litiges.
- Garanties fabricants : **71 % ratées** (délai de 60 jours) : ≈ 21 k€/an minimum.
- Impayés : **1,95 M€** en retard, DSO réel ≈ 67 jours (la DAF croit 50), 1 952 petites factures < 500 € jamais relancées (467 k€).
- Pipeline : 1 932 clients avec ≥ 3 pannes/an sans contrat.
- Appels : 32 % d'appels perdus le lundi 8h-10h ; « où est le technicien ? » = 19 à 38 % des appels.

Ce qu'ils disent / ce que les données montrent :
- « 9 sur 10 au premier passage » → **69 %** (Paris 68,9 %, Lyon 68,0 %).
- « Lyon a deux fois moins de retours » → identique (34,0 % contre 33,5 %).
- « On facture tout ce qu'on fait » (PDG) → Lyon oublie 10,5 %.
- « DSO de 50 jours » → 67 jours.

## 5. Le produit décidé : Brévane OS

Un seul outil qui remplace les deux CRM, les deux facturations, le papier, WhatsApp et les boîtes partagées. **Il se remplit tout seul** : des agents IA préparent chaque action, un salarié de Brévane la valide d'un clic. **Aucun poste remplacé** : on rend des heures perdues en ressaisie, en recherche et en relances.

Trois moteurs :
1. **Le bon d'intervention qui se remplit tout seul** : vocal, texte ou photo du technicien → compte rendu, machine, pièces, garantie, facture du jour, demande de devis, registre des fluides.
2. **Le chasseur de cash** : facture oubliée → facture brouillon ; pièce sous garantie → réclamation pré-remplie ; impayé → relance ; contrat qui expire → proposition de renouvellement. Validé par un humain, en partie payé au succès.
3. **Le radar clients** : score par client avec critères écrits, alertes (3e panne sans contrat, obligation F-gas, contrat qui expire), offres chiffrées.

Modules de l'interface (voir 04-screens.md) : Cockpit, Clients (fiche unifiée), Technicien, Cash, Agents IA, Parc machines + F-gas, Commercial, L'offre. Partout : filtre Paris / Lyon / Groupe, recherche Ctrl+K, lien « source » sur chaque chiffre.

## 6. L'offre commerciale (à afficher sur /offre, chiffres à défendre)

- Mise en place : **4 900 €** (sous le seuil de 10 k€ : pas besoin de l'accord du tribunal).
- Abonnement : ≈ **1 200 €/mois** (19 € par technicien × 62).
- Part au succès : **10 %** de ce qui est récupéré et encaissé grâce aux actions validées.
- Notre coût réel à estimer et afficher : hébergement (Vercel + Supabase) + appels au modèle IA (par bon d'intervention, par relance).
- Pourquoi Marion signe : zéro embauche nécessaire, zéro licenciement, payé en grande partie sur l'argent récupéré, un chiffre à montrer à l'administratrice judiciaire.

## 7. Ressources

- Repo officiel (cloné à côté) : `../kaoly-hackathon-2026/` — `data/` (20 fichiers bruts), `data/context-en/` (13 mémos + 15 entretiens en anglais), `docs/01..06`, `templates/CASE-STUDY-TEMPLATE.md`, `templates/AI-WORKFLOW-FLOWCHART-EXAMPLE.md`, `scripts/check_submission.py`, `.agents/skills/` (brevane-domain-primer, brevane-data-explorer, cloud-deploy-fast, hackathon-demo-craft).
- Dans ce repo : `docs/kickoff-transcript.md`, `docs/data-findings.md`, `docs/agents-ideas.md`, `docs/crm-visuals-brief.md`, maquettes `brainstorm/public/visuels/*.png`, backend `backend/` (schéma, nettoyage, chargeur), base Supabase `Hackathon_kaoly` schéma `brevane` chargée (321 786 lignes).
