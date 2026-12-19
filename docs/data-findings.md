# Où Brévane perd de l'argent : chiffres calculés sur les données

Calcul : scripts pandas dans `analysis/` (brouillons, chemins absolus à réécrire avant de servir en production).
Fenêtre : 02/12/2024 → 30/11/2026. Montants annuels = total sur 22,5 mois × 12/22,5, visites jusqu'au 19/10/2026 seulement (au-delà du délai de facturation de 6 semaines).
Contrôle de la formule de facturation : pour Paris, estimation grille tarifaire / facture réelle = 1,00 ; Lyon 0,93.

## Fuites classées

| # | Fuite | €/an | Confiance |
|---|---|---|---|
| 1 | Contrôles F-gas jamais vendus : 3 481 machines hors contrat ≥ 5 t CO2eq sans contrôle depuis 12 mois (2 233 clients, 51 % R404A, 485 ≥ 50 t). | 549 k€ (à vendre) | moyenne-haute |
| 2 | Visites de retour : ≈ 5 600/an, déplacement jamais refacturable, ≈ 9 500 h technicien. | 428 k€ + capacité | moyenne |
| 3 | Contrats à renouvellement exprès expirés : 49 % de renouvellement ; 111 contrats / 144 k€ perdus sur 12 mois ; 177 de ces clients ont rappelé pour 757 pannes. | 144 k€ récurrent | haute |
| 4 | Interventions jamais facturées : Lyon 10,5 % des visites facturables (≈ 102 k€/an, stable chaque trimestre) ; Paris 0,7 % depuis l'appli (22 k€ sur 12 mois). | ≈ 124 k€ | haute Paris / moyenne Lyon |
| 5 | Clients sous contrat facturés à tort à Lyon : 630 factures, 624 mails « Facture LY-F… erreur » à compta@. | ≈ 48 k€ + risque de départ | haute |
| 6 | Garanties fabricants : 29 % réclamées seulement (Polarys 50 %, Inoxa 10 %), 165 ratées. Borne basse (46 % des bons de Lyon sans ID machine). | ≈ 21 k€ | moyenne |
| 7 | Impayés au 30/11/2026 : 3,19 M€ TTC, DSO ≈ 67 j ; 1,95 M€ en retard ; 498 k€ > 1 an ; 1 952 factures < 500 € = 467 k€. | cash ponctuel | haute |
| 8 | 1 932 clients hors contrat avec ≥ 3 pannes en 12 mois. | pipeline 1,7 à 3,1 M€ | basse-moyenne |

## Appels (Aircall, 93 113 appels)
- 14,8 % manqués ; lundi 8h-10h : 32,1 % (attente 110 s contre 78 s). 64 % rappellent sous 2 h.
- « Où est le technicien » : 18,8 % de tous les appels, 37,6 % des appels avec un motif exploitable. Motif vide sur 30 % des appels.

## Ce qu'ils disent / ce que montrent les données
1. « 9 sur 10 réparés à la première visite » → 68,9 % Paris, 68,0 % Lyon.
2. « Lyon a deux fois moins de retours » → 34,0 % Lyon contre 33,5 % Paris.
3. « On facture tout ce qu'on fait » (PDG) → Lyon oublie 10,5 %.
4. « DSO ≈ 50 jours » → ≈ 67 jours.
5. « On rate la moitié des garanties » → 71 %.
6. « Le kit de 2019 est dépassé » → 94 % des pièces qui causent un retour n'y sont pas (cartes de régulation, électrovannes, compresseurs, pompes de vidange, ventilateurs EC).
7. « Un appel sur trois perdu le lundi matin » → 32 %, confirmé.
8. « Un tiers des charges fluides manquent à Lyon » → 27,3 % (Paris 4,3 %).

## Pièges dans les données
- Lyon : séparateur `;`, BOM, décimales françaises, dates jj/mm/aa et jj/mm/aaaa mélangées, durées « 1h16 » ou en minutes.
- `parc_equipements.csv` : virgule, mais dates de mise en service jj/mm/aaaa et `charge_kg` en décimale française entre guillemets pour Lyon.
- Interventions Lyon : 46 % sans ID machine, pas de colonne contrat ni code panne, les retours ne pointent pas vers la visite d'origine ; pièces surtout dans le texte libre `Observations`.
- Factures Lyon : 1 721 factures d'intervention sans `Réf. bon` (rapprochées client + date ≤ 60 j).
- Contrats exprès actifs : `date_fin` vide, l'anniversaire se calcule.
- Données postérieures à l'export (factures jusqu'au 08/12) : à exclure pour les impayés.
- Initiales de techniciens non uniques ; noms clients avec casse et accents variables.
