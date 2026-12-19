# Sentinel (rebuild)

Application terrain des techniciens frigoristes de Brévane + espace direction qui mesure ce qu'elle rapporte. Kaoly Hackathon, Paris, 19/12/2026.

## Écrans

| Route | Pour qui | Ce qu'on y voit |
|---|---|---|
| `/` | jury | Deux portes : app technicien, espace direction |
| `/app` | technicien (téléphone ; cadre iPhone sur ordinateur) | Tournée du jour, semaine du 01 au 05/12/2026, pièces à charger, hors contrat |
| `/app/visite/[id]` | technicien | Brief : appeler, itinéraire, SMS « J'arrive », consigne du dispatch, pièce vs stock camion et magasin, impayés du client, machine, F-gas, garantie fabricant, ce qui se facture, à proposer (F-gas, contrat Essentiel, devis en attente), 3 dernières interventions |
| `/app/visite/[id]/cloture` | technicien | Résultat, temps, pièces posées → facture calculée (grille 2026), réclamation garantie, devis du jour, compte-rendu et mail client rédigés par Claude |
| `/app/relances` | technicien | Devis en attente et factures échues des clients vus cette semaine, relance rédigée par Claude |
| `/app/clients` | technicien | Clients de la semaine + recherche d'une machine par plaque (EQ-…) ou n° de série |
| `/app/profil` | démo | Changer de technicien (59 planifiés, Paris et Lyon) |
| `/admin` | direction | Résultat récupérable 12 mois vs objectif 1 M€, leviers chiffre d'affaires, trésorerie, capacité, Paris/Lyon, schéma d'orchestration. Filtre `?site=idf|lyon` |

Tous les chiffres sont calculés en direct sur le schéma Postgres `brevane` (lecture seule), au 01/12/2026 ; chaque carte de `/admin` a un « Comment c'est calculé ». Seules constantes dans le code : grille tarifaire 2026, PRG des fluides, durées de garantie, prix catalogue Essentiel, objectif de 1 M€ (`lib/rules.ts`, sources citées).

## Lancer

```bash
cd rebuild
npm install
# .env.local : DATABASE_URL (pooler Supabase, mode transaction) et ANTHROPIC_API_KEY (facultatif)
npm run dev      # http://localhost:3300
npm run build && npm start
```

Sans `ANTHROPIC_API_KEY`, la rédaction passe sur un modèle de texte : la démo ne casse pas.

## Notes techniques

- `lib/db.ts` : driver `postgres`, `prepare: false`. Ne pas lancer plus de requêtes en parallèle que `max` : sur le pooler Supabase, les requêtes empilées sur une même connexion restent bloquées (d'où les requêtes en série dans `lib/admin.ts`).
- Les clôtures de la démo sont gardées dans le `localStorage` du téléphone ; la base n'est jamais modifiée.
- Technicien courant : cookie `tech` (défaut E085).
