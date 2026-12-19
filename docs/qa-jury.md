# Questions du jury : 30 réponses prêtes à dire

Finale : 3 min de pitch + 2 min de questions. Jury : Yanis Grigy (Fleuret AI), Ludovic Granger (Leadbay, YC), Amaury de Thibault (Stakha), Julien Chiboune (JAB), Tom Voire et Abhinav Singh (Kaoly).
Règle éliminatoire : **les deux équipiers** savent expliquer l'architecture et les choix. « Si vous sous-vendez ou sur-vendez, on vous demandera pourquoi. »

Méthode à l'oral : un chiffre, sa source, sa limite, **et sa nature** : chiffre d'affaires (F-gas, contrats, conversion), résultat (non facturé, garanties, retours évités) ou trésorerie (impayés). On ne les additionne jamais, et l'objectif de +1 M€/an est du **résultat**. Si on ne sait pas : « on ne l'a pas mesuré, voilà comment on le mesurerait ». Ne jamais arrondir vers le haut.

## Les chiffres à avoir en tête

Source unique : les requêtes de `docs/spec/02-data-contract.md` § 12 (au 01/12/2026), revérifiées en direct le 19/12 ; ce sont les chiffres de l'app. Les chiffres de l'analyse du matin (`data-findings.md`) sont une première estimation, remplacée.

| Chiffre | Ce que c'est exactement | Source |
|---|---|---|
| **1 859 interventions · 398 378 € HT** | Stock non facturé sur ≈ 23 mois (Paris 948 · 204 767 € ; Lyon 911 · 193 611 €). **Pas annuel.** | vue `v_unbilled_priced` |
| **≈ 137 k€ HT** | Non facturé sur les 12 derniers mois seulement (137 338 € HT) — **résultat** | `/offre` (850 198 − 568 480 − 144 380) |
| **10,5 %** | Interventions facturables oubliées à Lyon (Paris 0,7 % depuis l'appli) | data-findings |
| **2 339 factures · 1 935 922 € TTC** (« 1,94 M€ ») | Impayés échus au 01/12/2026 (1 613 268 € HT ; dont 458 686 € TTC à plus d'un an) | `v_receivables` |
| **59,6 %** | Renouvellement des contrats exprès sur 12 mois (164 renouvelés, 111 échus) ; 111 contrats = **144 380 €/an** de **chiffre d'affaires** perdu | contrat de données § 2.4 |
| **3 553 machines · 2 267 clients · 568 480 €/an** | Contrôles F-gas hors contrat en retard (règle 12 mois, 6 mois si ≥ 50 t). **Chiffre d'affaires** à vendre, pas du résultat. Borne basse. | § 7.2 et 8.1 |
| **247 · 72 (29 %) · 158 · 17** | Garanties : 247 pièces éligibles, 72 réclamées (29 %), 158 ratées car délai de 60 jours dépassé (36 128 €), 17 encore réclamables. **Résultat**, borne basse. Ne plus dire « 71 % ratées » (non réclamées, dont 17 encore ouvertes). | § 5.4 |
| **1 955 clients** | Hors contrat avec ≥ 3 pannes en 12 mois : potentiel de **chiffre d'affaires** (1 731 180 €/an), pas du résultat | § 8 |
| **69 %** (68,7 %) | Réparé au premier passage (ils disent 9 sur 10) | § 12 |
| **≈ 67 jours** | DSO réel (ils croient 50) | data-findings |
| **32,1 %** | Appels manqués le lundi 8 h-10 h (14,0 % le reste du temps) ; « où est le technicien ? » = 18,8 % des appels | § 12 |
| **321 786 lignes · 18 tables** | Base unifiée Paris + Lyon | `db/README.md` |
| **62 techniciens** au planning (44 Paris, 18 Lyon) | Base de l'abonnement | `/offre` |
| **4 900 € + 1 178 €/mois + 10 %** | L'offre (1 178 € = 62 × 19 €, arrondi « 1 200 € ») | `business.ts` |
| **1 790 €/an** | Notre coût technique estimé (hébergement 600 € + 26 292 bons × 0,04 € + 13 860 relances × 0,01 €) | `/offre` |
| **231,42 € HT + 183,70 € HT** | Démo Celtic Nord : facture (69 € déplacement + 1,5 h × 86 € + joint 33,42 €) et réclamation Kalda (prix d'achat du ventilateur + forfait de 65 €), à déposer avant le 01/02/2027 | `/demo` |

Écrans en ligne : `/` cockpit · `/demo` · `/technicien` · `/cash` · `/clients` · `/agents` · `/offre` · `/source/<table>/<id>`. Vérifier avant la finale si `/machines`, `/commercial`, `/pitch` et `/contrat` sont déployés (404 à la dernière vérification).

---

## A. Business et prix

**1. Pourquoi 4 900 € de mise en place ?**
C'est le travail réel de branchement : rapprocher Sellsy, Sage et EBP, régler les pièges des fichiers de Lyon, charger la grille 2026 et les garanties, former les équipes. Le montant est volontairement sous le seuil de 10 k€ fixé par la sauvegarde : Marion n'a pas besoin de l'accord de l'administratrice pour démarrer. Et c'est 81 fois moins que les 398 378 € HT d'interventions faites et jamais facturées.
*Écran :* `/offre`.

**2. Pourquoi 1 200 € par mois ?**
C'est 19 € par technicien et par mois × 62 techniciens au planning, soit 1 178 € exactement. On facture au technicien parce que la valeur naît dans le camion : chaque bon dicté devient une facture le jour même. Pour le pilote de Lyon, c'est 18 techniciens, donc 342 € par mois.
*Écran :* `/offre` avec le filtre Lyon.

**3. Pourquoi 10 % au succès, et comment vous le mesurez si vous n'avez pas de colonne « Encaissé » ?**
Les 10 % alignent nos intérêts sur ceux de Marion : on gagne quand Brévane encaisse, pas quand on affiche un chiffre. Dans la démo, on s'arrête volontairement à « Validé » parce qu'on ne peut pas prouver qu'un paiement historique vient de nous. Dans le contrat, la part au succès ne porte que sur ce qui est attribuable sans débat : factures créées par l'outil, avoirs de garantie obtenus, contrats signés depuis une proposition de l'outil, chacun relié à son action validée.
*À dire honnêtement :* cette liste précise est notre proposition de contrat, elle n'est pas encore écrite sur `/offre`.

**4. Les organisateurs donnaient 1 000 €/mois ou 4 500 € + 300 €/mois. Vous êtes plus chers : vous survendez ?**
Sur le groupe, la partie fixe fait 19 036 € la première année (4 900 € + 12 × 1 178 €), contre 12 000 € et 8 100 € dans les exemples. Mais on démarre par le pilote de Lyon : 4 900 € + 342 €/mois, soit 9 004 € la première année, au niveau de l'exemple à 4 500 € + 300 €. On n'étend à Paris que si le pilote a prouvé des euros validés, et le reste de notre rémunération est conditionné à l'argent récupéré.

**5. Quel est votre vrai coût ? Quelle marge ?**
Coût technique estimé : 1 790 € par an pour tout le groupe. 600 € d'hébergement Vercel et Supabase, 26 292 bons à 4 centimes d'appel au modèle, 13 860 relances à 1 centime. La marge technique hors succès est donc d'environ 12 300 € par an. Ce qui coûte vraiment, c'est notre temps (branchement, formation, suivi) : il est payé par la mise en place et la part au succès. Même si notre coût IA est trois fois plus élevé que prévu, il reste sous 4 000 € par an.
*Écran :* `/offre`, bloc « Nos coûts techniques estimés ».

**6. « 5,73 € encaissés par euro payé », ce n'est pas trop beau ?**
C'est une simulation, affichée comme telle : 30 % de 850 198 € de potentiel annuel encaissés, soit 255 060 €, pour un prix total de 44 542 € (fixe + 10 %). Ces 850 198 € mélangent deux natures, et on le dit : 712 860 € de **chiffre d'affaires** à vendre (F-gas 568 480 € + contrats exprès 144 380 €), qui demandent des heures de technicien et ne sont pas du résultat, et 137 338 € de **résultat** (non facturé des 12 derniers mois, le travail est déjà fait). Ce total ne se compare donc pas à l'objectif de +1 M€/an de résultat. Les garanties (158 ratées, ≈ 36 k€) n'y sont pas comptées. Sur Lyon seul, le ratio tombe à 4,2.

**7. Sous sauvegarde, Marion peut-elle seulement signer ?**
Oui pour le pilote : la mise en place (4 900 €) et le pilote de Lyon restent sous le seuil de 10 k€, et c'est de la gestion courante qui rend de l'argent. On propose un abonnement résiliable au mois, pour que l'engagement ne dépasse jamais le seuil. Pour l'extension à Paris, Marion va voir Maître Dorval avec les chiffres validés du pilote, chacun relié à sa ligne source : c'est exactement ce que l'administratrice veut voir avant le plan du 30/06/2027.
*À dire honnêtement :* « résiliable au mois » est notre proposition ; à écrire dans le projet de contrat.

---

## B. Données et preuves

**8. « 398 k€ non facturés », c'est par an ?**
Non, et on l'écrit partout : c'est un stock sur environ 23 mois, 1 859 interventions terminées sans facture 42 jours après la visite. Sur les 12 derniers mois seulement, c'est environ 137 k€ HT. Le montant est estimé sur la grille 2026 ; la formule colle aux vraies factures à Paris (ratio 1,00) et un peu moins à Lyon (0,93), donc Lyon est légèrement surestimé.
*Écran :* `/cash`, puis lien source d'une facture oubliée.

**9. Vous dites 1,94 M€ d'impayés, le dossier dit 1,95 M€.**
Les deux sont honnêtes, mais on n'affiche qu'un chiffre calculé en direct : 1 935 922 € TTC, 2 339 factures échues au 01/12/2026, lu dans la vue `v_receivables`. Le 1,95 M€ vient de notre analyse du matin au 30/11, avec une règle différente (date de référence décalée d'un jour, factures postérieures à l'export exclues ensuite). On a interdit tout chiffre écrit à la main dans l'app : on arrondit ce que la base renvoie, donc 1,94.
*Écran :* `/cash` ou cockpit, puis « Source ».

**10. Votre analyse disait 49 % de renouvellement, l'app dit 59,6 %. Lequel est vrai ?**
On a corrigé notre propre chiffre. Les 49 % ne se reproduisaient pas avec une définition propre une fois les données chargées. Il reste deux taux fiables : 59,6 % sur les 12 derniers mois (164 renouvelés, 111 échus) et 42,4 % sur tout l'historique. On affiche 59,6 %, le moins alarmant, avec sa définition en infobulle ; la perte, elle, ne change pas : 111 contrats et 144 380 € par an.

**11. 3 481 ou 3 553 machines F-gas ?**
3 481 était notre première règle : 12 mois sans contrôle pour toutes les machines. 3 553 applique la règle réglementaire, 6 mois pour les machines de 50 t équivalent CO2 ou plus. Les 72 d'écart sont 58 grosses machines contrôlées il y a 6 à 12 mois, donc en retard avec la vraie règle, et 14 machines dont seule une visite récente prouve le contrôle. Les deux chiffres sont des bornes basses : environ 27 % des charges de fluide manquent à Lyon.

**12. Les données sont synthétiques : comment savez-vous que vos montants sont justes ?**
Chaque chiffre de l'app a été recalculé par une requête exécutée sur la base avant d'entrer dans la spec : 47 requêtes documentées, avec le nombre de lignes et le temps mesuré. On a confronté notre formule de facturation aux vraies factures du jeu de données (1,00 à Paris, 0,93 à Lyon). Et chaque chiffre important a un lien « Source » qui ouvre la ligne d'origine : vous pouvez vérifier en direct.
*Écran :* n'importe quel lien `/source/...`.

**13. Qu'est-ce qui est réel, qu'est-ce qui est une hypothèse ?**
Réel : tout ce qui sort de la base (montants non facturés, impayés, contrats, F-gas, garanties, la facture de la démo recalculée par le serveur). Hypothèses, toutes regroupées dans un seul fichier et affichées comme telles sur `/offre` : nos prix, nos coûts unitaires (4 centimes par bon, 1 centime par relance, 50 €/mois d'hébergement), les minutes économisées (facture 4 min, réclamation 20 min, relance 3 min) et les taux de captation de 30, 50 et 70 %. Bornes basses : garanties (46 % des bons de Lyon sans identifiant machine) et F-gas (charges manquantes).

---

## C. Technique et architecture (les deux doivent savoir répondre)

**14. Expliquez votre architecture en 30 secondes.**
Les 20 fichiers bruts de Paris et Lyon passent dans un nettoyage Python qui unifie les identifiants, les dates et les décimales, puis sont chargés dans Supabase Postgres : 18 tables, 321 786 lignes, région Paris. Six agents d'analyse lisent des vues SQL vérifiées et écrivent des actions « en attente » dans une seule table, `agent_actions`. L'agent bon vocal transforme la dictée du technicien en bon structuré avec Claude Sonnet 5.5, et le serveur calcule garantie et facture à partir de la base. Un humain valide, modifie ou ignore ; l'app Next.js sur Vercel affiche le tout.
*Écran :* schéma `docs/orchestration.svg` ou `/agents`.

**15. Vos six « agents » sont des requêtes SQL. Ce sont vraiment des agents ?**
Oui au sens métier : chacun surveille un type de fuite, prépare une action chiffrée et prête à valider, sans qu'on le lui demande. On a choisi exprès de ne pas mettre de modèle de langage dans la détection et le chiffrage : un montant doit être reproductible et vérifiable, pas probabiliste. Le modèle intervient là où il est meilleur que des règles : comprendre le français parlé du technicien et rédiger un brouillon de relance ou de réclamation.

**16. En production, comment les données arrivent-elles ?**
Aujourd'hui, la base est chargée une fois depuis les exports fournis, arrêtés au 01/12/2026. En production, la même chaîne de nettoyage tourne chaque nuit sur les exports ou les API (Sellsy a une API, Sage et EBP s'exportent), puis les agents se relancent automatiquement. Limite à dire : les agents se lancent à la demande dans la démo, pas encore sur un planning.

**17. Et si l'API d'Anthropic tombe ?**
La démo ne dépend jamais d'un seul service. Si le modèle ne répond pas en 20 secondes ou renvoie une réponse sans résultat structuré, un extracteur à règles (catalogue de pièces, durées comme « une heure vingt », mots clés) produit le bon. La réponse indique `mode: llm` ou `mode: regles`, et les montants sont identiques dans les deux cas, puisqu'ils viennent de la base.
*Écran :* `/api/agents/health` (indique le modèle et le mode).

**18. Comment avez-vous construit tout ça en une journée ?**
Claude Code a orchestré : chiffrage des fuites, nettoyage, contrat de données SQL, agents serveur, documentation, avec des sous-agents en parallèle sur des fichiers séparés. Codex a relu la spec et fait les maquettes et le front-end. On s'est coordonnés par un fichier `COLLAB.md` (tâches, fichiers réservés, journal) et par git ; tous les commits datent du 19/12. Nous deux, on a choisi le produit, tranché les arbitrages et vérifié chaque écran dans un navigateur.

**19. N'importe qui peut valider une action dans votre app ?**
Dans la démo, oui : les rôles se choisissent dans un menu pour que le jury teste sans identifiant. En production : comptes nominatifs et droits par rôle. Côté base, tout est déjà fermé : RLS activé sans aucune policy, donc les clés publiques Supabase ne lisent rien, et l'app ne lit la base que côté serveur. Une contrainte unique empêche les doublons quand un agent tourne deux fois.

**20. Comment la page technicien fait-elle la dictée ?**
Par la reconnaissance vocale du navigateur en français, sans clé et sans installation ; Chrome est recommandé. La zone de texte reste toujours visible : si le micro est refusé ou si le réseau est faible, le technicien écrit. Le serveur reçoit donc du texte, pas de l'audio.

---

## D. IA, erreurs et sécurité

**21. Et si l'IA se trompe sur une facture ?**
Le modèle ne fixe aucun montant. Il choisit des références dans le catalogue de pièces qu'on lui fournit ; toute référence absente est écartée, et le serveur retrouve ensuite prix, marque, date de mise en service et durée de garantie dans la base. À la confirmation, le serveur recalcule tout et ignore les montants envoyés par le navigateur. Il reste deux relectures humaines : le technicien relit son bon dans le camion, puis Sandrine valide la facture au bureau avant tout envoi.
*Écran :* `/demo`, montrer le bon modifiable puis la carte « Facture prête ».

**22. Et si un brouillon de relance contient une erreur ou un chiffre inventé ?**
La consigne interdit tout chiffre absent des données fournies, et le modèle ne reçoit que les faits de l'action (client, facture, montant, échéance). Surtout, rien ne part : aucun mail ni SMS n'est envoyé par un agent. Sandrine lit, corrige ou ignore, et sa décision est datée et signée. Si le modèle ne répond pas, un modèle de texte fixe prend le relais.

**23. RGPD ?**
Les données de la démo sont synthétiques. En production, Brévane est responsable de traitement et nous sommes sous-traitant, avec un contrat de sous-traitance. La base est à Paris (Supabase, région eu-west-3) et l'app aussi (Vercel, région Paris) ; on minimise ce qui part au modèle : pour le bon, la dictée, le type de machine et le catalogue, pas le nom du client. Deux points qu'on assume : l'API du modèle et la reconnaissance vocale de Chrome passent par des services hors de l'UE, donc en production il faut leurs accords de traitement, ou une transcription hébergée en Europe.

**24. Et l'AI Act ?**
Vérifié au 19/12/2026 : les obligations de transparence de l'article 50 s'appliquent depuis le 2 août 2026. L'omnibus numérique, adopté en juillet 2026, a seulement donné jusqu'au 2 décembre 2026 aux systèmes génératifs déjà sur le marché pour le marquage des contenus, et a repoussé les systèmes à haut risque de l'annexe III au 2 décembre 2027. Notre outil n'est pas à haut risque tant qu'il ne sert pas à évaluer ou surveiller les salariés, et on s'engage à ne pas l'utiliser pour noter les techniciens. Côté transparence, le technicien sait qu'il parle à une IA, et chaque texte pour un client est relu par un humain avant envoi.
*Sources consultées :* synthèses de cabinets d'avocats et de l'autorité slovène (AKOS) sur l'omnibus. À relire dans le Journal officiel de l'UE avant d'affirmer une date précise.

---

## E. Adoption terrain et RH sous sauvegarde

**25. « Mes techniciens ont 45 ans en moyenne et un téléphone. » Ils vont l'utiliser ?**
C'est pour ça que le bon se dicte : parler 30 secondes dans le camion est plus facile que remplir un papier ressaisi des semaines plus tard. Le technicien ne connaît aucune référence : il choisit son intervention dans le planning (client et machine déjà connus), dit « le ventilateur » ou « le joint », et l'agent trouve la référence. Pas d'appli à installer : c'est une page web sur le téléphone qu'il a déjà. Pour l'adoption, on mesure un seul chiffre : la part des bons dictés le jour même.
*Écran :* `/technicien` en format téléphone.

**26. Que se passe-t-il à Lyon, où il n'y a pas d'appli et tout est sur papier ?**
C'est justement là qu'on commence. Lyon oublie de facturer 10,5 % de ses interventions facturables, 46 % des bons n'ont pas d'identifiant machine et environ 27 % des charges de fluide manquent. Avec le planning préchargé, le bon dicté arrive avec le bon client et la bonne machine, et la facture est prête le jour même. Et si un bon est quand même oublié, l'agent Facturation le rattrape 42 jours plus tard.
*Limite à dire :* pas de mode hors connexion pour l'instant.

**27. Zéro embauche, zéro licenciement : vous remplacez qui ?**
Personne. On rend des heures perdues en ressaisie, en recherche et en relances, et on absorbe une partie de la charge des deux recrutements refusés (service client et ADV). Chaque action reste décidée par un salarié de Brévane : Sandrine garde la main, elle n'écrit plus que la décision. Comme Brévane a plus de 50 salariés, le CSE est informé et consulté avant le déploiement (introduction d'une nouvelle technologie).

**28. Vous voulez vendre 3 553 contrôles F-gas sans embaucher : avec quels techniciens ?**
Bonne question, c'est la vraie limite. Un contrôle se planifie : on regroupe par client (2 267 clients) et on le fait pendant une visite déjà prévue quand c'est possible. La capacité existe : environ 5 600 visites de retour par an, soit à peu près 9 500 heures de technicien, que le bon structuré aide à réduire (94 % des pièces qui causent un retour ne sont pas dans le kit camion de 2019). C'est pour ça que le F-gas est affiché comme « potentiel à vendre », jamais comme un gain acquis.

---

## F. Marché, concurrence et vision Kaoly

**29. Pourquoi pas un simple ChatGPT ?**
Parce que l'argent ne se perd pas faute d'information, mais faute d'un geste que personne n'a le temps de faire. ChatGPT n'a ni la base unifiée Paris + Lyon, ni la grille 2026, ni les garanties fabricants, ni la file de validation ; et il inventerait des montants. Chez nous, le modèle fait deux choses précises (comprendre la dictée, rédiger), et tout le reste est de la donnée vérifiée, des règles métier et un humain qui signe. Marion l'a dit : « je ne veux pas encore un outil que personne n'ouvre ».

**30. Il existe déjà des logiciels d'intervention (Praxedo, ServiceTitan…). Comment vous passez à l'échelle sur d'autres PME ?**
Ces logiciels gèrent le planning ; ils ne vont pas chercher l'argent perdu dans des données mal fusionnées, et ils demandent une migration que Brévane ne peut pas financer sous sauvegarde. Notre cœur est réutilisable tel quel : une table d'actions validées par un humain, un bon vocal qui choisit dans un catalogue, des agents qui sont des requêtes sur un schéma standard (clients, machines, contrats, interventions, factures). Pour une nouvelle PME de maintenance (froid, climatisation, ascenseurs, cuisines), on change les connecteurs et les règles métier, pas le produit. C'est exactement la suite de la méthode Kaoly : l'audit en 48 h trouve les fuites, notre outil devient le cerveau de l'entreprise, puis les agents travaillent à côté des équipes.

---

## Les 5 phrases à savoir par cœur

1. « Chez Brévane, une intervention se termine désormais quand elle est prête à être facturée. »
2. « L'IA comprend et rédige ; les montants viennent toujours de la base, et c'est un salarié de Brévane qui valide. »
3. « 398 378 € HT d'interventions jamais facturées, sur 23 mois : c'est un stock, pas un montant annuel, et chaque ligne a sa source. »
4. « 4 900 € de mise en place, 19 € par technicien et par mois, 10 % de ce qu'on fait encaisser : on démarre à Lyon, sous le seuil de 10 k€, et on n'est payé au succès que sur ce qui est récupéré. »
5. « Zéro embauche, zéro licenciement : on ne remplace personne, on rend aux équipes les heures perdues en ressaisie et en relances. »
