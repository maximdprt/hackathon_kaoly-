# 06 · Démo, soumission et vérifications

## 1. Le parcours de démo (60 secondes dans le pitch de 3 minutes)

1. `/technicien` sur 390 px : Karim, technicien à Lyon, ouvre son intervention du 1er décembre, appuie sur le micro, dicte 15 secondes (texte de secours prêt dans un fichier `docs/demo-script.md`).
2. Le bon se remplit : client, machine, pièce, **garantie Polarys détectée**, **facture prête**.
3. `/agents` : les nouvelles cartes apparaissent en haut du journal.
4. `/clients/[id]` : la fiche du client montre la prochaine meilleure action ; on clique **Valider**.
5. `/` : le cockpit de Marion bouge (décision en moins, euros validés en plus).
6. `/offre` : le prix, notre coût réel, le retour sur investissement.

Le scénario doit marcher **sans le micro** (texte) et **sans réseau lent** (préchauffer les routes avant de monter sur scène).

## 2. Déploiement

- Vercel, projet `brevane-os`, racine `web/`, framework Next.js. Variables d'environnement côté Vercel : `DATABASE_URL` (pooler de session Supabase, celui qui marche depuis ici : hôte `aws-1-eu-west-3.pooler.supabase.com`, port 5432, utilisateur `postgres.<ref>`), plus les clés des modèles IA côté Claude (jamais `NEXT_PUBLIC_`).
- Connexions Postgres en serverless : un seul client par instance (module singleton), `max: 1` à 3 connexions, `prepare: false`, timeout court.
- Premier déploiement dans les 30 premières minutes, ensuite à chaque écran terminé.

## 3. README de soumission (Claude l'écrit à la fin, Codex fournit les captures)

En haut : nom d'équipe « sentinel », membres, **URL live**, **lien de démo**, **schéma d'orchestration IA** (Mermaid) montrant :
- la construction : Claude Code (orchestrateur : analyse des données, backend, agents, spec) + sous-agents en parallèle (chiffrage des fuites, nettoyage cœur, nettoyage messagerie, contrat de données) + Codex (maquettes, front-end, vidéo) + boucle de vérification (navigateur, requêtes de contrôle) ;
- l'exécution : 20 fichiers bruts → nettoyage Paris + Lyon → Supabase `brevane` (18 tables, 3 vues) → agents → actions validées par un humain → Brévane OS.

## 4. Vérifications avant 17:15

- `python3 ../kaoly-hackathon-2026/scripts/check_submission.py --url <URL>` passe (lancé depuis la racine du repo de soumission).
- Navigation privée sur ordinateur et téléphone : chaque écran s'ouvre, aucune erreur rouge en console, aucun texte brut de base.
- Contrôles de chiffres affichés contre la base (voir 02-data-contract.md) : non facturé 1 859 (948 / 911), factures ouvertes 3 759, renouvellement des contrats exprès ≈ 49 %.
- `grep -rn "localhost\|127.0.0.1" web/ --include=*.ts --include=*.tsx` vide ; aucune clé dans le code.
- Captures `docs/screens/*-1440.png` et `*-390.png` à jour pour chaque écran.
