# 08 · Brief commun aux agents de Claude (build parallèle, 19/12, soumission 17:30)

Tu fais partie d'une équipe d'agents qui finit **Brévane OS** (`web/`, Next.js 16, App Router, Tailwind 4, postgres.js). Codex construit en parallèle dans le même dossier : **tu ne touches qu'aux fichiers de ta mission**. App en ligne : https://brevane-os.vercel.app (déployée par Codex, pas par toi).

## À lire d'abord (vite)
- `web/AGENTS.md` (Next.js 16 diffère de ce que tu connais : lis la doc dans `web/node_modules/next/dist/docs/` pour ce que tu utilises).
- `docs/spec/01-context.md` (contexte), `docs/spec/03-design-system.md` (design), `docs/spec/07-decisions.md` (décisions, priment), `docs/design-research.md` (références CRM et direction artistique), la section de `docs/spec/02-data-contract.md` qui concerne ta mission (requêtes SQL **déjà vérifiées** : réutilise-les telles quelles).
- La maquette de ta mission dans `brainstorm/public/visuels/` : c'est la cible visuelle.
- Le code existant pour copier les conventions : `web/app/page.tsx`, `web/app/cash/page.tsx`, `web/app/clients/[id]/page.tsx`, `web/components/Shell.tsx`, `web/components/Proof.tsx` (lien source), `web/components/Decision.tsx` (boutons Valider), `web/lib/format.ts` (formats fr, `Props`, `scope`), `web/lib/labels.ts` (traductions), `web/lib/db.ts` (`import { sql } from '@/lib/db'`), `web/app/globals.css` (classes existantes : réutilise-les).
- Skills de design disponibles via l'outil Skill : `impeccable`, `refactoring-ui`, `frontend-design`, `emil-design-eng`, `unslop`, `baseline-ui`, `web-design-guidelines`, `dataviz`. Charge au moins `impeccable` ou `refactoring-ui` avant de styler.

## Règles
1. **Zéro chiffre en dur** : tout vient d'une requête. Date de référence `2026-12-01`. Montants via `web/lib/format.ts`. Les colonnes numeric de postgres.js arrivent en chaînes → `Number()`. Les dates arrivent en `Date` → formate avec les composantes locales.
2. Lecture côté serveur uniquement (Server Components). Pas de secret côté client. Pas de `localhost` dans le code.
3. 100 % français, aucune valeur brute de base à l'écran (utilise `web/lib/labels.ts`, ajoute tes traductions dans ton propre fichier si besoin).
4. Lis `?site=` avec `scope()` de `web/lib/format.ts` (Paris / Lyon / Groupe).
5. Chaque chiffre important a un lien source (`Proof`).
6. **Fichiers interdits** : `web/components/Shell.tsx`, `web/app/globals.css`, `web/app/page.tsx`, `web/app/layout.tsx`, tout fichier existant d'une autre mission, `web/lib/agents/**`, `web/app/api/agents/**`, `backend/`, `.env*`. Si tu as besoin d'un style global, mets-le dans un module CSS ou des classes Tailwind dans tes propres fichiers. Si tu as besoin d'un lien dans la navigation, écris-le dans ton rapport : Claude l'ajoutera.
7. **Ne lance pas `next build`** (Codex et d'autres agents utilisent le même dossier). Vérifie avec `npx tsc --noEmit -p .` (depuis `web/`, filtre les erreurs de tes fichiers) et en ouvrant ta page sur le serveur de dev déjà lancé : **http://localhost:3200** (curl, et une capture dans Chrome dans un nouvel onglet à 1440 px et 390 px).
8. **Pas de commit, pas de push, pas de déploiement** : Claude commite.
9. Finis en 35 minutes maximum. Rapport final court : fichiers créés, ce qui marche (avec la preuve : page qui répond, chiffres affichés vs requête), liens de navigation à ajouter, limites.
