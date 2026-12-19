# 05 · Contrat entre l'app (Codex) et les agents (Claude)

Claude possède `web/app/api/agents/**`, `web/lib/agents/**` et la table `brevane.agent_actions`. Codex appelle ces routes et lit cette table ; il ne les modifie pas. Si une route n'existe pas encore ou répond une erreur, l'interface masque le bouton correspondant (jamais de bouton mort).

## Table `brevane.agent_actions` (déjà créée)

`id, created_at, agent, kind, site, client_id, title, detail, draft (jsonb), amount_eur, recurring, source_table, source_id, priority, due_on, status ('en_attente'|'validee'|'ignoree'), decided_by, decided_at`

- `agent` ∈ facturation, garanties, relances, renouvellements, radar, fgas, bon_vocal.
- `kind` ∈ facture_oubliee, reclamation_garantie, relance_impaye, renouvellement, offre_contrat, controle_fgas, bon_intervention.
- L'app ne fait qu'une écriture : `update brevane.agent_actions set status = $2, decided_by = $3, decided_at = now() where id = $1 and status = 'en_attente'` (server action), et la modification du `draft` quand l'utilisateur clique « Modifier » puis enregistre.

## Routes (toutes en JSON, côté serveur Next.js, runtime Node)

### `POST /api/agents/bon` — le bon d'intervention depuis un vocal ou un texte
Requête : `multipart/form-data` avec `audio` (webm/opus, optionnel), `text` (optionnel, l'un des deux obligatoire), `photo` (optionnel), `planned_id` (optionnel, `scheduled_interventions.planned_id`), `technician_id`.
Réponse 200 :
```json
{
  "transcript": "J'ai changé le régulateur de la chambre froide…",
  "bon": {
    "client_id": "411LY0094", "client_name": "Épicerie Fraîcheur II 94", "site": "lyon",
    "equipment_id": "EQ-012345", "equipment_label": "Chambre froide positive Polarys",
    "panne": "8 °C au lieu de 3 °C", "travail": "Remplacement du régulateur",
    "pieces": [{ "part_ref": "REGUL-POL-100", "label": "Régulateur Polarys", "quantity": 1, "a_commander": false }],
    "temps_min": 76, "resultat": "resolu",
    "fluide": { "manipule": false, "gaz": null, "kg": null }
  },
  "garantie": { "eligible": true, "fabricant": "Polarys", "jours_restants": 48, "montant_eur": 184.5 },
  "facture": { "a_facturer": true, "motif": "Hors contrat", "montant_ht": 312.0, "lignes": [{ "label": "Déplacement Lyon", "montant": 69 }] },
  "devis": null,
  "actions_creees": [101, 102]
}
```
Erreurs : 400 (rien à analyser), 422 (transcription incompréhensible : renvoyer `transcript` pour correction), 500. Temps de réponse visé < 8 s.

### `POST /api/agents/run` — lancer une analyse
Corps : `{ "agents": ["facturation","garanties","relances","renouvellements","fgas","radar"], "site": null, "limit": 20 }`. Les agents lisent les vues, créent des `agent_actions` (sans doublon grâce à la contrainte unique) et renvoient `{ "created": 37, "by_agent": { "facturation": 12, … } }`.

### `POST /api/agents/draft` — rédiger le contenu d'une action
Corps : `{ "action_id": 101 }`. Renvoie et enregistre `draft` (texte de relance, courrier de renouvellement, formulaire de réclamation pré-rempli, lignes de facture). Utilisé par le bouton « Modifier » / « Voir le brouillon ».

### `GET /api/agents/health`
`{ "ok": true, "agents": [...], "model": "…" }`. L'app l'appelle pour décider d'afficher les boutons qui dépendent des agents.

## Règles communes

- Les agents n'envoient **rien** à l'extérieur (pas de mail, pas de SMS) : ils préparent ; l'humain valide. La validation change le statut et sert de preuve dans la démo.
- Chaque action porte sa source (`source_table`, `source_id`) pour le lien « source ».
- Les montants viennent de la base (grille tarifaire 2026, catalogue de pièces, prix des contrats). Le modèle de langage sert à comprendre le texte libre et à rédiger, **pas à inventer des chiffres**.
