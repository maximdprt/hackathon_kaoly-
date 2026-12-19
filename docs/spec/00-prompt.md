# Prompt de build : Brévane OS (pour Codex)

Tu construis **Brévane OS** dans ce repo, avec Claude. C'est la démo d'un hackathon jugé par des CEO, soumission **17:30 stricte** aujourd'hui. Il faut un produit **en ligne, qui tourne sur les vraies données**, beau et simple, que n'importe quel juge peut cliquer sans login.

## À lire avant d'écrire une ligne (dans cet ordre)

1. `docs/spec/01-context.md` — l'événement, le jury, la notation, l'entreprise Brévane, ce que les données prouvent, le produit décidé, l'offre.
2. `docs/spec/04-screens.md` — les 8 écrans, leur contenu exact, l'ordre de priorité.
3. `docs/spec/03-design-system.md` — couleurs, typo, mise en page, composants, langue.
4. `docs/spec/02-data-contract.md` — les requêtes SQL exactes et vérifiées de chaque écran, les traductions des valeurs de la base.
5. `docs/spec/05-agents-contract.md` — ce que Claude fournit (table `agent_actions`, routes `/api/agents/*`) et que tu appelles.
6. `docs/spec/06-demo-and-submission.md` — le parcours de démo, le déploiement, les vérifications.
6 bis. **`docs/spec/07-decisions.md` — décisions prises après ta revue : elles priment sur tout le reste (ordre P0/P1/P2, scénario PLAN-2026-0181, routes des agents, calculs).**
7. Les maquettes `brainstorm/public/visuels/*.png` : c'est la cible visuelle.
8. `AGENTS.md` et `COLLAB.md` (règles de collaboration).

Puis écris dans `COLLAB.md` (journal) en 5 lignes ce que tu vas construire et dans quel ordre, et commence.

## Le but

Un seul outil qui remplace les deux CRM (Sellsy Paris, EBP Lyon), les deux facturations, le papier et les boîtes partagées de Brévane, et **qui se remplit tout seul** : des agents préparent les actions, un salarié valide d'un clic. Aucun poste n'est remplacé.

## Qui fait quoi

- **Toi (Codex)** : toute l'application `web/` (Next.js App Router, TypeScript, Tailwind), les 8 écrans, les requêtes de lecture dans `web/lib/queries/`, les composants dans `web/components/`, la server action de validation des actions, le déploiement Vercel, les captures d'écran.
- **Claude** : `web/app/api/agents/**`, `web/lib/agents/**`, la table `brevane.agent_actions` et tout le SQL du dossier `backend/`. Tu ne modifies pas ces chemins.
- Ne touche pas non plus à `brainstorm/`, `analysis/`, `docs/` (sauf `docs/screens/` et le journal de `COLLAB.md`), ni à aucun fichier `.env` (tu peux créer `web/.env.local` en copiant `DATABASE_URL` depuis `backend/.env` sans jamais l'afficher).
- Commits petits et fréquents préfixés `[codex]`, `git add` fichier par fichier, `git pull --rebase origin main` avant chaque `git push origin main`.

## Les contraintes non négociables

1. **Zéro chiffre codé en dur.** Tout nombre affiché vient d'une requête (des agents automatiques inspectent le code : un chiffre en dur présenté comme du live = disqualification).
2. **Lecture serveur uniquement** (Server Components, server actions, route handlers). Aucun secret ni `NEXT_PUBLIC_` pour la base.
3. **Date de référence `2026-12-01`** pour tout calcul de retard ou d'échéance.
4. **Aucun bouton mort, aucune valeur brute de base à l'écran, 100 % français.**
5. **Pas de `localhost`** dans le code ; l'app doit marcher sur l'URL Vercel en navigation privée.
6. Lis `web/node_modules/next/dist/docs/` après l'installation : la version de Next.js installée a des changements par rapport à ce que tu connais.

## Comment travailler

1. **Dans les 30 premières minutes** : `web/` initialisé, une page Cockpit qui affiche **un vrai chiffre** de la base, **déployée sur Vercel** (projet `brevane-os`, racine `web/`, variable `DATABASE_URL`). Écris l'URL dans `COLLAB.md`. Si tu ne peux pas déployer toi-même (connexion Vercel), dis-le dans `COLLAB.md` et continue : Claude déploiera.
2. Puis un écran à la fois dans l'ordre de `04-screens.md`. Après chaque écran : build sans erreur, vérification dans un vrai navigateur (Playwright) à 1440 px et 390 px, capture dans `docs/screens/<ecran>-<largeur>.png`, commit, push, ligne dans `COLLAB.md`.
3. Si une requête du contrat de données ne marche pas ou qu'une donnée manque, écris la question dans `COLLAB.md` et passe à la suite.
4. Ne t'arrête pas après un écran : enchaîne jusqu'au bout de la liste ou jusqu'à 16:45.

## Le test de fin

- L'URL Vercel s'ouvre en navigation privée, sans login, sans erreur console, chaque écran de la navigation répond avec des données.
- Les chiffres de contrôle de `02-data-contract.md` sont affichés à l'identique (écris dans `COLLAB.md` : valeur affichée, écran, requête).
- `grep` : aucun `localhost`, aucune clé, aucun montant ou effectif en dur dans `web/components` et `web/app`.
- Captures 1440 et 390 pour chaque écran fait.

## Ce que tu rends

L'URL de production, la liste des écrans faits et non faits, les captures, et tout écart avec les contrôles. Si quelque chose ne marche pas, dis-le clairement.
