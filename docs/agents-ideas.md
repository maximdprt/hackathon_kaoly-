# Idées d'agents pour Brévane 2.0

Chaque agent part d'une douleur prouvée dans les données (`docs/data-findings.md`). Classés selon les 3 couches de Kaoly : saisie terrain, cerveau, agents à côté des équipes, plus les nouveaux revenus.

## Saisie terrain (le technicien)
1. **Carnet vocal** : vocal WhatsApp en français après l'intervention → compte rendu structuré (machine, pièces, durée, garantie, devis à faire, fluide). Douleur : Lyon oublie 10,5 % des facturations, 46 % des bons sans ID machine.
2. **Copilote diagnostic** : le junior demande à voix haute « pompe Glacéo qui ne vidange plus » ; l'agent répond à partir des 54 000 interventions passées (quelle pièce a réglé ce défaut sur ce modèle). Douleur : « tout est dans la tête des anciens », 3 appels par semaine aux seniors.
3. **Photo de plaque** : photo de la plaque signalétique → machine, contrat, garantie, charge de fluide retrouvés.

## Cerveau de l'entreprise
4. **Cerveau Brévane** : un seul client, une seule machine, un seul contrat entre Paris et Lyon (doublons fusionnés). Répond en 1 s à « ce client est-il sous contrat ? » (aujourd'hui 1 à 2 min × 40 appels par jour et par conseiller).
5. **Chasseur de contradictions** : confronte ce que disent les équipes à ce que montrent les données (8 écarts déjà trouvés). C'est la demande n°1 de la PDG.

## Agents à côté des équipes
6. **Agent facturation** : chaque intervention terminée → facture brouillon le jour même, couverture du contrat vérifiée. 124 k€ non facturés + 48 k€ de litiges.
7. **Agent garanties** : repère la pièce remplacée sous garantie, pré-remplit la réclamation (PDF Glacéo, portail Polarys), surveille le délai de 60 jours. 71 % ratées.
8. **Agent renouvellement** : propose le renouvellement 60 jours avant l'échéance ; relance les 177 clients partis qui appellent encore. 144 k€/an.
9. **Agent recouvrement** : relances graduées, y compris les 1 952 petites factures jamais relancées (467 k€). 1,95 M€ en retard.
10. **Agent « il arrive quand ? »** : prévient le client par SMS/WhatsApp de l'heure d'arrivée. 19 à 38 % des appels ; 32 % d'appels perdus le lundi matin.
11. **Standard vocal** : décroche, identifie le client et son contrat, crée l'intervention avec la priorité P1/P2/P3.
12. **Agent kit camion** : recalcule le stock de chaque camion à partir des pièces qui ont causé des retours (94 % absentes du kit de 2019) et des marques de sa zone. ≈ 5 600 retours par an.
13. **Agent devis express** : la note du technicien devient un devis de remplacement (appareil, équivalent actuel, pose, dépose). D'une semaine à le jour même.
14. **Agent planification** : affecte les P1 selon la distance, la marque maîtrisée et les pièces dans le camion (aujourd'hui « à l'œil »).

## Nouveaux revenus
15. **Agent F-gas** : 3 481 machines hors contrat soumises au contrôle obligatoire ; propose et planifie le contrôle. 549 k€/an.
16. **Agent canicule** : météo → pannes probables → visites préventives et stock avant la vague de chaleur, offre de contrat.
17. **Agent conversion** : 1 932 clients avec ≥ 3 pannes par an sans contrat ; offre personnalisée « vous avez payé X, le contrat coûte Y ».

## Pour la PDG
18. **Le brief du lundi de Marion** : € récupérés par les agents cette semaine, décisions qui attendent son accord, rien sans validation humaine.

## Combinaison recommandée pour la démo (une seule boucle, sur les vraies données)
Vocal du technicien (1) → cerveau (4) → 4 agents agissent : facture (6), garantie (7), devis (13), F-gas ou renouvellement (15/8) → brief de Marion (18) qui montre les € et attend sa validation.
