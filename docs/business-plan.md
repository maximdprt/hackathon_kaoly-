# Business plan Sentinel

> Tous les chiffres sortent de [`business-plan.py`](business-plan.py) (requêtes sur la base Brévane au 01/12/2026, mêmes fenêtres que l'app), des documents officiels du hackathon (`kaoly-hackathon-2026/data/documents/`) ou d'une source web citée. Les hypothèses sont nommées `H_…` dans le script, et on peut les changer puis relancer `python docs/business-plan.py`.

## Summary in English (for the pitch)

- **Value for Brévane, year 1 (central case): ≈ €326k of extra operating profit**, which is about one third of the €1M/year target in the safeguard plan. The prudent case gives €98k and the high case €542k. Revenue, profit and cash are kept separate. The breakdown is €69k of work done but never invoiced, €6k of manufacturer warranty credits, €76k of margin on F-gas leak checks sold and €14k on renewed contracts. The remaining €162k depends on quotes being sent within 2 days, and that part is a correlation, discounted by 75%.
- **Cash: about €45k, once**, because Lyon would invoice as fast as Paris (17.0 days → 2.0 days). Payment reminders do **not** create cash: 95.9% of reminded invoices are paid within 6 months of the due date, compared with 98.0% of the others. So our success fee applies only to **new money** (invoices that were never issued, warranty credits, contracts signed).
- **Price: €4,900 setup + €19 per technician per month + 10% of new money.** For Brévane, year 1 central: €31.5k in total, so the payback is about 1.2 months and the profit is 10× the fee. **Our real cost is about €1.5k/year** (Claude Sonnet 5.5 at $2/$10 per million tokens × 26,292 job reports and 13,860 reminders, plus about $50/month of hosting), which gives a **≈ 94% gross margin** on recurring revenue.
- **Market (France):** 2,600 refrigeration, commercial kitchen and air-conditioning contractors, 33,900 employees and €6.87bn of revenue in 2025 (SNEFCCA/Xerfi survey 2026). Firms with 20 or more employees make 51.5% of that revenue.
- **Ask: €400k pre-seed at a €2.4M pre-money valuation (14% dilution).** That covers 18 months of burn (€292k) plus 25% margin, and it reaches 28 customers and €300k of ARR by the end of 2029. This valuation sits below the European pre-seed/seed median (€6M, PitchBook Q1 2026) because we have no revenue yet.

---

## 1. Valeur pour Brévane (année 1)

### 1.1 Mesures de base (base Brévane, 12 mois au 01/12/2026)

| Mesure | Valeur | Requête (`business-plan.py`) |
|---|---:|---|
| Interventions terminées | 26 292 | `visits` |
| Factures émises / relances envoyées | 21 602 / 13 860 | `invoices` |
| Techniciens au planning (1-5/12/2026) | 62 | `team` |
| Interventions jamais facturées, 12 mois | 659 · **137 338 € HT** | `unbilled12` (stock total 1 859 · 398 378 €) |
| Garanties : acceptées / refusées | 37 / 25, soit **59,7 %** acceptées ; avoir moyen 256 € | `warranty` |
| Garanties ratées (§ 12) | 158 · 36 128 € sur 676 jours, soit **19 507 €/an** | 36 128 × 365 / 676 |
| Payées sous 6 mois après échéance | **95,9 %** si relancées (10 568) contre **98,0 %** sinon (17 049) | `reminder_effect` |
| Devis acceptés | 42,2 % si envoyés en 2 jours ou moins (813), 32,0 % au-delà (3 939), 33,7 % en moyenne | `quotes_speed` |
| Devis envoyés en plus de 2 jours (12 mois) | 1 940 · 23,66 M€ HT | `quotes12_slow` |
| Délai entre visite et facture | Lyon **17,0 j**, Paris **2,0 j** ; CA d'intervention Lyon 1,09 M€ TTC | `bill_delay` |

### 1.2 Conversion du chiffre d'affaires en résultat (hypothèse explicite)

- **Coût d'une heure de technicien : 28,30 €.** Le coût employeur moyen est de 45 484 €/an (milieu des bandes `annual_cost_*` des 62 techniciens). On le divise par 1 607 h, la durée légale annuelle ([service-public.fr](https://www.service-public.fr/particuliers/vosdroits/F1911)). Contrôle : la somme des bandes de la table employés (6,81 M€) est cohérente avec les 7,41 M€ de charges de personnel des comptes 2026, qui incluent l'intérim.
- **Frais de véhicule et frais généraux par visite : 51,57 €.** Ce sont les autres charges externes 2026 (1 420 k€) divisées par 27 533 visites. C'est une borne haute, puisque ce poste inclut aussi les loyers et les logiciels.
- **Marge d'un contrôle F-gas : 39,7 %.** Le prix moyen est de 160 €/machine/an (568 480 € / 3 553). Le temps moyen mesuré est de 95 min (sur place + trajet, 1 998 contrôles). Coût : 95/60 × 28,30 + 51,57 = 96,47 €.
- **Marge sur contrats et devis : 26,8 %.** C'est la contribution de Brévane, calculée comme (CA − achats − masse salariale Technique et Installation − charges externes) / CA, à partir des comptes 2026 et de la table employés.

### 1.3 Scénarios (résultat, chiffre d'affaires et trésorerie séparés)

Taux retenus :
- **Captation des fuites de résultat** : 30, 50 ou 70 % (mêmes taux que la page `/impact`).
- **Vente de F-gas** : 20 % en prudent ; 33,7 % en central, soit le taux d'acceptation mesuré des devis ; 42,2 % en haut, soit le taux mesuré pour les devis envoyés en 2 jours ou moins.
- **Contrats exprès perdus récupérés** : 20, 35 ou 50 %.
- **Devis** : l'écart de 10,2 points entre devis rapides et lents est une corrélation, pas une preuve de cause. On n'en garde que 0, 25 ou 50 %.

| Année 1, € | Prudent | Central | Haut | Nature |
|---|---:|---:|---:|---|
| Non facturé récupéré (137 338 × captation) | 41 202 | 68 669 | 96 137 | résultat (travail déjà fait, marge 100 %) |
| Avoirs de garantie (19 507 × 59,7 % × captation) | 3 492 | 5 821 | 8 149 | résultat |
| F-gas vendus (568 480 × taux) | 113 696 CA | 191 766 CA | 239 838 CA | CA → × 39,7 % |
| → marge F-gas | 45 146 | 76 145 | 95 233 | résultat |
| Contrats exprès sauvés (144 380 × taux) | 28 876 CA | 50 533 CA | 72 190 CA | CA → × 26,8 % |
| → marge contrats | 7 731 | 13 530 | 19 328 | résultat |
| Devis envoyés en 2 jours (23,66 M€ × 10,2 pts × part causale) | 0 | 603 458 CA | 1 206 917 CA | CA → × 26,8 % |
| → marge devis | 0 | 161 569 | 323 138 | résultat |
| **Résultat total** | **97 571** | **325 734** | **541 985** | à comparer aux +1 M€/an |
| **Part de l'objectif de +1 M€** | **9,8 %** | **32,6 %** | **54,2 %** | |
| Trésorerie ponctuelle (Lyon facture comme Paris : 1 094 656 € TTC × 15,0 j / 365) | 45 026 | 45 026 | 45 026 | trésorerie, une seule fois |

À ne pas compter :
- **Les 1,94 M€ d'impayés.** Relancer ne change rien (95,9 % contre 98,0 %).
- **Le pipeline de 1,73 M€** (1 955 clients à au moins 3 pannes sans contrat) : aucune mesure de conversion à froid n'existe.
- **Le stock non facturé de plus de 12 mois** (261 k€) : difficile à facturer.
- **Les heures rendues** (≈ 9 700 h/an de revisites, soit 5 561 × 105 min) : ce sont de la capacité, pas du résultat, puisqu'il n'y a pas de licenciement. Ces heures servent à absorber les contrôles F-gas vendus. 3 553 contrôles × 95 min ≈ 5 600 h, ce qui tient dans cette capacité.

**À dire sur scène :** « Sentinel ne fait pas à lui seul le plan de sauvegarde. Il en apporte environ un tiers dans le cas central, et presque 100 k€ même dans le cas prudent, pour 31 k€ par an. »

## 2. Notre offre et notre P&L sur Brévane

| Ligne (année 1, central) | Calcul | € |
|---|---|---:|
| Mise en place | sous le seuil de 10 k€ de l'administratrice | 4 900 |
| Abonnement | 19 € × 62 techniciens × 12 | 14 136 |
| Part au succès | 10 % × argent nouveau (68 669 + 5 821 + 50 533) | 12 502 |
| **Total facturé à Brévane** | | **31 538** |
| Coût IA par bon | Sonnet 5.5 : 6 000 tokens en entrée × 2 $/M + 1 500 en sortie × 10 $/M ([tarifs Anthropic](https://platform.claude.com/docs/en/about-claude/pricing)), 1 $ compté 1 € | 0,027 |
| Coût IA par relance | 2 000 × 2 $/M + 900 × 10 $/M | 0,013 |
| Coût IA annuel | 26 292 × 0,027 + 13 860 × 0,013 | 890 |
| Hébergement | Supabase Pro 25 $/mois ([prix](https://supabase.com/pricing)) + 1 siège Vercel Pro 20 $/mois ([prix](https://vercel.com/pricing)) + 5 $ de marge, × 12 | 600 |
| **Coût technique total** | | **1 490** |
| **Marge brute sur le récurrent** | 1 − 1 490 / 26 638 | **94,4 %** |
| Délai de retour pour Brévane | 31 538 / (325 734 / 12) | **1,2 mois** (3,2 mois en prudent) |

Les tokens par appel sont des hypothèses majorantes : `max_tokens` vaut 1 500 et 900 dans `web/lib/agents/llm.ts`. Même avec un coût IA multiplié par trois, le coût technique reste sous 4 200 €/an.

**Temps de déploiement (hypothèse) :** un ingénieur déployé pendant 3 semaines. Il branche Sellsy, Sage et EBP en lecture, forme 62 techniciens par groupes, puis assure 1 jour de suivi par mois. C'est ce temps que paie la mise en place, ce n'est pas un coût de serveur.

**Prix des concurrents vus au hackathon** ([`concurrents-2.md`](concurrents-2.md)) : de 390 à 900 €/mois, avec une mise en place de 1 500 à 4 900 € et une part au succès de 4 à 15 %. Notre abonnement (1 178 €/mois) est le plus cher. Il reste à 0,8 % du non facturé récupérable sur 12 mois.

## 3. Marché

| Niveau | Calcul | Valeur | Source |
|---|---|---:|---|
| Secteur France (froid, cuisines pro, clim) | chiffre publié | **6,87 Md€ (2025)**, −1,5 % depuis 2023 | [Refindustry, enquête SNEFCCA/Xerfi 2026](https://refindustry.com/fr/news/le-chiffre-daffaires-du-froid-et-du-cvc-recule-de-15-en-france-en-2025/) |
| Entreprises / salariés | chiffre publié | **2 600 entreprises, 33 900 salariés** | idem |
| Cible (entreprises de 20 salariés ou plus) | 2 600 × 8,5 % (91,5 % en ont moins de 20) | **≈ 221 entreprises**, 51,5 % du CA du secteur | idem (8,5 % est déduit par nous) |
| Techniciens dans le secteur | 33 900 × 41 % (part de techniciens chez Brévane : 62 / 150) | ≈ 13 900 | hypothèse : le ratio de Brévane s'applique au secteur |
| Marché adressable en France (SAM) | 6,87 Md€ × 51,5 % × (26 638 / 14,15 M€), c'est-à-dire notre récurrent rapporté au CA du client | **≈ 6,7 M€ d'ARR** | calcul |
| Europe | aucune source officielle vérifiée pendant le hackathon | non chiffré | à faire |

Lecture honnête : le marché français est une niche de quelques millions d'euros d'ARR. Une levée série A demandera l'Europe et les métiers voisins (CVC, plomberie, ascenseurs). Aux États-Unis, ce mouvement a été financé : Avoca, Netic, Probook (voir [`benchmark-hackathons.md`](benchmark-hackathons.md)).

## 4. Plan sur 3 ans (hypothèses `H_PLAN`)

Hypothèses :
- Brévane est signé au départ. Le nombre de clients passe à 4, puis 12, puis 28 en fin d'année, soit 13 % de la cible de 221 entreprises en 3 ans. Le cycle de vente est long dans une entreprise de terrain, et le canal Kaoly apporte des audits déjà faits.
- 25 techniciens par client en moyenne, d'où un ARR de 10 741 € par client (abonnement 5 700 € + part au succès au prorata de Brévane).
- Les autres frais représentent 20 % de la masse salariale.

| | 2027 | 2028 | 2029 |
|---|---:|---:|---:|
| Clients en fin d'année | 4 | 12 | 28 |
| ARR en fin d'année | 42 965 | 128 895 | 300 755 |
| Revenus (mises en place + récurrent) | 46 453 | 125 130 | 293 225 |
| Équipe (ETP hors fondateurs) | 1 ingénieur déployé | 2 ingénieurs déployés + 1 commercial + 0,5 support | 4 + 2 + 1 |
| Masse salariale (fondateurs payés 45 k€ chargés à deux) | 165 000 | 332 500 | 575 000 |
| Coûts totaux | 199 502 | 403 807 | 702 017 |
| **Perte (burn)** | **153 049** | **278 677** | **408 792** |

Le modèle n'est pas rentable à 3 ans avec 25 techniciens par client et ces prix. C'est voulu : on ne gonfle rien. Pour atteindre l'équilibre, il faut des clients plus gros (Brévane en a 62) ou une part au succès plus élevée par client.

## 5. La levée

- **Montant : 400 k€.** Le burn sur 18 mois vaut 153 049 + 278 677 / 2 = 292 387 €. Avec 25 % de marge, on obtient 365 484 €, arrondis à 400 k€.
- **Usage des fonds :** environ 80 % pour l'équipe (ingénieurs déployés, commercial), environ 20 % pour les frais, la conformité (RGPD, consultation du CSE chez les clients) et les intégrations Sage, EBP et Sellsy.
- **Jalons à 18 mois :** 8 clients payants, environ 85 k€ d'ARR, et un cas Brévane chiffré dans le plan de sauvegarde validé par le tribunal.
- **Valorisation pre-money : 2,4 M€** (dilution de 400 / 2 800 = 14,3 %). Comparables vérifiés :
  - médiane européenne pre-seed/seed de 6 M€ de pre-money au T1 2026 selon PitchBook ([article](https://finance.yahoo.com/markets/stocks/articles/europes-vc-market-splitting-two-101351838.html)) ;
  - Tellia, IA vocale pour équipes terrain : 5 M$ en pre-seed, en septembre 2026 ([Vestbee](https://vestbee.com/insights/articles/tellia-lands-5-m)) ;
  - Fleuret AI : 4 M€ en pré-amorçage, en octobre 2026 ([Le Monde Informatique](https://www.lemondeinformatique.fr/it-direction/2026-10-06-fleuret-ai-leve-4-meteuro-pour-automatiser-le-pentest)) ;
  - Mura, de l'intervention à l'encaissement : 6 M$ en pre-seed + seed ([BusinessWire](https://www.businesswire.com/news/home/20250520307500/en/Mura-Emerges-From-Stealth-with-%246-Million-in-Seed-Funding-to-Automate-Commercial-Field-Service-Operations-with-AI)).

  On se place sous la médiane parce qu'on n'a ni revenu ni équipe à temps plein. Les multiples d'ARR ne s'appliquent pas avant du revenu récurrent.

## 6. SWOT chiffré

| Forces | Faiblesses |
|---|---|
| Valeur mesurée sur de vraies données : 137 338 € non facturés en 12 mois, 158 garanties ratées. | ARR de 10,7 k€ par client moyen : petit ticket. |
| Marge brute de 94,4 % (coût technique de 1 490 €/an pour 26 638 € de récurrent). | Pas rentable à 3 ans dans notre plan (burn de 409 k€ en 2029). |
| Retour en 1,2 mois pour le client (3,2 en prudent). | Le levier devis (162 k€) repose sur une corrélation. |
| **Opportunités** | **Menaces** |
| Obligation F-gas : 3 553 machines en retard chez un seul client. | Les relances ne créent pas de cash (95,9 % contre 98,0 %) : le « recouvrement IA » est un argument creux. |
| 2 600 entreprises, 6,87 Md€ de CA dans le secteur ; aucune offre chiffrée concurrente au hackathon. | Secteur en recul (−1,5 %, maintenance sous contrat −4 %). |
| Mouvement financé aux États-Unis (Mura 6 M$, Avoca valorisée 1 Md$). | Les éditeurs de CRM installés et les concurrents moins chers (390 €/mois). |

## 7. Chiffres du pitch

| Chiffre | Valeur | Calcul | Source |
|---|---:|---|---|
| Non facturé sur 12 mois | 137 338 € HT (659 visites) | grille 2026 appliquée aux visites sans facture | base, `unbilled12` |
| Résultat apporté en année 1 (central) | 325 734 € | tableau 1.3 | script |
| Fourchette | 97 571 € à 541 985 € | prudent / haut | script |
| Part de l'objectif de +1 M€ | 33 % (de 10 à 54 %) | résultat / 1 M€ | procédure de sauvegarde |
| Trésorerie libérée une seule fois | 45 026 € | 1 094 656 € × 15,0 j / 365 | base, `bill_delay` |
| Les relances ne paient pas | 95,9 % contre 98,0 % | payées sous 6 mois, relancées ou non | base, `reminder_effect` |
| Devis rapides | 42 % acceptés contre 32 % | en 2 jours ou moins, ou au-delà | base, `quotes_speed` |
| Prix pour Brévane | 4 900 € + 1 178 €/mois + 10 % | 19 € × 62 | `web/lib/config/business.ts` |
| Coût annuel pour Brévane | 31 538 € | section 2 | script |
| Retour sur investissement | 10 fois, payé en 1,2 mois | 325 734 / 31 538 | script |
| Notre coût technique | 1 490 €/an | IA 890 € + hébergement 600 € | tarifs Anthropic, Supabase, Vercel |
| Marge brute | 94 % | 1 − 1 490 / 26 638 | script |
| Marché France | 2 600 entreprises, 6,87 Md€ | publié | SNEFCCA/Xerfi via Refindustry |
| Levée | 400 k€ à 2,4 M€ pre-money | burn 18 mois × 1,25 | script, PitchBook |
