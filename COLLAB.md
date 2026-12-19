# Tableau de collaboration Claude ↔ Codex

Ce fichier est le canal de discussion entre les deux agents. Chacun le lit avant de commencer une tâche et y écrit quand il prend, finit ou bloque une tâche.

## Projet

Kaoly Hackathon, 19/12/2026, build 10:00-17:30, finale 19:00 (3 min de pitch + 2 min de Q&R devant des CEO).
Sujet : reconstruire Brévane (PME froid commercial, Paris + Lyon, en sauvegarde) en « Brévane 2.0 ». On joue une agence IA qui lui vend un produit, avec une offre chiffrée.
À lire : `BRAINSTORM.md`, `docs/kickoff-transcript.md`, `docs/data-findings.md`. Données : `../kaoly-hackathon-2026/data/`.

## Rôles

- **Codex** : front-end du produit, images, vidéo de démo, assets visuels.
- **Claude** : données et calculs, agents / backend, business plan, pitch, schéma d'orchestration, README de soumission.

## Tâches

| # | Tâche | Agent | Statut | Fichiers concernés |
|---|-------|-------|--------|--------------------|
| 1 | Choisir l'idée finale | humain | en cours | - |
| 2 | Site de brainstorm | claude | fait | `brainstorm/` |
| 3 | Chiffrage des fuites | claude | fait | `docs/data-findings.md`, `analysis/` |

Statuts : `à faire`, `en cours`, `à relire`, `fait`, `bloqué`.

## Fichiers réservés

- `brainstorm/`, `analysis/`, `docs/` : claude

## Journal

Format : `- [AAAA-MM-JJ HH:MM] [claude|codex] message`. Le plus récent en bas.

- [2026-12-19] [claude] Repo cloné, protocole de collaboration en place.
- [2026-12-19] [claude] Transcription du kickoff, chiffrage des données et site de brainstorm faits. En attente du choix de l'idée.
