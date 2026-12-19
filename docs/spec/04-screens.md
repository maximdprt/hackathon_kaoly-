# 04 · Les écrans de Brévane OS (ordre de priorité)

Les requêtes SQL exactes et vérifiées de chaque écran sont dans `02-data-contract.md`. Les maquettes de référence sont dans `brainstorm/public/visuels/`. Tous les écrans lisent `?site=idf|lyon` (absent = Groupe). Date de référence affichée : « Données au 1er décembre 2026 ».

Rôles de démo (sélecteur en bas de la barre latérale, sans mot de passe) : **Marion** (PDG, arrive sur `/`), **Bureau** (Sandrine, facturation et recouvrement, arrive sur `/cash`), **Technicien** (arrive sur `/technicien`). Le rôle sert à afficher « Validé par Marion » ; il n'y a pas d'authentification (les juges doivent tout tester sans login).

---

## 1. `/` — Cockpit (Marion)  · maquette `tableau-marion.png`

But : en 10 secondes, Marion voit où va l'argent et ce qu'elle doit décider.

Structure de haut en bas :
1. En-tête : « Bonjour, Marion » + « Données au 1er décembre 2026 ».
2. Rangée de 2 grandes cartes :
   - **Plan de sauvegarde : objectif +1 M€/an.** Barre de progression = somme annualisée des actions validées (`agent_actions.status = 'validee'`, montant × 1 si `recurring`, sinon montant ponctuel compté à part) ÷ 1 000 000. Sous la barre : « Potentiel identifié : X € » (somme des montants de toutes les actions + fuites calculées). Échéance « 30/06/2027 ». Lien source.
   - **Argent à récupérer maintenant** : total en euros + détail en 4 lignes (Interventions non facturées, Impayés en retard, Garanties à réclamer, Contrats à renouveler), chacune cliquable vers `/cash` ou `/commercial`.
3. **« N décisions attendent votre accord »** : les 3 à 5 `agent_actions` en attente les plus prioritaires (priority puis montant), au format `ActionCard` compact (client, action, montant, Valider / Examiner).
4. **Comparaison des agences** : tableau Paris / Lyon / Groupe : interventions non facturées (nombre + €), réparation au premier passage (%), contrats exprès renouvelés (%), impayés en retard (€), appels perdus le lundi 8h-10h (%). Chaque cellule a sa source.
5. **Ce qu'ils disent / ce que montrent les données** (petit encart, 3 lignes) : « 9 sur 10 au premier passage » → 69 % ; « DSO 50 jours » → 67 ; « on facture tout » → Lyon 10,5 % non facturé. Les valeurs de droite viennent des requêtes.

États : squelettes pendant le chargement. Si `agent_actions` est vide : « Les agents n'ont encore rien préparé. Lancez une analyse depuis Agents IA. »

---

## 2. `/clients` et `/clients/[id]` — Fiche client unifiée  · maquette `fiche-client.png`

**Liste** : recherche par nom (insensible aux accents), filtre site, filtres rapides par étiquette (À relancer, Obligation F-gas, À convertir, À renouveler). Colonnes : Client, Site, Segment, Machines, Contrat (palier ou « Aucun »), Impayés (€, rouge si > 0), Score. 50 par page, tri par score ou impayés.

**Fiche** (3 colonnes à 1440 px, empilées en dessous de 1020 px) :
- En-tête : nom (28 px), ville + site, étiquettes, **ScoreRing** avec ses critères en liste (ex. « 4 pannes sans contrat en 12 mois +25 », « 2 machines en retard de contrôle F-gas +20 », « 36 784 € en retard −30 »), bouton « Voir les doublons Paris / Lyon » si `siret_shared_cross_site`.
- Colonne 1 : **Parc machines** (type, marque, âge, gaz, charge, t CO2eq, dernier contrôle, badge « Contrôle en retard ») ; **Contrat** (palier, prix annuel, date de début, renouvellement exprès/tacite, statut, prochaine échéance) ; **Contrôle F-gas**.
- Colonne 2 : **Factures et impayés** (montant total en retard en grand, rouge ; liste des factures ouvertes avec jours de retard et relances) ; **Historique des interventions** (frise : date, type, résultat, technicien, lien vers le bon).
- Colonne 3 : panneau **Prochaine meilleure action** (première `agent_action` en attente pour ce client, sinon proposition calculée depuis le score) avec Valider / Modifier / Ignorer ; **Échanges récents** (5 derniers mails et appels reliés, avec canal, date, objet/raison).

---

## 3. `/technicien` — Application technicien  · maquette `telephone-technicien.png`

Conçue pour 390 px. Sur grand écran, affichée dans un `PhoneFrame` centré avec, à droite, une explication courte (« Ce que voit le technicien dans son camion ») — utile pour la démo.

Écrans (navigation interne par étapes, pas de barre latérale) :
1. **Qui es-tu ?** Liste des techniciens (nom, site), recherche. Choix mémorisé (localStorage).
2. **Mes interventions** pour une date (sélecteur 1 → 5 décembre 2026) depuis `scheduled_interventions` : créneau, client, adresse/ville, machine, priorité (P1 en rouge), statut (Planifiée, En cours, En attente de pièce), pièce attendue. Toucher une carte ouvre le détail : machine (marque, modèle, âge, gaz, charge), couverture contrat (« Sous contrat Confort : main d'œuvre incluse »), 3 dernières interventions sur cette machine.
3. **Dicter mon bon** (bouton plein écran en bas « Dicter mon bon ») :
   - gros bouton micro (≥ 72 px) qui enregistre (MediaRecorder, webm/opus), affiche une onde et un chrono ;
   - zone « ou écris-le ici » (texte) — **obligatoire comme secours pour la démo** ;
   - bouton photo (input `capture="environment"`), optionnel.
   - Envoi → `POST /api/agents/bon` (voir 05-agents-contract.md) avec l'intervention planifiée en contexte.
4. **Bon rempli** (réponse de l'agent, présentée comme un message de l'assistant) : « J'ai rempli le bon à partir de ton vocal. » puis carte : client, machine, panne constatée, travail fait, pièces (référence + libellé + quantité, « à commander » si besoin), temps passé, résultat ; encarts **Garantie détectée** (fabricant, délai restant), **Facture prête** (montant HT estimé, « envoyée au bureau pour validation ») ou « Sous contrat : rien à facturer », **Devis à faire** si l'appareil est à remplacer, **Registre fluides** si du gaz a été manipulé. Boutons **Valider le bon** (plein, 56 px) et **Modifier**.
5. Après validation : « C'est envoyé. Bonne route. » + les cartes créées apparaissent dans `/agents` et dans la fiche client.

Textes au tutoiement, phrases très courtes, aucun jargon informatique.

---

## 4. `/cash` — Facturation et trésorerie  · maquette `pipeline-cash.png`

En-tête : bandeau de 3 chiffres (« 1 859 interventions non facturées · X € estimés », « Y € d'impayés en retard », « Z garanties à réclamer ») — tous calculés.

Onglet **Pipeline** (par défaut) : kanban 4 colonnes **Détecté → Préparé → Validé → Encaissé** avec le total en euros en haut de chaque colonne.
- Détecté = lignes trouvées par les vues (non facturé, impayés, garanties candidates) qui n'ont pas encore d'action.
- Préparé = `agent_actions` en attente.
- Validé = `agent_actions` validées.
- Encaissé = factures effectivement payées après une relance (`invoices.paid_date` non nul et `reminder_count > 0`) — preuve que le recouvrement marche.
Chaque carte = `ActionCard` compacte.

Onglet **Non facturé** : tableau de `v_unbilled_interventions` (date, client, site, type, résultat, technicien, montant estimé, jours depuis la visite, alerte « au-delà de 6 semaines = jamais facturé »), action « Préparer la facture » (appelle l'agent facturation).
Onglet **Impayés** : `v_receivables` triées par retard × montant, tranches d'ancienneté (0-30, 31-60, 61-90, 91-180, > 180 jours) en barres horizontales, action « Préparer la relance ».
Onglet **Garanties** : réclamations existantes (statut) + candidates (pièce remplacée sous garantie), **compte à rebours avant les 60 jours** en ambre puis rouge.

---

## 5. `/agents` — Journal des agents IA  · maquette `journal-agents.png`

- Fil chronologique de `agent_actions` (le plus récent en haut) : heure, icône et nom de l'agent, titre, client, montant, statut (`StatusBadge`), « validé par … à … », lien source. Filtres : agent, statut, site.
- Compteurs en haut : actions préparées aujourd'hui, validées, euros validés, temps humain économisé estimé (hypothèse affichée : 4 min par facture, 20 min par réclamation, 3 min par relance — issues des entretiens).
- Bouton **« Lancer une analyse »** : appelle `POST /api/agents/run` (Claude) et rafraîchit le fil. N'apparaît que si la route répond.
- Colonne droite : **schéma des agents** (SVG simple) : sources (Interventions, Factures, Contrats, Parc, Mails, Appels) → Cerveau Brévane (Supabase) → 7 agents → validation humaine → actions. C'est aussi le schéma d'orchestration « runtime » pour le jury.

---

## 6. `/machines` — Parc machines et F-gas  · maquette `parc-machines.png`

- Bandeau : « N machines hors contrat soumises au contrôle F-gas, dont M en retard » + potentiel en euros.
- Tableau filtrable (site, gaz, en retard, sous contrat ou non, marque) : machine, client, marque/modèle, âge, gaz, charge (kg), t CO2eq, périodicité (12 ou 6 mois), dernier contrôle, **prochain contrôle** (rouge si en retard), contrat.
- Panneau détail machine : fiche, historique des pannes (frise), pièces changées, « Risque de panne » (règle simple et affichée : âge > 10 ans et ≥ 2 pannes en 12 mois = élevé), bouton « Proposer le contrôle » (crée une action agent F-gas).

---

## 7. `/commercial` — Campagnes  · maquette `campagnes-commerciales.png`

Trois cartes de campagne, chacune : titre, nombre de clients ciblés, potentiel en euros (calculé), explication en une phrase, aperçu du courrier (texte généré ou modèle), liste des clients (tableau dépliable), bouton « Préparer la campagne » qui crée les `agent_actions` correspondantes (validation commerciale ensuite).
1. **Mise en conformité F-gas** — « La loi oblige vos clients à faire contrôler leurs installations : on le leur propose. »
2. **Conversion en contrat** — clients avec ≥ 3 pannes en 12 mois sans contrat : « Vous avez payé X € de dépannages cette année ; le contrat Essentiel coûte Y € ».
3. **Renouvellements** — contrats exprès échus non renouvelés + échéances dans les 60 jours.

---

## 8. `/offre` — L'offre à Brévane

Page sobre, imprimable, qui sert de slide contrat :
1. **Ce que Brévane reçoit lundi** (4 puces : le bon vocal pour 62 techniciens, le chasseur de cash, le radar clients, un seul outil Paris + Lyon).
2. **Le prix** : mise en place 4 900 € (sous le seuil de 10 k€), abonnement ≈ 1 200 €/mois, 10 % de ce qui est récupéré.
3. **Notre coût réel** : tableau hébergement + IA (coût par bon, par relance, × volumes réels de Brévane : ≈ 27 000 interventions/an, etc.) → marge.
4. **Le retour sur investissement** : euros récupérables (somme des fuites, calculée) contre prix annuel → « chaque euro payé en rapporte X ». Curseur « part réellement captée » (30 / 50 / 70 %).
5. **Pourquoi signer sous la sauvegarde** : zéro embauche, zéro licenciement, pas d'investissement > 10 k€, payé en grande partie au succès, chiffres présentables à l'administratrice judiciaire.

---

## 9. Transversal

- **`/source/[table]/[id]`** : affiche la ligne brute (libellés traduits) de la table d'origine + la requête qui produit le chiffre, avec « Ce chiffre vient de la table X de la base Brévane ». Liste blanche de tables.
- **Ctrl+K** : palette de recherche globale.
- **Filtre de site** partout.
- **Page 404** et erreurs en français.
- **Pas d'écran Planning/dispatch, Boîte de réception, Mémoire ou Équipe dans la navigation** tant qu'ils ne fonctionnent pas sur les vraies données (ils pourront être ajoutés si le temps le permet, dans cet ordre : Boîte de réception, Planning).
