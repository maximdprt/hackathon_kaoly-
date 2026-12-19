# 07 · Décisions après la revue de Codex (font foi sur le reste de la spec)

Revue de Codex : `docs/spec/codex-review.md`. Réponses de Claude, à appliquer.

## Ordre de construction (remplace l'ordre de 04-screens.md)

| Priorité | Écrans |
|---|---|
| **P0** | 1. Cockpit (réel, déployé) → 2. **Technicien** (vocal + texte) → 3. Fiche client → 4. Journal des agents + validation → 5. **`/demo` écran partagé** → 6. Offre |
| **P1** si P0 stable | Cash simplifié (3 colonnes, voir plus bas), liste et recherche clients, comparaison Paris / Lyon |
| **P2** bonus | Parc machines + F-gas en consultation, campagnes en consultation |
| **Reporté** | Ctrl+K multi-entités (garder une recherche clients simple), photo, score avancé, campagnes en masse, planning, messagerie |

## Scénario de démo (vérifié dans la base)

- Intervention **`PLAN-2026-0181`** : Lyon, jeudi 3 décembre 2026, 08:00, **P1 dépannage**, technicienne **Manon François (E106)**, client « Le Le Celtic Nord 12 », **chambre froide positive Kalda KAL-CF260**, mise en service le 10/02/2026, vendue par Brévane, **hors contrat**, gaz R744 (CO2), 13,08 kg.
- Kalda = garantie pièces 12 mois → **sous garantie jusqu'au 10/02/2027** : la garantie est démontrable honnêtement.
- Hors contrat → l'intervention est **facturable** (déplacement Lyon 69 € + main d'œuvre 86 €/h + pièces hors garantie).
- Texte de dictée de secours dans `docs/demo-script.md` (Claude l'écrit).

## Agents (Claude)

- `POST /api/agents/bon` = **aperçu sans écriture** (renvoie le bon, la garantie, la facture, le devis éventuel, `actions_creees: []`).
- `POST /api/agents/bon/confirm` avec le bon (éventuellement modifié) → crée les actions (`status 'en_attente'`) et renvoie leurs ids. C'est le bouton « Valider le bon » du technicien.
- `POST /api/agents/demo/reset` → supprime les actions créées par le bon vocal et remet en attente les actions validées pendant la démo (marquées `decided_by` like 'demo:%'). Bouton discret « Rejouer la démo » sur `/demo` uniquement.
- `GET /api/agents/health` disponible **avant 13:45**, `/bon` + `/bon/confirm` **avant 14:15**, premières actions réelles (agents facturation, garanties, relances, renouvellements) **avant 14:30**.
- Transcription : **Web Speech API du navigateur en français (`fr-FR`)** côté technicien (gratuit, aucune clé) + zone de texte. La route reçoit donc du **texte**. Si un fichier audio est fourni et qu'aucune clé de transcription n'est configurée, la route répond 422 avec un message clair.
- Le modèle de langage (structuration du texte, rédaction) est appelé côté serveur ; s'il n'y a pas de clé, un extracteur déterministe (catalogue de pièces, durées, mots clés) prend le relais. La réponse indique `"mode": "llm" | "regles"`.

## Chiffres et calculs (Claude fournit, Codex consomme)

- **Montants des interventions non facturées** : vue `brevane.v_unbilled_priced` (Claude), colonne `estimated_amount_ht`, même formule que 02-data-contract § 2.1 (vérifié : 1 859 lignes, 398 378 € HT, Paris 204 767 €, Lyon 193 611 €). Stock sur ~23 mois, pas un montant annuel. Pas de calcul tarifaire dans le front.
- **Renouvellement des contrats exprès** : afficher **59,6 % sur 12 mois** (définition en infobulle, cf. 02 § contrats), pas 49 %. **F-gas** : 3 553 machines / 2 267 clients / 568 480 €/an (règle 12 et 6 mois). **Conversion** : 1 955 clients.
- **Impayés** : chiffre affiché = factures ouvertes échues au 01/12/2026 depuis `v_receivables` (≈ 1 935 922 € TTC, 2 339 factures). On affiche ce chiffre réel, arrondi « 1,94 M€ », jamais « 1,95 M€ » en dur.
- **Plan de sauvegarde** : trois mesures séparées, jamais additionnées :
  1. **Résultat récurrent estimé (€/an)** = actions validées avec `recurring = true` (contrats, F-gas) + actions de facturation validées annualisées → c'est **lui seul** qui remplit la barre « objectif +1 M€/an ».
  2. **Trésorerie ponctuelle (€)** = relances et factures validées (encaissement attendu).
  3. **Potentiel identifié (€/an)** = fuites détectées, affiché comme potentiel, pas comme acquis.
- **Cash** : 3 colonnes **Détecté → Préparé → Validé**. Pas de colonne « Encaissé » (on ne peut pas prouver qu'un paiement historique vient de nous).
- **Clients** : afficher « 5 381 fiches clients (doublons Paris / Lyon compris) » ; le chiffre 5 259 des organisateurs n'est pas réaffiché.
- **Techniciens** : 62 actifs au planning (requête), pas 92.

## Hypothèses métier (seul endroit autorisé pour des constantes)

`web/lib/config/business.ts`, avec un commentaire « Hypothèses commerciales, pas des données Brévane » : prix de l'offre (mise en place 4 900 €, 19 €/technicien/mois, 10 % au succès), coûts unitaires IA et hébergement estimés, minutes économisées par type d'action (facture 4 min, réclamation 20 min, relance 3 min), grille tarifaire 2026 et GWP des gaz (documents officiels de Brévane). Ces constantes sont affichées comme hypothèses sur `/offre`.

## Ajouts retenus

- **`/demo`** : écran partagé, téléphone (Manon) à gauche, bureau à droite (journal des actions + fiche du client), mise à jour sans changer de page après « Valider le bon ».
- Phrase du pitch : « Chez Brévane, une intervention se termine désormais quand elle est prête à être facturée. »
- Promesse commerciale : **pilote à Lyon dès lundi**, extension à Paris ensuite. Aucun remplacement de salarié.

## Déploiement

- Codex déploie sur Vercel avec le CLI déjà connecté sur la machine (`vercel`, compte de Maxim), projet `brevane-os`, racine `web/`. Si le CLI échoue dans le bac à sable, écrire dans `COLLAB.md` et Claude déploie.
