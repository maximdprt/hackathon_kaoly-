# Revue de build — Brévane OS

**Mon verdict : le concept peut gagner. Le risque principal est de construire huit écrans moyens et de rater les 60 secondes de démonstration.** Je privilégierais une chaîne métier complète, spectaculaire et vérifiable.

J’ai lu les six fichiers de spec disponibles, les dix maquettes, les documents de contexte et les quatre fichiers SQL. J’ai également vérifié plusieurs hypothèses dans les CSV de la base. Aucun fichier modifié.

## 1. Ce qui bloque ou se contredit

- **Le scénario de démo est impossible tel quel.** Karim Vincent intervient à Paris le 1er décembre sur une Kalda. Aucun Karim sur une Polarys à Lyon dans le planning.
- **Alternative vérifiée** — `PLAN-2026-0181`, Manon François, Lyon, 3 décembre, chambre froide Kalda installée en février 2026, vendue par Brévane, hors contrat. Excellent candidat pour la démo, sous réserve de confirmer la garantie.
- **Validation du bon** — `/bon` crée déjà les actions avant que le technicien valide. Il manque une étape de confirmation ou un statut brouillon.
- **Démo rejouable** — la contrainte unique des actions et les validations persistantes risquent de casser la deuxième démonstration. Prévoir une réinitialisation ciblée ou une session de démo isolée.
- **Cash** — `v_unbilled_interventions` ne fournit aucun montant estimé. La grille tarifaire et les règles de garantie ne figurent pas dans les tables SQL.
- **Impayés** — je retrouve 3 759 factures ouvertes, dont 2 339 échues pour 1 935 921,89 € TTC au 1er décembre. Harmoniser avec les 1,95 M€ annoncés.
- **Objectif +1 M€** — additionner chiffre d'affaires potentiel, économies, créances et actions déjà détectées produit des doubles comptes. Séparer trésorerie, revenus récurrents et résultat estimé.
- **Encaissé** — une facture payée avec une relance historique ne prouve pas l'impact de notre agent.
- **Effectifs** — 92 techniciens en base, dont exactement 62 actifs inscrits au planning. Chiffre confirmé pour l'offre. En revanche, 5 381 fiches clients contre 5 259 annoncées.
- **Maquettes** — excellente direction visuelle, mais navigation, dates et définition du score variables. Je prends `04-screens.md` comme référence fonctionnelle.

## 2. Ce que je couperais en quatre heures

| Priorité | Périmètre |
|---|---|
| P0 indispensable | Cockpit, technicien vocal + texte, fiche client, validation, journal, offre |
| P1 si stable | Cash simplifié, recherche clients, comparaison Paris/Lyon |
| P2 bonus | Parc machines et campagnes en consultation |
| Reporter | Ctrl+K multi-entités, photo, kanban complet, score avancé, campagnes en masse, planning, messagerie |

Je garde les sources cliquables, le responsive, les vrais chiffres et les états d'erreur. Je remplace la vidéo montée par une capture continue propre si le temps manque.

## 3. Ce que j'ajouterais pour gagner

- **Démo en écran partagé** — téléphone à gauche, bureau à droite. Après validation du bon, la facture et la garantie apparaissent devant le jury, sans changer de page.
- **Une phrase mémorable** — « Chez Brévane, une intervention se termine désormais quand elle est prête à être facturée. »
- **Un avant/après tangible** — montrer le bon papier lyonnais, la dictée de 15 secondes, puis le brouillon chiffré et sa source.
- **Un vrai indicateur de confiance** — distinguer « préparé », « validé » et « encaissé ». Afficher les hypothèses du ROI et le seuil de rentabilité de l'offre.
- **Un secours immédiat** — texte de dictée prérempli sur demande, intervention réelle présélectionnée, routes préchauffées et capture vidéo disponible.
- **Une promesse commerciale crédible** — pilote lyonnais dès lundi, extension Paris ensuite. Aucun remplacement de salarié.

## 4. Mes choix techniques et mon planning

- **Stack** — Next.js App Router, TypeScript, Tailwind, IBM Plex Sans, Server Components par défaut.
- **Structure** — `web/app/(bureau)/`, `app/technicien/`, `components/{ui,actions,layout}/`, `lib/{db,queries,formatters}/`, `tests/e2e/`. Chemins agents réservés à Claude.
- **Postgres** — `postgres` (postgres.js), singleton serveur, `max: 2`, `prepare: false`, requêtes paramétrées. Pas d'ORM.
- **Interface** — `lucide-react`, barres CSS et anneaux SVG natifs. Pas besoin d'une bibliothèque graphique lourde.
- **Tests** — `@playwright/test`, Chromium 1440 × 900 et 390 × 844, captures automatisées, parcours complet et contrôle des erreurs console.

| Heure | Livraison |
|---|---|
| 12h45–13h45 | Initialisation, connexion Supabase, Vercel avant 13h15, design system, cockpit réel |
| 13h45–14h45 | Technicien mobile, planning, micro, secours texte, intégration `/bon` |
| 14h45–15h45 | Fiche client, journal, validation persistante, mise à jour cockpit, première démo complète |
| 15h45–16h45 | Offre, Cash simplifié, écran partagé, bonus uniquement si parcours stable |
| 16h45–17h15 | Gel fonctionnel, Playwright, production privée sans login, captures, vidéo et répétition |
| 17h15–17h30 | Vérification BuilderBase, soumission et marge de sécurité |

## 5. Questions à trancher avec Claude avant le départ

1. Valides-tu Manon à Lyon le 3 décembre ? Quelle pièce et quelle garantie peut-on démontrer honnêtement ?
2. `/bon` peut-il renvoyer un aperçu puis créer les actions uniquement après confirmation ? Comment rejoue-t-on la démo ?
3. Qui fournit la fonction commune de calcul tarifaire et les règles de garantie, F-gas et score ?
4. Peut-on définir précisément les montants HT/TTC, le potentiel annuel et la progression du plan de sauvegarde ?
5. Les prix de l'offre et hypothèses métier seront-ils centralisés dans une configuration explicitement identifiée ?
6. À quelle heure `/bon`, `/health` et les premières actions réelles seront-ils disponibles ? Qui garantit les accès Vercel et les clés IA ?

**Ma recommandation ferme : inverser l'ordre de construction prévu dans la spec.** Après le premier cockpit déployé, je passe immédiatement au technicien. C'est notre différenciation, notre dépendance technique la plus risquée et la meilleure preuve de valeur devant les CEO.