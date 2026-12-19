# DESIGN.md — Sentinel (Brévane)

> Charte de design de tout le front (`web/`). Adaptée à ce qui est déjà construit le 19/12/2026.
> Le produit s'appelle **Sentinel** ; le client est **Brévane Froid & Cuisine** (Paris + Lyon).
> Jetons dans `web/app/globals.css`, logo dans `web/components/Logo.tsx`.
> **Logo retenu : version 2 « infini allongé »** (`web/public/illustrations/logo2.jpeg`), vectorisé dans `web/components/logo-sprite.ts` ; comparaison des trois versions sur `/logos`.

---

## 0. Prompt à donner à l'agent de code

```
Tu travailles sur le front de "Sentinel", la plateforme qui unifie les opérations
de Brévane Froid & Cuisine (Paris + Lyon) grâce à des agents IA.
Public : des CEO qui doivent comprendre la valeur en quelques secondes,
et des techniciens terrain qui utilisent peu l'ordinateur.

Respecte strictement DESIGN.md :
- Calme, épuré, beaucoup d'espace blanc, une seule info forte par écran.
- Palette du logo : bleu nuit (existant / humain) → cyan (IA).
  RÈGLE ABSOLUE : le cyan est réservé à ce que l'IA a fait ou fait.
- Chaque animation signifie quelque chose. Aucune animation décorative.
- 100 % français, vocabulaire métier (bon d'intervention, devis, facture, F-gas, chambre froide).
- Pas de chatbot. L'IA se montre par des actions et des résultats.
- Chaque chiffre a un lien « Source » vers sa requête ou ses lignes.
- Stack réelle : Next.js 16 + Tailwind 4 + classes de globals.css + Lucide + @number-flow/react.
  Pas de shadcn ni de Motion : CSS d'abord.
- Aucune valeur de couleur en dur hors des jetons ci-dessous.

Écrans existants : Cockpit (/), Agents IA (/agents), Clients (/clients, /clients/[id]),
Parc machines (/machines), Commercial (/commercial), Technicien (/technicien),
Cash (/cash), Démo (/demo), Offre (/offre), Contrat (/contrat), Pitch (/pitch),
Source (/source/[table]/[id]), recherche Ctrl+K.
```

---

## 1. Principes

1. **Calme d'abord.** Peu d'éléments, une hiérarchie évidente : un bandeau, un chiffre fort, le détail.
2. **Divulgation progressive.** Le chiffre d'abord, le détail au clic (lien « Source ↗ », fiche client, fiche machine), les lignes brutes en dernier (`/source/...`).
3. **Organiser par workflow.** « Une visite se termine → le bon part au bureau → la facture est validée », pas « Module facturation ».
4. **L'IA est visible mais discrète.** En cyan, par des badges ✦, le journal des agents et le logo qui pulse. Jamais de chatbot.
5. **Tout est prouvable.** Chaque montant renvoie à la requête SQL ou à la pièce (n° de facture, d'intervention, de contrat).
6. **Paris + Lyon = un seul système.** Le filtre Paris / Lyon / Groupe est dans la barre du haut de chaque écran de pilotage (sauf Démo, Contrat, Pitch, Technicien).
7. **Rien n'est envoyé sans un humain.** Chaque action d'agent finit par Valider / Modifier / Ignorer.

---

## 2. Couleurs

| Jeton CSS | Valeur | Usage |
|---|---|---|
| `--ink` | `#0F172A` | Texte principal, titres, boutons principaux, élément actif du menu |
| `--ink-2` | `#1E293B` | Survol des boutons principaux |
| `--ink-3` | `#334155` | Texte de détail sous un titre (cartes d'agent, fiches) |
| `--slate` (= `--accent`) | `#3B5470` | Liens, icônes, textes secondaires forts |
| `--muted` | `#56657A` | Libellés, métadonnées |
| `--faint` | `#94A3B8` | Icônes inactives, traits de schéma |
| `--line` | `#CDD5DF` | Bordures, séparateurs |
| `--bg` | `#E0E5EB` | Fond de page (gris bleuté doux : le blanc pur fatiguait les yeux) |
| `--surface` | `#EDF0F4` | Cartes, panneaux |
| `--sunken` | `#DCE2E9` | Fond des contrôles segmentés, élément actif |
| `--ai` | `#06B6D4` | **IA uniquement** : remplissages, traits, points, bouton IA |
| `--ai-light` | `#22D3EE` | Reflets, halo, survol du bouton IA |
| `--ai-tint` | `#DDF3F7` | Fond des éléments remplis par l'IA |
| `--ai-line` | `#9EE3EF` | Bordure des éléments remplis par l'IA |
| `--ai-ink` | `#0E7490` | **Texte** cyan (le `#06B6D4` est illisible en petit sur blanc) |
| `--gain` | `#137034` | Euros gagnés ou récupérés |
| `--loss` | `#C81E1E` | Pertes, impayés, alertes critiques |
| `--pending` | `#B54708` | Statut « À valider » uniquement |
| `--loss-line`, `--gain-line`, `--pending-line` | `#EBC3C0`, `#B3DBC4`, `#EBD3A3` | Contour des badges rouge, vert et ambre |

**Adaptations par rapport à la charte de départ** : `--gain` passe de `#16A34A` à `#15803D` et le texte cyan utilise `--ai-ink`, pour tenir un contraste lisible au projecteur. `--pending` (ambre) est conservé pour le seul statut « À valider », déjà utilisé partout.

**Dégradé de marque** (`--brand-gradient`) : `linear-gradient(90deg, #0F172A 0%, #3B5470 45%, #06B6D4 100%)`. Seulement sur le logo et la barre de chargement. Jamais en fond.

**Règles**
- Thème **clair** uniquement (projection devant le jury).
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
| `PageHero`, `Empty` | `components/PageHero.tsx` | Bandeau illustré de chaque page, état vide illustré |
| `Decision` | `components/Decision.tsx` | Action d'agent : Valider / Modifier / Ignorer, brouillon, source |
| `AgentIcon`, `DueChip` | `components/AgentIcon.tsx` | Icône cyan par agent, échéance J-n |
| `Proof` | `components/Proof.tsx` | Lien « Source ↗ » qui déplie la requête SQL |
| `Money`, `Count` | `components/Flow.tsx` | Compteurs qui défilent (`@number-flow/react`) |
| Graphiques | `components/charts/*` | Barres SVG/CSS sobres, `ChartFrame` |
| `CommandPalette` | `components/CommandPalette.tsx` | Recherche Ctrl+K |

**Classes utilitaires de `globals.css`** : `.card`, `.tile`, `.metric`, `.kpi`, `.badge` (+ `.pending`, `.gain`, `.loss`, `.ai`), `.ai-badge`, `.ai-fill`, `button.ai`, `.primary`, `.segments`, `.section-head`, `.two/.three/.four`.

**Badges IA** : fond `--ai-tint`, texte `--ai-ink`, ✦ en `--ai` : « ✦ Rempli par l'IA », « ✦ Brouillon rédigé par l'agent », « ✦ Nouveau », « ✦ Agent Relances ».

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
| L'infini se construit le long de la boucle en 0,55 s, chaque point apparaît quand le tracé l'atteint, puis un point cyan parcourt la boucle | `app/loading.tsx` | Le système démarre / charge |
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
| Le logo en 8 se trace au défilement : Lyon, Paris, puis le croisement | `/histoire`, scène 1 | Deux agences, un seul système |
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
- Rendus 3D (`camion-frigorifique`, `chambre-froide`, `vitrine`, `hero-brevane`) : page Technicien, fiches machine, démo.
- **Pas de 3D temps réel** (pas de WebGL). Seul cas toléré plus tard : une carte de densité Paris + Lyon (deck.gl `HexagonLayer`), nuit → cyan, chargée à la demande, avec image fixe de secours.
- Interdit : machines 3D animées, avatars, fonds 3D décoratifs, graphiques 3D.

---

## 9. Checklist avant de rendre (17 h 30)

- [ ] Le cyan n'apparaît que sur ce que fait l'IA (`grep -rn "06B6D4\|--ai" web/` pour vérifier).
- [ ] Une seule animation forte par écran, et chacune a un sens.
- [ ] Chaque chiffre a une source cliquable.
- [ ] Le filtre Paris / Lyon / Groupe fonctionne partout.
- [ ] L'écran technicien est utilisable sur téléphone (390 px).
- [ ] `prefers-reduced-motion` est respecté.
- [ ] Lisible au projecteur (contraste, tailles).
- [ ] Aucun écran vide, aucun login, scénario de démo chargé.
- [ ] Repli si l'appel au LLM échoue (`mode: regles`).
- [ ] URL déployée testée en navigation privée sur un autre ordinateur.
