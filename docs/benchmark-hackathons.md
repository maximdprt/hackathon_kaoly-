# Benchmark : projets gagnants de hackathons à fort enjeu, et ce qu'on en tire pour Brévane OS

> Recherche web faite le 19/12/2026, environ 30 min. Chaque lien ci-dessous vient d'une annonce officielle des organisateurs ou a été ouvert pendant la recherche. Quand une information n'a pas pu être vérifiée, c'est écrit **(non confirmé)**.
> Limites : les pages Devpost et plusieurs pages LinkedIn ou AI Tinkerers ont refusé la lecture automatique (erreur 403). Les liens Devpost cités viennent des billets officiels des organisateurs, mais leur contenu n'a pas été lu en direct.
> Rappel de notre grille : démo live 35, valeur business 30, créativité 25, orchestration IA 10. Jury de CEO.

---

## Ce qui ressort en une minute

1. **Les gagnants récents sont des experts métier qui ont construit un outil pour leur propre métier** : un avocat (CrossBeam), une vétérinaire de 61 ans (veTriage), un cardiologue (Pulse), un réparateur en électronique (Wrench Board). Le jury récompense un vrai problème, raconté par quelqu'un qui le connaît.
2. **La preuve compte plus que l'effet waouh** : pilote signé (Medkit, veTriage), évaluation chiffrée (MaestrIA : de 74 % à 81 %), backtest face au réel (Sim Francisco : 81,3 % prédit contre 83,8 % réel), tests sur de vrais documents (CrossBeam, TARA).
3. **Le schéma gagnant est toujours le même** : l'IA comprend le langage désordonné, du **code déterministe** calcule et trace, et **l'humain confirme** quand c'est ambigu (Pulse, Dấu, Echo Canvas, Sentinel). C'est exactement l'architecture de Brévane OS, et il faut le dire.
4. **Chaque chiffre affiché doit pouvoir remonter à sa source** : Tekton (1er, Opus 4.8 Build Day) et Mechanica (1er Education, OpenAI Build Week) ont gagné avec une « chaîne de preuve » cliquable.
5. **Côté startups, l'argent va aux agents qui récupèrent du chiffre d'affaires dans les métiers de terrain** : Avoca (valorisée 1 Md$), Netic (450 M$), Probook (40 M$ levés), Elyos (13 M$), Mura (6 M$, facturation et encaissement). Leur discours tient en une phrase : « chaque appel ou chaque intervention oubliée, c'est de l'argent perdu ».

---

## Les projets (14)

### 1. ARIA (Adaptive Runtime Intelligence) — maintenance prédictive en usine
- **Événement** : Built with Opus 4.7, hackathon Claude Code d'Anthropic, virtuel, environ 5 jours (2026).
- **Prix** : « Best Use of Claude Managed Agents ». Montant non publié.
- **Liens** : [annonce officielle](https://claude.com/resources/articles/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon) · [GitHub zestones/Aria](https://github.com/zestones/Aria) · [vidéo](https://www.youtube.com/watch?v=Hen24w2Jyz4)
- **Ce qu'il fait** : un ingénieur maintenance téléverse le PDF du fabricant et répond à 4 questions. En 15 minutes, 5 agents surveillent les signaux de la machine : KB Builder (lit le manuel), Sentinel (repère la dérive), Investigator (cherche la cause, calcule en Python dans un bac à sable), Work Order Generator (ordre de travail avec pièces et créneau), Q&A.
- **Ce qui a fait gagner** : un parcours complet, de la panne à l'ordre de travail, montré en direct. Un **mode démo qui compresse une panne de 72 h en environ 4 minutes**, avec des points d'entrée pour injecter une panne au bon moment. Des industriels ont contacté l'équipe.
- **Stack** : FastAPI, TimescaleDB, React, Vite, Tailwind, Claude Opus 4.7 et Sonnet, Managed Agents, WebSocket vers l'interface.
- **À intégrer chez nous en moins d'1 h** : un bouton « Accélérer la journée de Manon » sur `/demo` qui rejoue en 60 secondes 3 bons d'une vraie journée de Lyon (lignes réelles de la base), avec les cartes qui tombent côté bureau. Et un fil « ce que font les agents » qui s'affiche pendant le traitement du bon (lecture, client trouvé, machine trouvée, garantie vérifiée, facture calculée).

### 2. Wrench Board — diagnostic de cartes électroniques (équipe française)
- **Événement** : Built with Opus 4.7 (Anthropic), 2026. Auteur : Alexis Chapellier, Haute-Savoie.
- **Prix** : 2e place. Montant non publié.
- **Liens** : [annonce](https://claude.com/resources/articles/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon) · [GitHub Junkz3/wrench-board](https://github.com/Junkz3/wrench-board) · [site](https://wrenchboard.cloud/)
- **Ce qu'il fait** : le réparateur charge le schéma et décrit la panne. L'agent construit le graphe électrique, dit quel point mesurer, lit la mesure, révise ses hypothèses jusqu'au diagnostic.
- **Ce qui a fait gagner** : on **voit le raisonnement** (flèches et étiquettes qui apparaissent sur la carte, pas à pas). Un outil pour un métier manuel précis. Anti-hallucination en deux couches : l'agent ne peut citer que des composants trouvés par un outil, et le serveur marque comme « non vérifié » tout identifiant qui n'en vient pas. Plus de 2 600 tests.
- **Stack** : Python, FastAPI, WebSocket, D3, Three.js, Claude Managed Agents. Opus pour le lourd, Sonnet pour le moyen, Haiku pour le tri.
- **À intégrer en moins d'1 h** : la même règle pour nos montants, rendue visible. Sur chaque carte « Facture prête », une ligne « Source : grille 2026 Lyon, ligne X · contrat : aucun · garantie Kalda jusqu'au 10/02/2027 ». Tout montant qui ne vient pas de la base ne s'affiche pas. On le fait déjà côté serveur ; il faut le **montrer**.

### 3. MaestrIA — diagnostic de réparations à la maison (Chili)
- **Événement** : Built with Opus 4.7 (Anthropic), 2026. Auteur sans expérience de programmation.
- **Prix** : prix « Keep Thinking ». Montant non publié.
- **Liens** : [annonce](https://claude.com/resources/articles/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon) · [site](https://maestriachile.cl/) · [vidéo](https://www.youtube.com/watch?v=rkH4AjoTL5Q). Pas de GitHub public.
- **Ce qu'il fait** : photo + voix ou texte → diagnostic avec gravité, budget et délai, puis carte des artisans proches et message WhatsApp rédigé.
- **Ce qui a fait gagner** : **une évaluation chiffrée et vérifiable** : 12 cas réels, 9 critères, comparés au jugement d'un maître artisan. Un fichier de connaissances métier fait passer la justesse de **74 % à 81 %**.
- **Stack** : Claude, fichier JSON de connaissances injecté, schémas Zod, plusieurs agents.
- **À intégrer en moins d'1 h** : une mini-évaluation du bon vocal. 10 bons écrits à la façon d'un technicien (dont 3 pièges : nom de client approximatif, durée floue, pièce consommable), passés dans l'agent, comparés à la bonne réponse champ par champ (client, machine, pièces, durée, garantie). Afficher le score dans le README et en une ligne sur `/demo` : « 10 bons testés : 47 champs sur 50 justes ». Score réel uniquement, jamais estimé.

### 4. CrossBeam — dossiers de permis de construire en Californie
- **Événement** : Built with Opus 4.6 (Anthropic × Cerebral Valley), virtuel, une semaine, 500 participants sélectionnés (environ 13 000 candidatures selon la presse). Annonce du 20/04/2026.
- **Prix** : 1re place. Dotation totale de l'événement : 100 000 $ en crédits API Claude (la 2e place a reçu 30 000 $ en crédits).
- **Liens** : [annonce](https://claude.com/blog/meet-the-winners-of-our-built-with-opus-4-6-claude-code-hackathon) · [GitHub mikeOnBreeze/cc-crossbeam](https://github.com/mikeOnBreeze/cc-crossbeam) · [vidéo](https://www.youtube.com/watch?v=jHwBkFSvyk0)
- **Ce qu'il fait** : l'entrepreneur dépose ses plans et la lettre de corrections de la mairie ; il récupère un rapport d'analyse, un descriptif des travaux et **une lettre de réponse prête à envoyer**.
- **Ce qui a fait gagner** : un auteur avocat qui connaît le problème ; un enjeu chiffré (Buena Park : plus de 8 900 logements à construire d'ici 2029, environ 120 permis délivrés en 2024) ; **un livrable final réel**, testé sur de vrais documents de deux villes. Depuis, c'est une entreprise.
- **Stack** : Next.js 16, React 19, shadcn/ui, Tailwind 4, Supabase, Agent SDK, Vercel Sandbox, Cloud Run, 28 fichiers de connaissances métier.
- **À intégrer en moins d'1 h** : faire de la carte « Réclamation de garantie Kalda » un **vrai document** : un aperçu du mail au fabricant (objet, numéro de série, date de mise en service, pièce, date d'intervention, référence du bon) prêt à copier, avec « Valider » qui le passe en « prêt à envoyer ». Le jury doit voir la chose que Sandrine n'a plus à écrire.

### 5. TARA — de la vidéo de route à l'étude d'investissement (Ouganda)
- **Événement** : Built with Opus 4.6 (Anthropic), 2026.
- **Prix** : prix « Keep Thinking ». Montant non publié.
- **Liens** : [annonce](https://claude.com/blog/meet-the-winners-of-our-built-with-opus-4-6-claude-code-hackathon) · [GitHub Kye256/tara-transport-assessment](https://github.com/Kye256/tara-transport-assessment) · [vidéo](https://www.youtube.com/watch?v=GFCrXehS1DE)
- **Ce qu'il fait** : la vidéo d'une caméra embarquée devient une étude complète : état de la route, valeur actuelle nette, analyse de sensibilité, rapport PDF.
- **Ce qui a fait gagner** : une donnée brute du terrain transformée en **décision financière**, testée sur une vraie route, en environ 5 heures au lieu de plusieurs semaines.
- **À intégrer en moins d'1 h** : sous chaque bon validé, une ligne « Ce bon vaut X € de facture + 1 réclamation fabricant » (X = montant recalculé par le serveur, jamais saisi à la main). Le bon vocal devient de l'argent visible, pas une saisie.

### 6. Tekton — reconstitution 3D de bâtiments historiques
- **Événement** : Claude Opus 4.8 Build Day, San Francisco, 13/06/2026, 12 heures, 310 participants retenus sur plus de 1 500 candidatures, 500 $ de crédits chacun.
- **Prix** : 1re place. Montant non publié.
- **Liens** : [annonce](https://claude.com/blog/meet-the-winners-of-our-claude-opus-4-8-build-day-hackathon) · [GitHub tangxiya-star/Tekton](https://github.com/tangxiya-star/Tekton) · [démo](https://tekton-build.vercel.app/)
- **Ce qui a fait gagner** : **la chaîne de preuve** : on clique sur n'importe quel élément du modèle et on voit le document source. Des sous-agents vérificateurs indépendants notent la reconstitution jusqu'à ce que les 20 tests passent. Une équipe organisée (PRD + environ 50 tickets) malgré 12 heures.
- **À intégrer en moins d'1 h** : un lien « Pourquoi ce chiffre ? » sur les 3 grands chiffres du cockpit (398 378 €, 71 % de garanties ratées, 568 480 €/an F-gas) qui ouvre la requête SQL et le nombre de lignes derrière (on a déjà `docs/data-findings.md`). Le jury a prévenu : « We will check your claims ».

### 7. Sim Francisco — jumeau numérique de la population de San Francisco
- **Événement** : Claude Opus 4.8 Build Day, 13/06/2026.
- **Prix** : 2e place.
- **Liens** : [annonce](https://claude.com/blog/meet-the-winners-of-our-claude-opus-4-8-build-day-hackathon) · [GitHub tejasprabhune/simfrancisco](https://github.com/tejasprabhune/simfrancisco) · [site](https://simfrancisco.org/)
- **Ce qui a fait gagner** : **un backtest contre la réalité** : 81,3 % prédit contre 83,8 % réel pour la présidentielle 2024, 70 % contre 70,38 % pour la Prop A. Plus une astuce de coût (300 profils au lieu de 10 000 habitants, coût divisé par 10 à 100).
- **À intégrer en moins d'1 h** : un backtest sur l'historique Brévane : « Si l'agent garantie avait tourné depuis janvier 2026, il aurait préparé N réclamations sur les 175 ratées (247 éligibles, 72 réclamées), soit X € de pièces remboursées. » Une requête sur la base existante, un encadré dans le cockpit et une phrase du pitch. Préciser que c'est une borne basse (46 % des bons de Lyon sans identifiant machine).

### 8. veTriage — triage pour accueil vétérinaire
- **Événement** : OpenAI Build Week (Codex), août 2026, près de 47 000 participants de 186 pays, 100 000 $ en cash partagés entre 8 gagnants.
- **Prix** : 1re place catégorie « Work & Productivity ».
- **Liens** : [annonce officielle](https://developers.openai.com/blog/build-week-winners) · [Devpost](https://devpost.com/software/veterinary-four-color-triage-app) (non lu, 403) · [prototype](https://vetriage.netlify.app/)
- **Ce qu'il fait** : aide les réceptionnistes à poser les bonnes questions, repérer les signes d'urgence et orienter vers un vétérinaire, **sans demander à du personnel non soignant de prendre une décision médicale**.
- **Ce qui a fait gagner** : déjà **en pilote** à Paoli Vetcare, clinique passée de 3 vétérinaires à 1 : le manque de personnel est le problème. Créé par la gérante, 61 ans, sans code. Un principe métier fort : « un planning plein ne rend pas un patient moins urgent ».
- **À intégrer en moins d'1 h** : c'est notre histoire (2 recrutements refusés, zéro embauche). Dans le pitch, une phrase de pilote : « Lundi, Sandrine valide les N factures préparées pendant le week-end ; Manon fait ses bons à la voix. » (N à tirer de la base, pas à inventer) Et un principe métier affiché dans l'app, du type « une intervention n'est finie que quand elle est prête à facturer ».

### 9. Pulse — assistant de réanimation cardiaque (Le Caire)
- **Événement** : OpenAI Build Week, août 2026.
- **Prix** : 2e place « Work & Productivity ».
- **Liens** : [annonce](https://developers.openai.com/blog/build-week-winners) · [Devpost](https://devpost.com/software/pulse-ewjaf9) (non lu, 403)
- **Ce qu'il fait** : écoute la salle (arabe égyptien mêlé d'anglais), tient le journal de ce qui a été fait et de ce qui est dû ensuite.
- **Ce qui a fait gagner** : **l'IA comprend la parole désordonnée, du code déterministe et auditable suit le protocole, et l'équipe confirme quand l'information n'est pas claire.** L'outil aide les médecins sans décider à leur place.
- **À intégrer en moins d'1 h** : sur le bon rempli, marquer en orange les champs incertains (« durée : 1 h 20 ? » si Manon a dit « un peu plus d'une heure ») avec un bouton de confirmation, au lieu de tout présenter comme sûr. C'est aussi la meilleure réponse à la question « et si la transcription se trompe ? ».

### 10. Field Service Voice Logger — bon d'intervention rempli à la voix
- **Événement** : AssemblyAI Voice Agent Hackathon 2026. **Pas un gagnant confirmé** : projet inscrit, retenu ici parce que c'est le plus proche de notre bon vocal.
- **Lien** : [GitHub el-informatico/field-service-voice-logger](https://github.com/el-informatico/field-service-voice-logger)
- **Ce qu'il fait** : le technicien raconte l'intervention, l'agent pose des questions et remplit la fiche en direct, puis **relit à voix haute les valeurs critiques** pour confirmation. Chaque champ garde la trace de l'outil qui l'a rempli et s'il a été confirmé à la voix ou corrigé à la main.
- **Ce qui le distingue** : des **mesures publiées champ par champ** sur 10 sessions réelles (services : 100 % ; gravité : 9/10 ; heures : 80 % ; actions à faire : 60 %), et ses propres faiblesses écrites noir sur blanc. Audio jamais stocké, écran de consentement.
- **Stack** : page statique, WebSocket vers AssemblyAI, fonctions serverless Vercel (jeton à usage unique), Node 22 sans dépendance.
- **À intégrer en moins d'1 h** : sur le bon, une petite étiquette par champ : « dicté », « déduit » (ex. garantie déduite de la date de mise en service), « corrigé ». Et une phrase rassurante pour Manon : « l'audio n'est pas conservé ».

### 11. Claimsio, Procuro, Dealwise — agents vocaux pour le recouvrement et les achats
- **Événement** : ElevenLabs Worldwide Hackathon, environ 22-23/02/2025 (date déduite de l'annonce du 28/02/2025), plus de 1 300 participants dans 33 villes selon Balderton. Prix : matériel et crédits (24 000 $ fal.ai, 22 000 $ PostHog pour les prix partenaires).
- **Prix** : Claimsio 2e à Varsovie (recouvrement de créances automatisé et conforme) ; Procuro 2e à New York (appelle les fournisseurs pour retrouver des pièces bloquées) ; Dealwise 1er à San Francisco (appelle les commerces pour obtenir devis et disponibilités).
- **Liens** : [annonce officielle](https://elevenlabs.io/blog/announcing-the-winners-of-the-elevenlabs-worldwide-hackathon) · [Claimsio sur Devpost](https://elevenlabs-worldwide-hackathon.devpost.com/submissions/620968-claimsio) (non lu, 403 : détail du fonctionnement **non confirmé**) · [Procuro](https://elevenlabs-worldwide-hackathon.devpost.com/submissions/622443-procuro) · [Dealwise](https://elevenlabs-worldwide-hackathon.devpost.com/submissions/621762-dealwise)
- **Ce qui a fait gagner** : une tâche de back-office pénible, faite de bout en bout ; le mot « conforme » pour le recouvrement.
- **À intégrer en moins d'1 h** : une relance graduée et conforme au droit français sur les 2 339 factures échues : étape 1 rappel courtois, étape 2 relance ferme, étape 3 mise en demeure qui rappelle l'indemnité forfaitaire de 40 € pour frais de recouvrement due entre professionnels (article L441-10 du Code de commerce). L'étape proposée dépend du retard réel. Sandrine choisit et valide ; rien ne part seul. Faire relire le texte juridique avant de l'afficher.

### 12. NagarDrishti, Ekaette, Call My Parts — Gemini Live Agent Challenge
- **Événement** : Gemini Live Agent Challenge (Google), résultats du 15/05/2026, 11 878 participants de 151 pays, 1 536 projets. Environ 80 000 $ en cash selon une newsletter **(non confirmé sur la page officielle)**.
- **Prix** : ORION (copilote vocal de bloc opératoire) grand prix ; NagarDrishti, Ekaette, Call My Parts en mention honorable.
- **Liens** : [annonce officielle](https://cloud.google.com/blog/topics/developers-practitioners/winners-and-highlights-of-the-gemini-live-agent-challenge) · [ORION](https://devpost.com/software/orion-operating-room-intelligent-orchestration-node) · [NagarDrishti](https://devpost.com/software/nagardrishti) · [Ekaette](https://geminiliveagentchallenge.devpost.com/submissions/970955-ekaette) · [Call My Parts](https://geminiliveagentchallenge.devpost.com/submissions/945801-call-my-parts) (Devpost non lus, 403)
- **Ce qui a fait gagner** : ORION, **les mains occupées** (le chirurgien ne quitte pas le champ stérile) ; NagarDrishti, la boucle **signalement à la voix sur le terrain → tableau de bord du décideur** ; Ekaette, le client ne reste plus en attente au téléphone.
- **À intégrer en moins d'1 h** : raconter Manon comme ORION raconte le chirurgien : « elle a les gants sales et le téléphone sur le tableau de bord de la camionnette ». Sur `/demo`, la scène doit montrer en 10 secondes la boucle « Manon parle → Marion voit le cockpit bouger », comme NagarDrishti.

### 13. SalesShortcut et Energy Agent AI — Google ADK Hackathon
- **Événement** : Agent Development Kit Hackathon (Google Cloud), résultats du 03/09/2025, plus de 10 400 participants de 62 pays, 477 projets. Montants non publiés dans l'annonce.
- **Prix** : SalesShortcut, grand prix (commercial IA multi-agents : prospects, recherche, proposition, envoi) ; Energy Agent AI, gagnant Amérique du Nord (gestion clients d'un fournisseur d'énergie en multi-agents).
- **Liens** : [annonce officielle](https://cloud.google.com/blog/products/ai-machine-learning/adk-hackathon-results-winners-and-highlights) · [SalesShortcut](https://devpost.com/software/salesshortcut) · [Energy Agent AI](https://devpost.com/software/energy-agent-ai) (non lus, 403)
- **Ce qui a fait gagner** : un agent qui **génère du chiffre d'affaires**, pas seulement des économies.
- **À intégrer en moins d'1 h** : sur la carte F-gas, montrer la proposition commerciale prête (client, nombre de machines, prix annuel du contrôle d'étanchéité) et compter dans le cockpit « propositions prêtes cette semaine : N, X € par an ». C'est notre angle « nouveaux revenus » (critère créativité 25 points).

### 14. Deals Machine — AI Agent Olympics, Milan AI Week (lablab.ai)
- **Événement** : AI Agent Olympics, Milan, 13-20/05/2026, 2 382 participants, 726 équipes, 265 projets. Dotation affichée de plus de 32 000 $ chez lablab (15 000 $ sur Eventbrite : **chiffres divergents**).
- **Prix** : vainqueur selon la page de résultats lablab ; le blog Vultr cite trois gagnants sans classement **(rang exact non confirmé)**.
- **Liens** : [résultats lablab](https://lablab.ai/ai-hackathons/milan-ai-week-hackathon/live) · [blog Vultr](https://blogs.vultr.com/milan-ai-week-hackathon-2026)
- **Ce qui a fait gagner (selon Vultr)** : un agent commercial qui met à jour le CRM et prépare les relances, mais **le vendeur humain garde la main** sur chaque échange.
- **À intégrer en moins d'1 h** : rien de nouveau à coder ; c'est une confirmation que « l'agent prépare, l'humain valide » est le bon message. Le dire dans les 20 premières secondes.

---

## Les startups financées du domaine : ce qui impressionne les investisseurs

| Startup | Financement (vérifié dans la presse) | Ce qu'elle fait | Ce qu'on en retient |
|---|---|---|---|
| **Avoca** (New York) | Plus de 125 M$ sur 3 tours, **valorisée 1 Md$** (avril-mai 2026). Seed YC 2024, série A Kleiner Perkins, série B Meritech et General Catalyst. Plus de 800 clients. [Fortune](https://fortune.com/2026/04/27/avoca-ai-agents-missed-calls-hvac-plumbing-roofing-kleiner-perkins-chen-shrivastava-braswell/) | Agents qui répondent aux appels, réservent, relancent les devis et gèrent la répartition pour le chauffage, la plomberie et la toiture. | Leur argument : une commande de restaurant manquée vaut 30-40 $, **une installation de climatisation manquée vaut 30 000-40 000 $**. Chez nous : 32,1 % d'appels manqués le lundi de 8 h à 10 h, 18,8 % des appels sont « où est le technicien ? ». |
| **Netic** | 20 M$ au lancement (juin 2025), série B de 23 M$ menée par Founders Fund (novembre 2025), **valorisée 450 M$** (selon Inc.). [Bloomberg](https://www.bloomberg.com/news/articles/2025-11-13/founders-fund-backs-startup-bringing-ai-to-plumbers-and-roofers) · [Fenwick](https://www.fenwick.com/insights/experience/fenwick-represents-netic-in-23m-series-b-funding) | « Moteur de revenus IA » pour les entreprises de services essentiels. | Se vendre comme **moteur de revenus**, pas comme outil de productivité. Détail du produit **non confirmé** (page Inc. inaccessible). |
| **Probook** | 40 M$ : seed 6 M$ Sequoia + série A 34 M$ a16z (juin 2026). [a16z](https://a16z.com/announcement/investing-in-probook/) · [Sequoia](https://sequoiacap.com/article/partnering-with-probook-ai-for-the-trades) | « Système d'exploitation IA » : planification, réservations, affectation des techniciens. | Le mot « système d'exploitation » est porteur chez les investisseurs, et c'est notre nom (Brévane OS). |
| **Elyos AI** (Londres, YC) | Série A de 13 M$ menée par Blackbird (janvier 2026), environ 16 M$ au total. [IT Brief](https://itbrief.co.uk/story/elyos-ai-raises-usd-13m-to-scale-trade-service-agents) | Agents qui répondent aux appels et messages et réservent les interventions (plomberie, électricité, chauffage, incendie). | Priorité affichée : **intégrations profondes avec les logiciels métier existants**. Chez nous : Sellsy, EBP, Sage branchés sans les remplacer. |
| **Mura** (New York) | 6 M$ (pré-seed + seed, Lerer Hippeau et Level One, mai 2025). [BusinessWire](https://www.businesswire.com/news/home/20250520307500/en/Mura-Emerges-From-Stealth-with-%246-Million-in-Seed-Funding-to-Automate-Commercial-Field-Service-Operations-with-AI) | Automatise **de l'intervention à l'encaissement** (order-to-cash, comptes clients et fournisseurs) pour la maintenance commerciale. | **Le plus proche de nous** : le maillon payant est entre la fin de l'intervention et la facture. Bonne référence si le jury demande « qui fait déjà ça ? ». |
| **ServiceTitan Atlas** | Lancé à Pantheon, septembre 2025. [SiliconAngle](https://siliconangle.com/2025/09/18/servicetitan-launches-atlas-ai-sidekick-automate-contractor-operations/) | Assistant IA dans l'appli du technicien : historique client et machine, documentation, pièces, **lecture de plaque signalétique par photo**. | L'acteur dominant ajoute l'IA au terrain ; une PME française à 150 salariés n'a pas accès à cet outil américain. La photo de plaque est une idée pour plus tard. |

---

## Synthèse

### Les 10 idées à intégrer, classées par impact sur la démo et le pitch, puis par effort

| # | Idée | Inspirée de | Impact | Effort | Critère touché |
|---|---|---|---|---|---|
| 1 | **« Pourquoi ce chiffre ? »** sur chaque montant de carte et sur les 3 chiffres clés du cockpit : source (table, ligne, grille 2026, contrat), et rien d'affiché sans source | Tekton, Wrench Board, Mechanica | Très fort | Faible (les sources sont déjà dans `agent_actions`) | Démo 35 + Orchestration 10 |
| 2 | **Phrase de pilote dans le pitch** : qui utilise quoi lundi matin, combien de minutes ça prend, et le principe métier « une intervention est finie quand elle est prête à facturer » | veTriage, CrossBeam | Très fort | Très faible (texte) | Business 30 |
| 3 | **Champs incertains en orange + confirmation** sur le bon vocal, étiquettes « dicté / déduit / corrigé » | Pulse, Field Service Voice Logger | Fort | Faible | Démo 35 |
| 4 | **Backtest garanties** : « depuis janvier, l'agent aurait préparé N des 175 réclamations ratées, X € » (borne basse assumée) | Sim Francisco, TARA | Fort | Moyen (une requête + un encadré) | Business 30 |
| 5 | **La réclamation Kalda en vrai document** (mail ou PDF pré-rempli, prêt à envoyer après validation) | CrossBeam | Fort | Moyen | Démo 35 + Créativité 25 |
| 6 | **Mini-évaluation publiée** : 10 bons tests dont 3 pièges, score champ par champ dans le README et sur `/demo` | MaestrIA, Field Service Voice Logger | Fort (anticipe « vous vérifiez comment ? ») | Moyen | Orchestration 10 + Démo 35 |
| 7 | **Fil d'activité des agents** pendant le traitement du bon (étapes qui s'allument une à une) | ARIA, Wrench Board | Moyen-fort (montre l'orchestration à l'écran) | Faible | Orchestration 10 |
| 8 | **Ligne « ce bon vaut X € »** sous chaque bon validé | TARA, Avoca | Moyen-fort | Très faible | Business 30 |
| 9 | **Relance graduée conforme** (rappel, relance, mise en demeure avec l'indemnité de 40 €), étape choisie selon le retard, validée par Sandrine | Claimsio | Moyen | Faible à moyen (texte juridique à faire relire) | Business 30 |
| 10 | **Mode « journée accélérée »** : rejouer 3 bons réels de Lyon en 60 s, comme secours si le micro ou le réseau lâche sur scène | ARIA (72 h en 4 min) | Moyen (fiabilité de la démo) | Moyen | Démo 35 |

Ordre conseillé s'il reste peu de temps : 2 → 1 → 3 → 8 → 7, puis 4 et 5 si l'heure le permet.

### Les 5 pièges que les gagnants évitent

1. **Laisser le modèle produire les chiffres.** Chez Pulse, Dấu, Echo Canvas ou Sentinel, l'IA interprète et rédige, le code déterministe calcule. Un seul montant inventé et le jury, qui « vérifiera les claims », décroche. Notre règle « les montants viennent toujours de la base » doit se **voir** à l'écran, pas seulement figurer dans le README.
2. **Une démo sans preuve face au réel.** Aucun gagnant récent ne se contente de « ça marche » : pilote (Medkit, veTriage), évaluation (MaestrIA), backtest (Sim Francisco), vrais documents (CrossBeam, TARA). Un chiffre vérifié vaut mieux que trois écrans de plus.
3. **Montrer dix fonctions au lieu d'une boucle complète.** ARIA montre une panne jusqu'à l'ordre de travail ; CrossBeam, une lettre de mairie jusqu'à la réponse. En 3 minutes : Manon parle → bon rempli → facture et garantie prêtes → Sandrine valide → le cockpit de Marion bouge. Le reste en réponse aux questions.
4. **Enlever l'humain de la boucle, ou le cacher.** veTriage (pas de décision médicale par l'accueil), Pulse (l'équipe confirme), VibeCat (agit seulement avec permission), Deals Machine (le vendeur garde la main) : les gagnants mettent la validation humaine en avant. Devant des CEO et sous la règle zéro licenciement, « l'agent prépare, Sandrine décide » est un argument de vente, pas une limite.
5. **Une démo live qui dépend d'un seul fil.** ARIA a un mode démo compressé avec des pannes injectables, et Field Service Voice Logger publie ses taux d'erreur. Prévoir le secours (texte collé si le micro échoue, « Rejouer la démo », données déjà chargées) et le dire avec calme si ça arrive. Ne jamais présenter un chiffre codé en dur comme du live : c'est éliminatoire dans notre règlement.

---

## Sources principales

- Anthropic, Built with Opus 4.6 : https://claude.com/blog/meet-the-winners-of-our-built-with-opus-4-6-claude-code-hackathon
- Anthropic, Built with Opus 4.7 : https://claude.com/resources/articles/meet-the-winners-of-built-with-opus-4-7-claude-code-hackathon
- Anthropic, Claude Opus 4.8 Build Day : https://claude.com/blog/meet-the-winners-of-our-claude-opus-4-8-build-day-hackathon
- OpenAI Build Week : https://developers.openai.com/blog/build-week-winners
- Google, Gemini Live Agent Challenge : https://cloud.google.com/blog/topics/developers-practitioners/winners-and-highlights-of-the-gemini-live-agent-challenge
- Google, ADK Hackathon : https://cloud.google.com/blog/products/ai-machine-learning/adk-hackathon-results-winners-and-highlights
- ElevenLabs Worldwide Hackathon : https://elevenlabs.io/blog/announcing-the-winners-of-the-elevenlabs-worldwide-hackathon
- a1mobile Voice Hackathon 2026 (Dispatch1, grand prix : répartition de techniciens ; date et stack non publiées, non retenu dans la liste faute de détails) : https://www.a1mobile.com/hack
- Microsoft AI Agents Hackathon 2025 (WorkWizee : « jusqu'à 40 % de temps gagné » sur les incidents, chiffre annoncé par l'équipe) : https://techcommunity.microsoft.com/blog/azuredevcommunityblog/ai-agents-hackathon-2025-%e2%80%93-category-winners-showcase/4415088
- Mistral Worldwide Hackathon (février-mars 2026, 10 000 $ + 15 000 $ de crédits au gagnant mondial) : https://worldwide-hackathon.mistral.ai — **les gagnants ne sont pas publiés sur la page officielle**, donc aucun projet Mistral n'est retenu.
- Startups : liens dans le tableau ci-dessus.
