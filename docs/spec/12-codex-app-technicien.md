# 12 · Brief pour Codex (Astra) : construire l'application des techniciens

## Ta seule mission
Construire **l'application mobile des techniciens** de Sentinel, nouvelle version, dans la route **`/tech`** de l'app Next.js `web/` (dossiers à toi : `web/app/tech/**`, `web/components/tech/**`, `web/lib/queries/tech/**`). Ne modifie rien d'autre : l'ancienne version `/m` et tout le reste du projet restent intacts. Pas de git (Claude commite et déploie).

## Pour qui
Un technicien frigoriste de Brévane (Paris ou Lyon), 45 ans en moyenne, **jamais de PC, seulement un téléphone**, dans son camion, souvent une main occupée, parfois en plein soleil ou avec des gants. L'application doit être son **outil de travail du quotidien** : savoir où aller, quoi réparer, avec quelles pièces, et finir son bon en parlant, sans ressaisie. Tout le reste (facture, garantie, relance, devis, message au client) est préparé automatiquement par nos agents et validé par le bureau.

## Le contexte (à lire)
- `docs/spec/01-context.md` : l'entreprise Brévane, le hackathon, ce que le jury attend.
- `docs/spec/11-pivot-app.md` : la décision « Sentinel est une application ».
- `DESIGN.md` : la charte (palette « Atelier froid » dans `web/app/globals.css`, logo `web/components/Logo.tsx`, animations et chargements existants). **Utilise uniquement les jetons CSS** (`var(--…)`), jamais de couleur en dur. Cyan `--ai` réservé à ce que fait l'IA, cobalt `--action` pour l'action principale.
- `docs/spec/02-data-contract.md` : les tables et les requêtes SQL vérifiées (schéma Postgres `brevane`, date de référence **2026-12-01**, lecture serveur uniquement via `import { sql } from '@/lib/db'`).
- `docs/spec/05-agents-contract.md` + `web/lib/agents/bon.ts` : les routes des agents à appeler (`POST /api/agents/bon` aperçu avec texte et/ou photo ; `POST /api/agents/bon/confirm` ; `GET /api/agents/health`).
- Ce qui existe déjà et que tu peux **réutiliser** (importer, pas modifier) : `web/components/Dictation.tsx` (dictée, photo, score, garantie, facture, compte rendu), `web/components/BriefAudio.tsx`, `web/components/Logo.tsx`, `web/lib/queries/tech-app.ts`, `web/lib/queries/mobile.ts`, `web/lib/format.ts`, `web/lib/labels.ts`, `web/lib/config/business.ts`. Inspire-toi de `/m/tech/[id]` sans le copier tel quel : fais mieux.
- Données de démo idéales : **Mélanie Dufour (E065, Paris)** le 5 décembre (alerte panne répétée chez Wok & Roll, pièces chez un collègue) et **Manon François (E106, Lyon)** le 3 décembre (PLAN-2026-0181, chambre froide Kalda sous garantie). Le texte de dictée de démo est dans `docs/demo-script.md`.

## Ce que l'app doit faire (pense comme un technicien)
1. **Ma journée** : la prochaine intervention en grand (heure, client, adresse → itinéraire, priorité, machine et son âge, contrat, pièce attendue et où elle est, alerte panne répétée), contact du client en un geste (appeler), « Écouter mon brief », partager le lien de suivi `/suivi/[planned_id]` au client ; puis le reste de la journée ; navigation entre les jours (1-5 décembre 2026).
2. **Mon bon** (action centrale) : dicter, écrire ou photographier → bon rempli par l'IA, score, garantie détectée, facture prête, devis préparé si remplacement, compte rendu client → « Envoyer au bureau ».
3. **Mes pièces** : ce qu'il y a dans mon camion, ce qui me manque pour mes interventions, où le trouver (magasin de l'agence, collègue du même site au travail ce jour-là).
4. **Mes clients** : recherche dans mon agence, fiche courte (machines, contrat, dernières visites, contact).
5. **Moi** : mes bons envoyés, mon score, le temps que Sentinel m'a rendu, les messages préparés pour mes clients.

Choix du technicien au premier lancement (liste des techniciens planifiés, mémorisée). Installable (le manifeste `web/app/manifest.ts` existe ; si besoin, `start_url` reste `/m` : n'y touche pas).

## Exigences UX
- Pouce d'abord : actions principales en bas, cibles ≥ 52 px, texte ≥ 16 px, contraste AAA pour le texte principal.
- Une action principale par écran, zéro jargon, tutoiement, français simple.
- Rapide : squelettes de chargement, transitions courtes (150-250 ms), `prefers-reduced-motion` respecté.
- Hors ligne : message clair si pas de réseau.
- Sur ordinateur, `/tech` s'affiche dans un cadre de téléphone centré (comme `/app`), sur téléphone en plein écran. Pas de barre latérale du CRM (layout en position fixe par-dessus, comme `web/app/m/layout.tsx`).
- Zéro chiffre écrit en dur : tout vient de la base ou de `business.ts`. Aucun bouton mort.

## Vérification (obligatoire avant de rendre)
- `cd web && npx tsc --noEmit -p .` sans erreur dans tes fichiers.
- Le serveur de dev tourne déjà sur **http://localhost:3200** : ouvre `/tech` avec Playwright en 390×844 et en 1440×900, parcours chaque écran avec Mélanie et Manon, fais un bon complet avec le texte de démo sur PLAN-2026-0181, puis appelle `POST http://localhost:3200/api/agents/demo/reset`. Captures dans `docs/screens/tech-*.png`.
- Rends : la liste des fichiers, ce qui marche, les captures, les limites.
