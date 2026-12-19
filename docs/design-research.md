# Brévane OS — Du bon de Manon à la décision de Marion

> **Document de recherche antérieur (19/12/2026, matin).** Les patterns restent utiles, mais la palette proposée ici (bleu `#1f5f99`, papier blanc, fond `#f6f7f9`) a été remplacée : la référence est [`DESIGN.md`](../DESIGN.md) — fond gris bleuté `#E0E5EB`, cartes `#EDF0F4`, action en nuit, cyan réservé à l'IA, logo Sentinel version 2.

**Test pour le jury** — En dix secondes, Marion doit pouvoir montrer la somme en jeu, ouvrir sa preuve et nommer la personne qui peut agir. Sur `/demo`, le jury doit ensuite voir le même bon passer du téléphone au bureau sans changement de page.

Les [maquettes](../brainstorm/public/visuels/) guident la composition. Le [système visuel](spec/03-design-system.md) fixe les composants. Les [décisions 07](spec/07-decisions.md) priment pour les calculs, les états et le périmètre.

## 1. Dix patterns à reprendre

| Écran | Référence publique | Adaptation à Brévane |
|---|---|---|
| 1. Cockpit · objectif | [Tremor · Progress Bar](https://www.tremor.so/docs/visualizations/progress-bar) | Aligner résultat récurrent estimé en €/an et pourcentage au-dessus de la barre. Inscrire objectif et échéance au-dessous. Seul le résultat annualisé des actions validées remplit la barre. Isoler trésorerie attendue et potentiel sur deux lignes. |
| 2. Cockpit · comparaison | [shadcn/ui · Data Table](https://ui.shadcn.com/docs/components/radix/data-table) | Une ligne par indicateur, colonnes Paris, Lyon, Groupe. Teinter légèrement Groupe comme dans `tableau-marion.png`. Aligner les unités et donner à chaque cellule un lien source nommé, par exemple « Source des impayés de Lyon ». À 390 px, empiler les trois valeurs sous chaque indicateur. |
| 3. Fiche client · contexte | [Twenty · CRM open source](https://twenty.com/product) | À 1 440 px, fixer trois repères visuels sous le nom du client. À gauche, machine et couverture. Au centre, factures puis interventions. À droite, décision en attente. Sous 1 020 px, empiler en commençant par la décision. |
| 4. Fiche client · suivi | [folk · rappels de suivi](https://help.folk.app/en/articles/5664265-frequent-reminders-best-practices) | Dans le panneau de droite, nommer le geste précis, son échéance et le dernier échange utile. Pour une relance, laisser consulter le dernier appel avant de valider. Masquer l’échéance si elle est inconnue. |
| 5. Journal · activité | [Atomic CRM de Marmelab · fil d’activité](https://marmelab.com/atomic-crm/) | Reprendre la frise de `journal-agents.png`. Heure à gauche, agent et verbe au centre, montant et source à droite. Relier les propositions de garantie et de facturation au même bon. Garder la décision humaine datée dans le fil. |
| 6. Journal · traitement | [Linear · Triage](https://linear.app/docs/triage) | Ouvrir sur « En attente ». Examiner la preuve dans un panneau latéral en conservant filtre et position. Afficher Valider, Modifier, Ignorer. Après réponse du serveur, laisser lire le reçu sur place avant de passer à la suite. |
| 7. Technicien · dictée | [Mobbin · parcours d’enregistrement](https://mobbin.com/explore/mobile/flows/recording-audio-video) | Micro de 72 px, libellés « Dicter mon bon » puis « Arrêter ». Montrer la transcription au fil de la voix. Laisser « Ou écris ton bon » accessible en permanence. Si le micro est refusé, placer le curseur dans le texte sans effacer la saisie. |
| 8. Technicien · relecture | [Dynamics 365 Field Service · aperçu des mises à jour](https://learn.microsoft.com/en-us/dynamics365/field-service/work-order-update) | Transformer le récit en champs corrigibles. Sur le cas Kalda, séparer « Pièces sous garantie » et « Déplacement et main-d’œuvre facturables ». L’aperçu ne crée rien. Seul « Valider le bon » transmet les propositions au bureau. |
| 9. Cash · étapes | [Linear · vue tableau](https://linear.app/docs/board-layout) | Trois colonnes fixes, Détecté → Préparé → Validé. Ouvrir la pièce depuis la carte. Le statut suit la décision enregistrée. Désactiver le glisser-déposer qui contournerait la validation. Sur mobile, choisir l’étape par onglet et afficher une seule liste. |
| 10. Cash · montants | [Attio · calculs par colonne](https://attio.com/help/reference/managing-your-data/views/create-and-manage-kanban-views) | Garder le nombre de dossiers en tête et calculer les sous-totaux par unité homogène. Sur chaque carte, aligner client, motif, montant avec HT ou TTC, ancienneté et source. Trier par montant décroissant au sein d’une même catégorie. |

Pour l’intégration, les [blocs de tableau de bord shadcn/ui](https://ui.shadcn.com/blocks/dashboard) et les [modèles Next.js de Vercel](https://vercel.com/templates/next.js/admin-dashboard) servent de références pour la navigation repliable et les tables. Conserver les composants de `web/` pour cette heure de travail.

## 2. Direction artistique — Le carnet d’entretien du frigoriste

Reprendre la précision d’une fiche d’atelier. Sur le téléphone, dans le journal et sur la fiche client, répéter le même en-tête compact issu du bon sélectionné. Pour la démo, on doit reconnaître **Kalda KAL-CF260** au premier regard, puis « Chambre froide positive · Lyon » et le lien « Bon PLAN-2026-0181 ». Cette continuité raconte l’unification des outils.

- **Palette** — Fond gris froid `#f6f7f9`, papier blanc, encre `#14181f`, texte secondaire `#5b6573`, filets `#dfe3e8`. Bleu `#1f5f99` pour agir et ouvrir la preuve, bleu pâle `#eef5fb` pour la sélection et les en-têtes.
- **États** — Ambre `#b54708` pour « En attente », vert `#067647` pour « Validé » ou un gain prouvé, rouge `#b42318` pour retard, perte ou alerte. Toujours un libellé. Laisser les estimations neutres.
- **Typographie** — IBM Plex Sans via `next/font`, graisses 400/500/600. Titres 28 et 18 px, texte 15 px, tableau 14 px, sources 13 px. Montant dominant 40 px/600. Chiffres tabulaires, format `fr-FR`, montant et unité insécables. Garder la valeur exacte accessible à côté de l’arrondi.
- **Densité** — Grille de 8 px, marges de 32 px, intervalles de 16 px, rayon de 8 px. Lignes de 44 px, séparateur horizontal fin, texte à gauche et euros à droite. Au survol, fond `#fafbfc`. Au clavier, anneau bleu de 2 px. Garder une vraie ancre sur le nom du dossier.
- **Retour de validation** — Bloquer le double clic pendant « Validation… ». Au succès, afficher « Validé par [nom] à [heure] » avec les valeurs du serveur, fondu d’opacité de 160 ms en décélération. Annoncer via `role="status"`. En cas d’échec, garder le bon et proposer « Réessayer » sur place. Couper la transition avec `prefers-reduced-motion`.

### Deux rendus facultatifs, après stabilisation du parcours

Suivre la [construction isométrique d’IBM](https://www.ibm.com/design/language/illustration/isometric-style/design/) et le petit dessin de `parc-machines.png`. Une chambre froide de 112 × 88 px dans le détail machine aide à reconnaître la famille d’équipement. Un camion frigorifique de 160 × 100 px peut accompagner le texte de `/technicien` sur bureau, hors du téléphone. Aucun rendu sur le cockpit, dans les états vides ou sur l’écran partagé.

**Consigne pour ImageGen** — Générer le premier objet seul, fond transparent activé, avec cette demande.

> Vue isométrique orthographique de trois quarts, chambre froide positive modulaire, panneaux isolants blanc mat, porte entrouverte, poignée et charnières acier, évaporateur intérieur à deux ventilateurs. Rendu 3D de catalogue technique, arêtes nettes, un détail bleu #1f5f99, lumière diffuse en haut à gauche, ombre de contact très légère. Objet entier centré, marge 12 %, fond transparent, sans sol, personne, logo, texte ni cote. Silhouette lisible à 112 px.

Réutiliser le premier rendu comme référence de style dans ImageGen. Remplacer le sujet par « petit porteur frigorifique blanc, caisse isolée, groupe froid au-dessus de la cabine ». Vérifier porte, roues et groupe à taille réelle. Exporter à deux fois la taille affichée, réserver les dimensions et utiliser `alt=""` si le texte adjacent décrit l’objet. Présenter ces vues comme illustrations génériques, sans prétendre reproduire le modèle Kalda.

## 3. Une heure dans web/ — par impact décroissant sur le jury

Budget de finition une fois les routes et données P0 disponibles. Chaque ligne donne un test de réussite.

| Rang | Durée | Intervention | Ce que le jury peut vérifier |
|---|---:|---|---|
| 1 | 15 min | `/demo` · Manon à gauche, bureau à droite. Au retour de la confirmation, retrouver les actions par leurs identifiants et mettre à jour le journal sans recharger. | Le même client et la même machine apparaissent des deux côtés. Le bureau garde la main sur la facture. |
| 2 | 12 min | `app/page.tsx` · Remplacer « Actions à examiner » par les trois premières décisions réelles, triées par priorité puis montant. Rapprocher chaque preuve du montant correspondant. | Depuis le cockpit, Marion ouvre une facture en retard et retrouve son montant exact sans chercher. |
| 3 | 10 min | `/technicien` · Tester le refus du micro, la correction du bon et le bouton de confirmation de 56 px au-dessus de la zone sûre. | À 390 px, Manon termine au clavier. La pièce couverte et le travail facturable restent distincts. |
| 4 | 9 min | `/agents` et fiche client · Partager le reçu de validation et le lien vers le bon. Tester un double clic puis rouvrir le dossier. | Une seule décision persiste, avec auteur et heure. |
| 5 | 8 min | `app/globals.css` et composants · Harmoniser chiffres, unités, alignements, contraste et focus. Contrôler à 1 440 et 390 px. | Aucun montant coupé, aucun défilement horizontal. La première décision reste visible sur le vidéoprojecteur. |
| 6 | 6 min | Si P0 est stable, vérifier les trois colonnes Cash et leurs sous-totaux. Sinon, rejouer le parcours P0 en navigation privée, offre comprise. | Le jury peut distinguer ce qui est détecté, ce qui est validé et ce qui reste à encaisser. |

## 4. Pièges à éviter

- **Copier les chiffres des maquettes.** Le journal de collaboration et la décision 07 citent des totaux différents pour le non-facturé. Lire `v_unbilled_priced.estimated_amount_ht` avec le filtre d’agence, préciser la période du stock et ouvrir les lignes sources. Aucun chiffre métier en dur.
- **Additionner des promesses.** Séparer stock HT, impayés TTC, trésorerie ponctuelle attendue et résultat annuel estimé. Supprimer « Encaissé » et « Récupéré depuis lundi » en l’absence de preuve de paiement.
- **Confondre les dates.** Les retards sont calculés au 1er décembre 2026. L’intervention de Manon est planifiée le 3 décembre. Afficher chaque date dans son contexte.
- **Simuler de l’activité.** Éviter les ondes factices, le badge « En direct » sans actualisation, les compteurs animés et les boutons sans effet. Si le journal est vide, indiquer comment créer le premier bon.
- **Diluer la démonstration.** Garder la recherche clients simple. Reporter photo, score avancé, raccourci global, décor 3D et nouvelles dépendances tant que le parcours complet reste fragile.
