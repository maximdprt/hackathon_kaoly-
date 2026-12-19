# 09 · Passe design (Codex n'a plus de crédits : l'équipe de Claude reprend ses écrans)

> **Brief de travail terminé.** Cette passe a eu lieu le 19/12/2026 ; son résultat est décrit dans [`DESIGN.md`](../../DESIGN.md), qui fait foi (palette adoucie sans blanc pur, cyan réservé à l'IA, logo version 2, animations en place). Les ressources citées ci-dessous (`03-design-system.md`, `design-research.md`) ont été mises à jour ou annotées en conséquence.

Lis d'abord `docs/spec/08-team-brief.md` (règles communes). Différences pour la passe design : les écrans de Codex sont maintenant à nous, chacun sur **son** périmètre (voir ta mission), le reste est interdit.

## Le constat
Le rendu actuel marche mais est trop nu pour un jury de CEO (« c'est ça le rendu final ??? » — le fondateur). Cible : le niveau des maquettes `brainstorm/public/visuels/*.png` (regarde-les vraiment, avec l'outil Read sur les PNG) : hiérarchie forte, gros montants, cartes soignées, badges d'état, icônes Lucide fines, densité d'un vrai logiciel métier, détails de finition.

## Les ressources
- Skills (outil Skill) : **charge `impeccable` et `refactoring-ui`** avant de toucher au style ; `emil-design-eng` pour les interactions ; `unslop` / `avoid-ai-design` pour vérifier à la fin.
- `docs/design-research.md` (patterns Linear / Attio / Twenty / shadcn, direction « carnet d'entretien du frigoriste ») et `docs/spec/03-design-system.md` (couleurs, typo, tailles).
- **Illustrations 3D isométriques** (fond transparent, WebP + PNG) dans `web/public/illustrations/` : `hero-brevane` (atelier → camion → cuisine reliés par des données, 16:9), `camion-frigorifique`, `chambre-froide`, `vitrine`. Utilise `<img src="/illustrations/xxx.webp" alt="" width height>` (taille réservée, `loading="lazy"` sauf au-dessus de la ligne de flottaison).

## Garde-fous
- Ne casse aucune fonctionnalité : mêmes données, mêmes actions (Valider/Modifier/Ignorer, dictée, démo). Zéro chiffre en dur.
- Préfère des classes Tailwind dans tes fichiers ; n'édite `web/app/globals.css` que si c'est ta mission.
- Vérifie à 1440 px et 390 px dans Chrome sur **http://localhost:3200** (serveur de dev déjà lancé ; nouvel onglet à toi) avant / après, sans erreur console. `npx tsc --noEmit -p .` sur tes fichiers. Pas de `next build`, pas de commit, pas de déploiement.
- 35 minutes maximum. Rapport : fichiers modifiés, captures avant/après (chemins), ce qui reste.
