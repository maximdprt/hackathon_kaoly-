# DESIGN.md — Sentinel (Brévane)

> Charte de design de tout le front (`web/`). **Seule référence à jour** (19/12/2026, après la passe animations, la palette adoucie et la revue de tous les composants) : `docs/spec/03-design-system.md`, `docs/spec/09-design-pass.md` et `docs/design-research.md` sont des documents de travail antérieurs.
> Le produit s'appelle **Sentinel** ; le client est **Brévane Froid & Cuisine** (Paris + Lyon).
> Jetons dans `web/app/globals.css` (`:root` et `@theme`), logo dans `web/components/Logo.tsx`.
> **Logo retenu : version 2 « infini allongé »** (`web/public/illustrations/logo2.jpeg`), vectorisé dans `web/components/logo-sprite.ts` ; comparaison des trois versions sur `/logos`.

---

## 0. Prompt à donner à l'agent de code

```
Tu travailles sur le front de "Sentinel", la plateforme qui unifie les opérations
de Brévane Froid & Cuisine (Paris + Lyon) grâce à des agents IA.
Public : des CEO qui doivent comprendre la valeur en quelques secondes,
et des techniciens terrain qui utilisent peu l'ordinateur.

Respecte strictement DESIGN.md :
- Calme, épuré, beaucoup d'espace, une seule info forte par écran.
- Fond gris bleuté doux, cartes blanc cassé : jamais de blanc pur (il fatigue les yeux).
- Palette du logo : bleu nuit (existant / humain) → cyan (IA).
  RÈGLE ABSOLUE : le cyan est réservé à ce que l'IA a fait ou fait.
- Chaque animation signifie quelque chose. Aucune animation décorative.
- 100 % français, vocabulaire métier (bon d'intervention, devis, facture, F-gas, chambre froide).
- Pas de chatbot. L'IA se montre par des actions et des résultats.
- Chaque chiffre a un lien « Source » vers sa requête ou ses lignes.
- Stack réelle : Next.js 16 + Tailwind 4 + classes de globals.css + Lucide + @number-flow/react.
  Pas de shadcn ni de Motion : CSS d'abord.
- Aucune valeur de couleur en dur hors des jetons ci-dessous : var(--x) en CSS,
  bg-[var(--x)] ou les classes du @theme (bg-surface, text-muted, border-line…) en Tailwind.
- Tout texte tient un contraste d'au moins 4,5:1 sur son fond.

Écrans existants : Cockpit (/), Agents IA (/agents), Clients (/clients, /clients/[id]),
Parc machines (/machines, /machines/[id]), Commercial (/commercial), Technicien (/technicien),
Cash (/cash), Atelier (/atelier), Devis (/devis), Démo (/demo), Offre (/offre),
Contrat (/contrat), Le récit (/histoire), Pitch (/pitch), Logos (/logos),
Source (/source/[table]/[id]), app mobile (/m, /m/bureau, /m/direction, /m/tech/[id]),
recherche Ctrl+K.
```

---

## 1. Principes

1. **Calme d'abord.** Peu d'éléments, une hiérarchie évidente : un bandeau, un chiffre fort, le détail.
2. **Divulgation progressive.** Le chiffre d'abord, le détail au clic (lien « Source ↗ », fiche client, fiche machine), les lignes brutes en dernier (`/source/...`).
3. **Organiser par workflow.** « Une visite se termine → le bon part au bureau → la facture est validée », pas « Module facturation ».
4. **L'IA est visible mais discrète.** En cyan, par des badges ✦, le journal des agents et le logo qui pulse. Jamais de chatbot.
5. **Tout est prouvable.** Chaque montant renvoie à la requête SQL ou à la pièce (n° de facture, d'intervention, de contrat).
6. **Paris + Lyon = un seul système.** Le filtre Paris / Lyon / Groupe est dans la barre du haut de chaque écran de pilotage (sauf Démo, Contrat, Le récit, Pitch, Technicien, Logos).
7. **Rien n'est envoyé sans un humain.** Chaque action d'agent finit par Valider / Modifier / Ignorer.

---

## 2. Couleurs

**Textes et traits**

| Jeton CSS | Valeur | Usage |
|---|---|---|
| `--ink` | `#0F172A` | Texte principal, titres, boutons principaux, élément actif du menu |
| `--ink-2` | `#1E293B` | Survol des boutons principaux |
| `--ink-3` | `#334155` | Texte de détail sous un titre (cartes d'agent, fiches) |
| `--slate` (= `--accent`) | `#3B5470` | Liens, icônes, textes secondaires forts |
| `--muted` | `#56657A` | Libellés, métadonnées |
| `--faint` | `#94A3B8` | Icônes inactives, traits de schéma, série neutre des graphiques (jamais pour du texte) |
| `--line` | `#CDD5DF` | Bordures, séparateurs |
| `--line-soft` | `#D9DFE6` | Séparateurs internes (lignes de tableau, listes) |
| `--accent-line` | `#BBC5D2` | Bordure au survol, contour des éléments en pointillés |

**Fonds** (gris bleuté doux : le blanc pur fatiguait les yeux ; du plus sombre au plus clair)

| Jeton CSS | Valeur | Usage |
|---|---|---|
| `--sunken` | `#DCE2E9` | Contrôles segmentés, élément actif, pastilles neutres |
| `--bg` | `#E0E5EB` | Fond de page |
| `--accent-soft` | `#DFE5EC` | Survol des boutons secondaires, bandeaux d'information |
| `--subtle` | `#E7EBF0` | Survol des lignes de tableau, carte ignorée, bas des bandeaux |
| `--surface` | `#EDF0F4` | Cartes, panneaux, barre latérale et barre du haut (le plus clair de l'écran) |

**IA (cyan)**

| Jeton CSS | Valeur | Usage |
|---|---|---|
| `--ai` | `#06B6D4` | **IA uniquement** : remplissages, traits, points, bouton IA |
| `--ai-light` | `#22D3EE` | Reflets, halo, survol du bouton IA |
| `--ai-tint` | `#DDF3F7` | Fond des éléments remplis par l'IA |
| `--ai-line` | `#9EE3EF` | Bordure des éléments remplis par l'IA |
| `--ai-ink` | `#0E7490` | **Texte** cyan (le `#06B6D4` est illisible en petit) |

**États** (texte, fond, contour)

| Sens | Texte | Fond (`*-soft`) | Contour (`*-line`) | Usage |
|---|---|---|---|---|
| Gain | `--gain` `#137034` | `#E1F1E6` | `#B3DBC4` | Euros gagnés ou récupérés, « Validé » |
| Perte | `--loss` `#C81E1E` | `#F6E3E3` | `#EBC3C0` | Pertes, impayés, retards, alertes critiques |
| À valider | `--pending` `#B54708` | `#F5EBD3` | `#EBD3A3` | Statut « À valider » uniquement |

**Contrastes vérifiés** (WCAG, petit texte ≥ 4,5:1) : `--ink` sur `--surface` 15,6 ; `--slate` 6,8 ; `--muted` 5,2 sur `--surface` et 4,7 sur `--bg` ; `--ai-ink` sur `--ai-tint` 4,7 ; `--pending` sur son fond 4,6 ; `--loss` 4,5 à 5,0 et `--gain` 4,9 à 5,4 selon le fond. Le rouge et le vert ont été foncés (depuis `#DC2626` et `#15803D`) quand le fond a été assombri.

**Historique de la palette** : fond `#FAFAFA` et cartes `#FFFFFF` au départ, puis `#E8ECF1` / `#F5F7F9`, puis `#E0E5EB` / `#EDF0F4` (actuel), à la demande de l'équipe : moins de luminance, mêmes écarts entre fond, cartes et bordures. Les fonds teintés (IA, états) ont été assourdis en même temps, sinon ils ressortaient comme des taches claires. L'ancien bleu `#1f5f99` des premières specs n'existe plus nulle part. Pour régler la luminosité, ne toucher qu'aux jetons de `:root` et à leurs doublons du `@theme` (`--color-surface`, `--color-subtle`, `--color-line`, `--color-ai-tint`, `--color-gain`, `--color-loss`), puis à `themeColor` dans `app/layout.tsx` et `app/m/layout.tsx`.

**Dégradé de marque** (`--brand-gradient`) : `linear-gradient(90deg, #0F172A 0%, #3B5470 45%, #06B6D4 100%)`. Seulement sur le logo et la barre de chargement. Jamais en fond.

**Règles**
- Thème **clair** uniquement (projection devant le jury), mais **jamais de blanc pur** en fond : `bg-white`, `background:white` et `#fff` sont réservés au texte posé sur un bouton sombre, aux points du logo et à l'impression.
- Toute couleur passe par un jeton. Exceptions assumées : le cadre sombre du téléphone (`phone.module.css`), les notes du présentateur du pitch (fond nuit), l'orange `#f79009` de la tranche d'impayés 61-90 j, les couleurs du logo (`Logo.tsx`, `logo-sprite.ts`).
- Le cyan n'apparaît **que** sur ce que produit l'IA : icône d'agent, nom d'agent précédé de ✦, brouillon rédigé, bon rempli, garantie détectée, bouton « Lancer une analyse », bouton « Préparer mon bon », micro, logo qui pulse, éléments nouveaux arrivés dans la démo, série « en attente » du graphique *Potentiel par agent*.
- Les actions humaines sont en nuit : Valider, Rechercher, Ouvrir les relances, Valider le bon.
- Le vert et le rouge ne servent qu'aux montants et aux alertes.
- Paris = boucle gauche (nuit), Lyon = boucle droite (cyan), **seulement** dans le logo et le filtre de site. Les graphiques n'ont pas de code couleur par ville.

---

## 3. Typographie

- Police : **IBM Plex Sans** (déjà chargée via `@fontsource`, bons accents français, lisible au projecteur). Graisses 400, 500 (libellés, boutons) et 600 (titres, chiffres).
- Chiffres : `font-variant-numeric: tabular-nums` sur tout le `body`.
- Échelle :
  - Grand chiffre (`.kpi`) : 40 px / 600 (32 px sur mobile)
  - Titre de page (bandeau `PageHero`) : 30 px / 600
  - Titre de section (`h2`) : 18–20 px / 600, avec icône Lucide
  - Texte : 15 px / 400
  - Libellés et métadonnées : 12–13 px, `--muted`
- Montants : `312 480 €`, `1,94 M€`, `−410 k€` (helpers `euro()` et `large()` de `lib/format.ts`).
- Dates : `mar. 2 déc. · 08:14`. La date de référence des données est le **1er décembre 2026**.

---

## 4. Mise en page et composants

- **Structure** : barre latérale fixe 248 px (tiroir sous 1 020 px) + barre du haut collante (recherche Ctrl+K, date des données, filtre de site) + contenu max 1 280 px.
- **Espacements** : multiples de 4 px. Cartes : 20–24 px de marge interne. Sections : 28–32 px.
- **Rayons** : 8 px cartes (`--radius`), 6 px boutons et champs (`--radius-sm`), 14 px pour les bandeaux, rond pour les badges.
- **Ombres** : quasi invisibles, la bordure `--line` fait le travail ; une ombre plus marquée seulement au survol d'une carte cliquable.
- **Icônes** : Lucide, trait 1,75, 16–20 px.

**Composants existants (à réutiliser, ne pas recréer)**

| Composant | Fichier | Rôle |
|---|---|---|
| `Logo` | `components/Logo.tsx` | Logo version 2 (`LOGO_VARIANT`). Props `site` (`idf`/`lyon`), `mode` (`static`/`draw`/`busy`). La forme est injectée une fois par page (`LogoSprite` dans `app/layout.tsx`) |
| `PageHero`, `Empty` | `components/PageHero.tsx` | Bandeau illustré de chaque page, état vide illustré (aussi utilisé par la page 404) |
| `Decision` | `components/Decision.tsx` | Action d'agent : Valider / Modifier / Ignorer, brouillon, source. Affiche les lignes du brouillon (facture `label`/`montant` ou kit camion `part_ref`/`famille`/`retours`/`cout_ht`) |
| `Typed` | `components/Typed.tsx` | Brouillon qui s'écrit une fois, curseur cyan, clic pour tout afficher |
| `Evidence` | `components/Evidence.tsx` | Étiquette de fiabilité d'un chiffre : Prouvé / Mesuré / Simulé |
| `Story` | `components/story/Story.tsx` + `lib/useScrollProgress.ts` | Récit à faire défiler de `/histoire` (trois scènes collées, progression `--p`) |
| `AgentIcon`, `DueChip` | `components/AgentIcon.tsx` | Icône cyan par agent, échéance J-n |
| `Proof` | `components/Proof.tsx` | Lien « Source ↗ » qui déplie la requête SQL |
| `Money`, `Count` | `components/Flow.tsx` | Compteurs qui défilent (`@number-flow/react`) |
| Graphiques | `components/charts/*` | Barres SVG/CSS sobres, `ChartFrame` |
| `CommandPalette` | `components/CommandPalette.tsx` | Recherche Ctrl+K |

**Classes utilitaires de `globals.css`** : `.card`, `.tile`, `.metric`, `.kpi`, `.badge` (+ `.pending`, `.gain`, `.loss`, `.ai`), `.ai-badge`, `.ai-fill`, `button.ai`, `.primary`, `.segments`, `.section-head`, `.two/.three/.four`. En Tailwind, les couleurs du `@theme` donnent `bg-surface`, `bg-subtle`, `text-muted`, `text-ink`, `border-line`, `text-gain`, `text-loss`, `text-pending`, `bg-ai`, `text-ai-ink`, `bg-ai-tint` ; pour les autres jetons, `bg-[var(--sunken)]`, `ring-[var(--loss-line)]`, etc.

**Badges IA** : fond `--ai-tint`, texte `--ai-ink`, ✦ en `--ai` : « ✦ Rempli par l'IA », « ✦ Brouillon rédigé par l'agent », « ✦ Nouveau », « ✦ Agent Relances ».

**Responsive** (vérifié à 360, 390, 768, 1 024 et 1 280 px, aucune page ne défile horizontalement)
- Les réinitialisations globales vont dans `@layer base` (ex. `*{min-width:0}`) : une règle hors couche écrase les classes Tailwind (`min-w-*`, etc.).
- Un tableau a toujours un conteneur `overflow-x-auto` et une largeur minimale (`min-w-[600px]`…) : il défile dans sa carte au lieu de s'écraser. Les tableaux ne coupent jamais un mot (`table{overflow-wrap:normal}`), contrairement aux cartes (`overflow-wrap:anywhere`).
- Une ligne flex qui mêle un libellé et un badge passe à la ligne (`flex-wrap`), le libellé dans son propre élément ; un en-tête avec un bloc à droite donne une base à la colonne de texte (`basis-72`) pour que le bloc passe dessous sur téléphone.
- Les contrôles segmentés et les onglets défilent horizontalement, libellés sur une ligne.
- Le pitch reste en 16:9 ; en portrait sur téléphone, un message invite à tourner l'écran.

**Mobile (écran technicien)** : cibles tactiles de 48–56 px, texte de 16 px minimum, bouton micro central de **96 px en cyan**, une seule action principale en bas (`.dock`). Le téléphone est plein écran sous 768 px.

---

## 5. Mouvement

- Interface : 150–250 ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` (`--ease`).
- Moments clés : 500–900 ms.
- **Une seule animation forte par écran.**
- `prefers-reduced-motion` : tout est coupé globalement ; les éléments qui apparaissaient en fondu sont affichés directement.
- Interdit : rebonds exagérés, parallaxe, défilement automatique, boucles hors chargement et écoute.
- **Défilement piloté (scroll scrubbing)** : seulement sur la page de récit `/histoire`. Le défilement fait *avancer* l'animation, il ne la déclenche pas (`lib/useScrollProgress.ts` écrit `--p` de 0 à 1, le CSS en dérive tout). Jamais sur les écrans de travail.

**Animations en place**

| Animation | Où | Signification |
|---|---|---|
| L'infini se construit le long de la boucle en 0,55 s (`--dur` dans `globals.css`), chaque point apparaît quand le tracé l'atteint (0,3 s), puis un point cyan parcourt la boucle dès 0,6 s, un tour par seconde (`Logo.tsx`) | `app/loading.tsx` | Le système démarre / charge |
| Reflet nuit → cyan sur une barre fine | Chargement | Cohérence de marque |
| Points cyan du logo qui pulsent + « ✦ Un agent travaille… » | Barre latérale, pendant tout appel `/api/agents/*` | Un agent travaille |
| Boucle gauche / droite / les deux allumées | Filtre Paris / Lyon / Groupe | Unification des sites |
| Compteurs qui défilent | Cockpit, au changement de site | La valeur change |
| Onde sonore cyan + anneaux autour du micro | Dictée technicien | L'IA écoute |
| Étapes « Je retrouve la machine… » cochées en cyan | Dictée | L'IA travaille |
| Champs du bon qui apparaissent un à un avec un éclat cyan | Bon d'intervention | L'IA remplit à la place de l'humain |
| Coche cyan qui se dessine | « C'est envoyé au bureau » | Action terminée |
| Cartes qui arrivent par le bas avec un halo cyan, badge « ✦ Nouveau » | Démo, bureau | Le bon devient facture et garantie, sans ressaisie |
| Les lignes « Facture prête » et « Garantie détectée » du téléphone volent jusqu'à leur carte au bureau (FLIP, `Demo.tsx`) | Démo, après « Valider le bon » | Le bon *devient* la facture |
| Brouillon qui s'écrit sous les yeux avec un curseur cyan, une seule fois (`Typed.tsx`) | `Decision`, « Voir le brouillon » | L'agent rédige à votre place |
| Le logo version 2 se trace au défilement (masque le long de sa ligne médiane) : la boucle de Lyon, puis celle de Paris ; le titre passe de « Deux agences. Deux CRM. Deux facturations. » à « Un seul système » | `/histoire`, scène 1 (130 vh) | Deux agences, un seul système |
| Grille des 1 859 interventions jamais facturées : les points apparaissent, puis passent en cyan quand l'Agent Facturation les prépare (jamais en vert : préparé ≠ encaissé) | `/histoire`, scène 2 | L'ampleur de la perte, puis l'IA qui s'en occupe |
| La vie d'un bon : dictée, bon rempli, garantie et facture, validation de Sandrine, cockpit (montants recalculés en direct) | `/histoire`, scène 3 | Toute la boucle sans ressaisie |

**Non retenus** : cascade « −410 k€ → +X € » (le potentiel n'est pas du résultat, cf. commit « Pitch : ne plus présenter le potentiel comme du résultat »)  ; morphing en View Transition (les cartes arrivent après un aller-retour serveur : la page resterait figée), remplacé par le vol FLIP ci-dessus.

---

## 6. Visualisation de données

**En place** : barres horizontales (balance âgée des impayés, potentiel annuel, comparaison Paris / Lyon / Groupe), barres empilées *Potentiel par agent* (en attente = cyan, validé = vert), appels perdus, barres de score clients, jauge linéaire du plan de sauvegarde.

**Autorisées en plus** : mini-courbes à côté d'un indicateur, frise chronologique dans la fiche client, barres avant / après.

**Interdites** : camemberts, jauges circulaires décoratives, 3D, plus de 4 graphiques par écran, légendes à plus de 5 couleurs.

**Style** : axes et grilles `--line`, pas de cadre, libellés 12 px `--muted`, série principale `--ink`/`--slate`, série produite par l'IA `--ai`, montants `--gain`/`--loss`. Chaque graphique a son lien « Source ».

---

## 7. Ton et contenus

- Français, phrases courtes, vocabulaire métier. Le technicien est tutoyé ; le bureau et la direction sont vouvoyés.
- Agents nommés par fonction : Agent Facturation, Agent Garanties, Agent Relances, Agent Renouvellements, Agent Radar commercial, Agent F-gas, Agent Service client, Agent Bon vocal.
- Notification : `✦ Agent Facturation · 3 factures préparées (2 840 €) · il y a 2 s`.
- État vide : une phrase utile et une action (`Empty` de `PageHero.tsx`).
- Mode démo : scénario **PLAN-2026-0181**, Manon François, Celtic Nord (Lyon), chambre froide Kalda sous garantie. Aucun login, rôles Marion / Sandrine / Technicien en bas de la barre latérale.

---

## 8. Illustrations et 3D

- **Illustrations 2.5D isométriques** (`web/public/illustrations/2.5d/`, une par module) dans les bandeaux `PageHero` et les états vides. Grises et blanches, une touche de bleu : elles ne portent pas de cyan, donc elles ne contredisent pas la règle IA.
- Rendus 3D (`camion-frigorifique`, `chambre-froide`, `vitrine`, `hero-brevane`) : page Technicien, fiches machine, démo, pitch.
- **Limite connue** : ces images ont été dessinées pour un fond blanc ; leurs blancs restent plus clairs que le fond adouci (`hero-brevane.png` du pitch, bandeaux). Pour les fondre, les régénérer sur fond transparent avec des blancs à ~`#EDF0F4`, sans toucher au CSS.
- **Pas de 3D temps réel** (pas de WebGL). Seul cas toléré plus tard : une carte de densité Paris + Lyon (deck.gl `HexagonLayer`), nuit → cyan, chargée à la demande, avec image fixe de secours.
- Interdit : machines 3D animées, avatars, fonds 3D décoratifs, graphiques 3D.

---

## 9. Checklist avant de rendre (17 h 30)

- [ ] Le cyan n'apparaît que sur ce que fait l'IA (`grep -rnE "var\(--ai|-ai\b|-ai-" web/app web/components` pour vérifier).
- [ ] Aucune couleur en dur hors exceptions du § 2 (`grep -rnoiE "#[0-9a-f]{6}" web/app web/components --include=*.tsx --include=*.css`), aucun `bg-white`.
- [ ] Contraste ≥ 4,5:1 pour tout nouveau couple texte / fond.
- [ ] Une seule animation forte par écran, et chacune a un sens.
- [ ] Chaque chiffre a une source cliquable.
- [ ] Le filtre Paris / Lyon / Groupe fonctionne partout.
- [ ] L'écran technicien et l'app `/m` sont utilisables sur téléphone (390 px).
- [ ] Le pitch tient dans l'écran sans débordement à 1440 × 900 (texte réduit en `cqw` si besoin).
- [ ] `prefers-reduced-motion` est respecté.
- [ ] Lisible au projecteur (contraste, tailles).
- [ ] Aucun écran vide, aucun login, scénario de démo chargé.
- [ ] Repli si l'appel au LLM échoue (`mode: regles`).
- [ ] URL déployée testée en navigation privée sur un autre ordinateur.
