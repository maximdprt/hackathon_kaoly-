# Business plan Sentinel

> Tous les chiffres sortent de [`business-plan.py`](business-plan.py) (requêtes sur la base Brévane au 01/12/2026, mêmes fenêtres que l'app), des documents officiels du hackathon (`kaoly-hackathon-2026/data/documents/`) ou d'une source web citée. Les hypothèses sont nommées `H_…` dans le script, et on peut les changer puis relancer `python docs/business-plan.py`.

## Summary in English (for the pitch)

- **Value for Brévane, year 1 (central case): ≈ €326k of extra operating profit**, which is about one third of the €1M/year target in the safeguard plan. The prudent case gives €98k and the high case €542k. Revenue, profit and cash are kept separate. The breakdown is €69k of work done but never invoiced, €6k of manufacturer warranty credits, €76k of margin on F-gas leak checks sold and €14k on renewed contracts. The remaining €162k depends on quotes being sent within 2 days, and that part is a correlation, discounted by 75%.
- **Cash: about €45k, once**, because Lyon would invoice as fast as Paris (17.0 days → 2.0 days). Payment reminders do **not** create cash: 95.9% of reminded invoices are paid within 6 months of the due date, compared with 98.0% of the others. So our success fee applies only to **new money** (invoices that were never issued, warranty credits, contracts signed).
- **Price: 3 monthly plans, priced from our full real cost (section 8).** Terrain €1,400/month (field app + voice/photo job report), Pilotage €2,900/month (+ cash agents, ready-to-send quotes, warranties, admin, arrival SMS), Croissance €3,600/month + 10% of new money only (+ F-gas, renewals, conversion). One-time setup €2,600 / €5,200 / €7,700, all under the €10k court-administrator threshold. Our full cost for a 62-technician client (hosting, Claude Sonnet 5.5, server speech-to-text, SMS, email, monitoring, support hours, +20% safety) is €418 / €857 / €1,061 per month, so the gross margin is 70% / 70% / 77%. Value for Brévane, central case: €69k / €236k / €326k per year, so 3.5× / 5.9× / 5.1× the year-1 fee.
- **Market (France):** 2,600 refrigeration, commercial kitchen and air-conditioning contractors, 33,900 employees and €6.87bn of revenue in 2025 (SNEFCCA/Xerfi survey 2026). Firms with 20 or more employees make 51.5% of that revenue.
- **Ask: €250k pre-seed at €1.42M pre-money (15% dilution) + a distribution partnership with Kaoly** (15% of the first-year recurring revenue of each client Kaoly brings). €250k = 18 months of burn (€165k) × 1.25, rounded up. The plan reaches 28 clients, €995k of ARR and a positive operating result (+€83k) in 2029. Section 8 replaces the earlier per-technician price and the €400k ask.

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

> **Remplacé par la section 8** (coûts complets et abonnement en 3 paliers). Conservé pour l'historique du raisonnement.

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

> **Remplacé par la section 8** (coûts complets et abonnement en 3 paliers). Conservé pour l'historique du raisonnement.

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

> **Remplacé par la section 8** (coûts complets et abonnement en 3 paliers). Conservé pour l'historique du raisonnement.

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

> Les lignes prix, coût, marge et levée ci-dessous sont remplacées par la section 8 et par [`pitch-numbers.json`](pitch-numbers.json).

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

## 8. Coûts complets et abonnement en 3 paliers

> Calcul : fonctions `tiers()`, `plan2()` et `pitch_json()` de [`business-plan.py`](business-plan.py). La sortie pour les slides est [`pitch-numbers.json`](pitch-numbers.json), relue par la page `/pitch`. Les prix publics ont été vérifiés le 19/12/2026. Le dollar est compté 1 € : c'est une majoration.

### 8.1 Volumes d'un client type Brévane (base, 12 mois au 01/12/2026)

| Volume | Valeur | Requête |
|---|---:|---|
| Techniciens au planning | 62 | `team` |
| Bons d'intervention (interventions terminées) | 26 292 | `visits` |
| Interventions planifiées, soit le nombre de SMS d'arrivée possibles | 27 533 | `all_visits_planned` |
| Factures / relances | 21 602 / 13 860 | `invoices` |
| Devis demandés | 2 455 | `quotes12` |
| Garanties à préparer par an | 131 | (84 réclamées + 158 ratées) × 365 / 676 j |
| Propositions F-gas, renouvellement, conversion | 3 553 + 218 + 1 955 | 218 = 111 perdus / (1 − 49 %) |
| Appels reçus (dont « où est le technicien ? ») | 47 363 (8 951) | `calls12` |
| Taille de la base Brévane (2 ans) | 210 Mo | `db_mb`, bien sous les 8 Go de Supabase Pro |

### 8.2 Prix unitaires (sources officielles)

| Poste | Prix public | Source |
|---|---|---|
| Vercel Pro | 20 $/siège/mois | [vercel.com/pricing](https://vercel.com/pricing) |
| Supabase Pro + compute Small | 25 $ + 15 $/mois (8 Go de base, 100 Go de fichiers inclus) | [supabase.com/pricing](https://supabase.com/pricing) |
| Sentry Team (monitoring) | 26 $/mois en annuel | [sentry.io/pricing](https://sentry.io/pricing/) |
| Claude Sonnet 5.5 | 2 $/M tokens en entrée, 10 $/M en sortie | [tarifs Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) |
| Transcription serveur (option) | 0,003 $/min (gpt-4o-mini-transcribe) ; Web Speech dans le navigateur : 0 € | [tarifs OpenAI](https://developers.openai.com/api/docs/pricing) |
| SMS France | 0,0798 $/SMS (Twilio, borne haute : aucun tarif français vérifiable en ligne pendant le hackathon) | [twilio.com/…/fr](https://www.twilio.com/en-us/sms/pricing/fr) |
| E-mails transactionnels | 20 $/mois pour 50 000, puis 0,90 $/1 000 (Resend Pro) | [resend.com/pricing](https://resend.com/pricing) |
| Téléphonie | non utilisée par Sentinel : 0 €. Si besoin, Twilio Voice France à 0,0187 $/min vers un fixe | [twilio.com/…/voice/fr](https://www.twilio.com/en-us/voice/pricing/fr) |
| Ingénieur (mise en place, support) | 55 k€ brut (hyp. `H_ENG_GROSS` : moyenne IDF de 63 k€, moins l'écart régional de 5 à 20 %) × 1,428 de charges = **78 540 €/an**, soit **48,87 €/h** (1 607 h) et **342 €/jour** | [Michael Page 2027](https://www.michaelpage.fr/grilles-de-salaires/technology/data-ia-ing%C3%A9nieur-ia-d%C3%A9veloppeur-ia), [CCI Paris IDF 2026](https://www.entreprises.cci-paris-idf.fr/fiches-pratiques/les-charges-sociales-au-1er-janvier-2026) (somme des taux patronaux cadre : 42,8 %) |

Hypothèses de tokens (`H_TOK`), toutes majorantes : un bon fait 6 000 tokens en entrée, plus 1 600 pour une photo (1092 × 1092 px / 750), et 1 500 en sortie, soit 0,030 €. Une relance fait 2 000 / 900 tokens (0,013 €), un devis 5 000 / 1 500 (0,025 €), une garantie 4 000 / 1 000 (0,018 €) et une proposition commerciale 3 000 / 800 (0,014 €). La transcription serveur compte 2 minutes de dictée par bon (`H_AUDIO_MIN`) : on la compte même si Web Speech est gratuit aujourd'hui, par prudence.

### 8.3 Coût annuel par palier pour Brévane (62 techniciens)

| € par an | Terrain | Pilotage | Croissance |
|---|---:|---:|---:|
| Hébergement + monitoring (Vercel, Supabase Pro + Small, Sentry), × 12 | 1 032 | 1 032 | 1 032 |
| IA des bons (26 292 × 0,030 €) | 794 | 794 | 794 |
| Transcription serveur (26 292 × 2 min × 0,003 $) | 158 | 158 | 158 |
| E-mails (Resend Pro) | 240 | 240 | 240 |
| IA relances / devis / garanties | — | 180 + 61 + 2 | 180 + 61 + 2 |
| SMS d'arrivée (27 533 × 0,0798 $) | — | 2 197 | 2 197 |
| IA propositions F-gas, renouvellement, conversion (5 726 × 0,014 €) | — | — | 80 |
| **Coûts variables** | 2 224 | 4 665 | 4 745 |
| Marge de sécurité de 20 % (`H_SAFETY`) | 445 | 933 | 949 |
| Support et maintenance (4, 8 ou 12 h/mois × 48,87 €, `H_SUPPORT_H`) | 2 346 | 4 692 | 7 038 |
| **Coût complet annuel** | **5 014** | **10 290** | **12 732** |
| **Coût complet mensuel** | **418** | **857** | **1 061** |
| Mise en place (5, 10 ou 15 jours × 342 €, `H_SETUP_DAYS`) | 1 711 | 3 421 | 5 132 |

Le premier poste de coût est le temps humain (support), puis les SMS. L'IA coûte moins de 1 100 € par an, même dans le palier Croissance.

### 8.4 Prix proposé par palier

Règle : prix mensuel = coût complet / 12 / (1 − 70 %), arrondi à la centaine supérieure (`H_TARGET_GM` = 70 %, une marge brute visée de type logiciel). Mise en place = coût des jours × 1,5, arrondi à la centaine supérieure (`H_SETUP_MARKUP`, pour couvrir le temps commercial et les déplacements).

| | **Terrain** | **Pilotage** | **Croissance** |
|---|---|---|---|
| Contenu | app technicien, bon vocal/photo, rapport envoyé au client | + agents cash, devis prêts à envoyer, garanties, admin, SMS d'arrivée | + F-gas, renouvellements, conversion, part au succès |
| **Abonnement** | **1 400 €/mois** | **2 900 €/mois** | **3 600 €/mois + 10 % de l'argent nouveau** |
| **Mise en place** | **2 600 €** | **5 200 €** | **7 700 €** |
| Part au succès, année 1 centrale | — | — | 12 502 € (10 % × (non facturé récupéré + avoirs + contrats renouvelés)) |
| Revenu récurrent annuel | 16 800 € | 34 800 € | 55 702 € |
| Marge brute | 70,2 % | 70,4 % | 77,1 % (70,5 % hors part au succès) |
| Payé par Brévane en année 1 | 19 400 € | 40 000 € | 63 402 € |
| Valeur pour Brévane, centrale (prudente) | 68 669 € (41 202 €) | 236 059 € (44 694 €) | 325 734 € (97 571 €) |
| Leviers couverts | non facturé récupéré | + garanties, + devis envoyés en 2 jours | + F-gas, + contrats sauvés |
| Valeur / prix année 1, centrale (prudente) | 3,5× (2,1×) | 5,9× (1,1×) | 5,1× (1,5×) |
| Délai de retour (central) | 3,4 mois | 2,0 mois | 2,3 mois |

Comparaison avec les exemples des organisateurs (paliers de 600 à 1 500 €/mois + part au succès) :
- Le palier Terrain (1 400 €) est dans leur fourchette.
- Pilotage et Croissance sont au-dessus. C'est le prix de nos coûts réels : 8 à 12 heures de support par mois et 27 533 SMS pour 62 techniciens.
- On ne baisse pas le prix sans retirer quelque chose. Les leviers possibles :
  - refacturer les SMS au coût, soit −2 197 €/an pour nous et environ −700 €/mois sur le prix ;
  - réduire les heures de support après les 6 premiers mois.
- Tous les paliers restent sous 15 % de la valeur centrale apportée.
- Les mises en place restent toutes sous le seuil de 10 k€ de l'administratrice judiciaire.

Recommandation pour Brévane : **Pilotage**. C'est le meilleur rapport valeur/prix en central (5,9×). Le cas prudent y est faible (1,1×), parce que le levier devis repose sur une corrélation. On passe en Croissance quand le levier F-gas est prouvé.

### 8.5 Plan sur 3 ans recalculé (`plan2()`)

Hypothèses :
- **Clients de la taille de Brévane.** Le CA moyen d'une entreprise cible (20 salariés ou plus) vaut 6,87 Md€ × 51,5 % / 221 = 16,0 M€, à comparer aux 14,15 M€ de Brévane.
- **Mix des paliers** (`H_MIX`) : 25 % Terrain, 50 % Pilotage, 25 % Croissance. Cela donne un ARR moyen de **35 526 € par client**, une mise en place moyenne de 5 175 € et une marge brute de 73,0 %.
- **Clients** : 4, puis 12, puis 28 en fin d'année. Brévane est signé au départ.
- **Équipe** : fondateurs payés 90 k€ chargés à deux ; ingénieurs déployés à 78 540 € (1, 2, puis 3) ; commerciaux (0, 1, puis 2) ; support (0, 0,5, puis 1).
- **Autres frais** : 20 % de la masse salariale.

| | 2027 | 2028 | 2029 |
|---|---:|---:|---:|
| Clients en fin d'année | 4 | 12 | 28 |
| ARR en fin d'année | 142 102 | 426 307 | 994 716 |
| Revenus (mises en place + récurrent) | 109 514 | 325 605 | 793 311 |
| Masse salariale | 168 540 | 339 580 | 510 620 |
| Coûts totaux (masse × 1,2 + coûts variables clients) | 214 472 | 446 612 | 710 534 |
| **Résultat d'exploitation** | **−104 958** | **−121 008** | **+82 777** |

Marché adressable en France : 221 entreprises × 35 526 € = **7,85 M€ d'ARR**. Cela reste une niche. La suite passe par l'Europe et les métiers voisins (CVC, plomberie, ascenseurs).

### 8.6 La levée recalculée

- **Montant : 250 k€.** Le burn sur 18 mois vaut 104 958 + 121 008 / 2 = 165 462 €. Avec 25 % de marge, on obtient 206 827 €, arrondis à la tranche de 50 k€ supérieure.
- **Valorisation pre-money : 1,42 M€**, pour une dilution de 15 % (`H_DILUTION`, hypothèse : la plage usuelle en pre-seed va de 10 à 20 %). Les comparables sourcés (section 5) donnent le plafond :
  - médiane européenne pre-seed/seed : 6 M€ (PitchBook T1 2026) ;
  - Tellia : 5 M$ levés en pre-seed ;
  - Fleuret AI : 4 M€ levés ;
  - Mura : 6 M$ levés.

  Ces sociétés avaient une équipe à temps plein ou du revenu. Nous n'avons aucun des deux, d'où un écart de 4× avec la médiane. Après la signature de Brévane, la même méthode avec un multiple d'ARR deviendra possible.
- **Demande double :**
  1. **250 k€** d'argent.
  2. Un **partenariat de distribution avec Kaoly** : Kaoly apporte ses audits de 48 h comme porte d'entrée, et reçoit **15 % du récurrent de la première année** de chaque client apporté (`H_KAOLY_SHARE`), soit environ 5 300 € par client au mix moyen.

  Le partenariat raccourcit le cycle de vente, qui est l'hypothèse la plus fragile du plan (4, 12, puis 28 clients).
- **Usage des fonds :** l'équipe (ingénieurs déployés, commercial) jusqu'au point mort de 2029, la conformité (RGPD, consultation du CSE) et les connecteurs Sage, EBP et Sellsy.
