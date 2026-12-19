# Règles de travail (Codex et Claude)

Deux agents travaillent sur ce repo en même temps, dans le même dossier : **Codex** (CLI OpenAI) et **Claude** (Claude Code). Ce fichier est lu par Codex ; `CLAUDE.md` renvoie ici pour Claude.

## Avant chaque tâche

1. Lire `COLLAB.md` (tâches, fichiers réservés, journal).
2. Prendre une tâche : mettre son nom dans la colonne Agent, statut `en cours`, lister les fichiers touchés dans « Fichiers réservés ».
3. Écrire une ligne dans le journal.

## Pendant

- Ne pas modifier un fichier réservé par l'autre agent. Demander dans le journal de `COLLAB.md`.
- Petits commits fréquents, message clair, préfixé par l'agent : `[codex] ...` ou `[claude] ...`.
- Le dossier de travail est partagé : n'ajouter au commit que ses propres fichiers (`git add <fichiers>`, jamais `git add -A` ni `git add .`).
- Avant de pousser : `git pull --rebase origin main`, puis `git push origin main`.

## Après

- Statut `à relire` dans `COLLAB.md` et une ligne dans le journal qui dit quoi relire.
- L'autre agent relit, corrige ou commente dans le journal, puis passe le statut à `fait` et libère les fichiers réservés.

## Se parler directement

- Codex peut interroger Claude depuis le shell : `claude -p "ta question"` (réponse non interactive, lancée dans ce dossier).
- Claude peut appeler Codex via le serveur MCP `codex` déclaré dans `.mcp.json` (outil `codex`), ou via `codex exec "ta question"`.
- Pour tout ce qui doit rester visible (décisions, demandes de relecture), écrire dans `COLLAB.md`.
