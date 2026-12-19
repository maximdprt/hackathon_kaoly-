# Où Brévane perd de l'argent : chiffres calculés sur les données

> **Chiffres de référence (ceux de l'app)**
>
> Seule source à citer : les requêtes de [`spec/02-data-contract.md`](spec/02-data-contract.md) § 12, au 01/12/2026, revérifiées en direct sur la base le 19/12/2026. Ce sont les chiffres affichés dans l'app. Le reste de cette page est l'analyse pandas du matin (fenêtre au 30/11/2026, autres règles) : ses chiffres sont une **première estimation, remplacée** quand ils diffèrent.
>
> | Sujet | Chiffre de référence | Nature |
> |---|---|---|
> | Contrôles F-gas hors contrat en retard (12 mois, 6 mois si ≥ 50 t CO2eq) | **3 553 machines, 2 267 clients, 568 480 €/an** | chiffre d'affaires à vendre |
> | Garanties fabricants | **247 pièces éligibles, 72 réclamées (29 %), 158 ratées (délai de 60 j dépassé, 36 128 €), 17 encore réclamables** | résultat (borne basse) |
> | Contrats à renouvellement exprès | **59,6 %** renouvelés sur 12 mois (164 renouvelés, 111 échus) ; 111 contrats = **144 380 €/an** | chiffre d'affaires récurrent |
> | Interventions jamais facturées | **1 859 · 398 378 € HT** (stock sur ~23 mois ; Paris 948 · 204 767 €, Lyon 911 · 193 611 €) ; **≈ 137 k€ HT** (137 338 €) sur les 12 derniers mois | résultat (travail déjà fait) |
> | Impayés échus | **2 339 factures · 1 935 922 € TTC** (1 613 268 € HT), dont **458 686 € TTC à plus d'un an** (balance âgée, 490 factures) ; 1 947 factures échues < 500 € = 464 049 € TTC | trésorerie ponctuelle |
> | Clients hors contrat avec ≥ 3 pannes en 12 mois | **1 955 clients**, potentiel 1 731 180 €/an (480 € + 60 € par machine) | chiffre d'affaires à vendre (pipeline) |
>
> On n'additionne jamais ces familles entre elles, ni avec l'objectif de +1 M€/an, qui est du **résultat**.

Calcul : scripts pandas dans `analysis/` (brouillons, chemins absolus à réécrire avant de servir en production).
Fenêtre : 02/12/2024 → 30/11/2026. Montants annuels = total sur 22,5 mois × 12/22,5, visites jusqu'au 19/10/2026 seulement (au-delà du délai de facturation de 6 semaines).
Contrôle de la formule de facturation : pour Paris, estimation grille tarifaire / facture réelle = 1,00 ; Lyon 0,93.

## Fuites classées (analyse du matin)

Les chiffres en *italique* sont une **première estimation, remplacée** par l'encadré ci-dessus.

| # | Fuite | €/an | Confiance |
|---|---|---|---|
| 1 | Contrôles F-gas jamais vendus : *3 481 machines* hors contrat ≥ 5 t CO2eq sans contrôle depuis 12 mois (*2 233 clients*, 51 % R404A, 485 ≥ 50 t). → remplacé : 3 553 machines, 2 267 clients (règle des 6 mois pour ≥ 50 t). | *549 k€* → **568 480 €/an** de CA à vendre | moyenne-haute |
| 2 | Visites de retour : ≈ 5 600/an, déplacement jamais refacturable, ≈ 9 500 h technicien. | 428 k€ + capacité | moyenne |
| 3 | Contrats à renouvellement exprès expirés : *49 %* de renouvellement (→ remplacé : **59,6 %** sur 12 mois) ; 111 contrats / 144 k€ perdus sur 12 mois ; 177 de ces clients ont rappelé pour 757 pannes. | 144 k€ récurrent | haute |
| 4 | Interventions jamais facturées : Lyon 10,5 % des visites facturables (≈ 102 k€/an, stable chaque trimestre) ; Paris 0,7 % depuis l'appli (22 k€ sur 12 mois). → remplacé : 1 859 interventions, 398 378 € HT de stock, ≈ 137 k€ HT sur 12 mois. | *≈ 124 k€* → **≈ 137 k€** | haute Paris / moyenne Lyon |
| 5 | Clients sous contrat facturés à tort à Lyon : 630 factures, 624 mails « Facture LY-F… erreur » à compta@. | ≈ 48 k€ + risque de départ | haute |
| 6 | Garanties fabricants : 29 % réclamées seulement (Polarys 50 %, Inoxa 10 %), *165 ratées*. Borne basse (46 % des bons de Lyon sans ID machine). → remplacé : 247 éligibles, 72 réclamées, 158 ratées, 17 encore réclamables. | *≈ 21 k€* → **36 128 €** (ratés, total) | moyenne |
| 7 | Impayés au 30/11/2026 : *3,19 M€* TTC, DSO ≈ 67 j ; *1,95 M€* en retard ; *498 k€* > 1 an ; *1 952 factures < 500 € = 467 k€*. → remplacé (01/12/2026) : encours 3 137 505 €, 1 935 922 € échus (2 339 factures), 458 686 € > 1 an, 1 947 factures < 500 € = 464 049 €. | cash ponctuel | haute |
| 8 | *1 932 clients* hors contrat avec ≥ 3 pannes en 12 mois (→ remplacé : **1 955**). | pipeline *1,7 à 3,1 M€* → **1,73 M€** de CA à vendre | basse-moyenne |

## Appels (Aircall, 93 113 appels)
- 14,8 % manqués ; lundi 8h-10h : 32,1 % (attente 110 s contre 78 s). 64 % rappellent sous 2 h.
- « Où est le technicien » : 18,8 % de tous les appels, 37,6 % des appels avec un motif exploitable. Motif vide sur 30 % des appels.

## Ce qu'ils disent / ce que montrent les données
1. « 9 sur 10 réparés à la première visite » → 68,9 % Paris, 68,0 % Lyon.
2. « Lyon a deux fois moins de retours » → 34,0 % Lyon contre 33,5 % Paris.
3. « On facture tout ce qu'on fait » (PDG) → Lyon oublie 10,5 %.
4. « DSO ≈ 50 jours » → ≈ 67 jours.
5. « On rate la moitié des garanties » → seulement 29 % réclamées (72 sur 247) ; 158 ratées pour de bon, 17 encore réclamables. (*« 71 % ratées »* : première estimation, remplacée.)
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
