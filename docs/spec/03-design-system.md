# 03 · Design system Sentinel (ex-Brévane OS)

> **Spec de départ, adaptée le 19/12/2026.** La référence à jour est [`DESIGN.md`](../../DESIGN.md) : en cas d'écart, c'est elle qui fait foi. Ce document garde les principes, la typographie, la langue et l'accessibilité, toujours valables ; les couleurs, la barre latérale et les composants ci-dessous ont été mis à jour pour correspondre à l'app.

Référence absolue : les maquettes `brainstorm/public/visuels/*.png` (tableau-marion, fiche-client, parc-machines, boite-reception, planning-dispatch, telephone-technicien, pipeline-cash, campagnes-commerciales, journal-agents, accueil-fil-actions). L'app doit leur ressembler. En cas de doute : plus sobre.

## 1. Principes

1. **Un écran = une décision.** Chaque page répond à « qu'est-ce que je fais maintenant ? ». L'action principale est visible en 2 secondes.
2. **L'argent d'abord.** Les montants en euros sont les éléments les plus visibles de la page.
3. **La preuve à côté du chiffre.** Chaque chiffre important a un lien « source » discret.
4. **L'humain valide.** Toute action d'agent a « Valider » (principal) et « Modifier » / « Ignorer » (secondaires). Jamais d'action automatique sans bouton.
5. **Pour des gens du métier, pas des développeurs.** Vocabulaire de Brévane, phrases courtes, aucune valeur brute.

## 2. Couleurs (variables CSS dans `globals.css`, utilitaires Tailwind via `@theme`)

Valeurs actuelles (détail, contrastes et historique dans `DESIGN.md` § 2) :

| Token | Valeur | Usage |
|---|---|---|
| `--bg` | `#E0E5EB` | fond de l'application (gris bleuté doux, jamais de blanc pur) |
| `--surface` | `#EDF0F4` | cartes, tableaux, panneaux, barre latérale |
| `--ink` | `#0F172A` | texte principal, bouton principal (nuit) |
| `--muted` | `#56657A` | texte secondaire, libellés |
| `--line` | `#CDD5DF` | bordures, séparateurs |
| `--accent` (= `--slate`) | `#3B5470` | liens, icônes, élément actif de navigation |
| `--accent-soft` | `#DFE5EC` | survol, bandeaux d'information |
| `--ai` / `--ai-ink` | `#06B6D4` / `#0E7490` | **seulement** ce que fait l'IA (icônes d'agent, ✦, brouillons, micro) |
| `--loss` | `#C81E1E` (fond `#F6E3E3`) | argent perdu, retard, alerte — seulement ça |
| `--gain` | `#137034` (fond `#E1F1E6`) | argent récupéré, validé — seulement ça |
| `--pending` | `#B54708` (fond `#F5EBD3`) | en attente de validation |

L'ancien accent bleu `#1f5f99` et le fond blanc ont été abandonnés : l'action principale est en nuit, le cyan est réservé à l'IA.

Interdits : violet, néon, fond sombre, glassmorphism, ombres fortes, emojis, couleur en dur hors jetons. Seul dégradé autorisé : `--brand-gradient` (nuit → cyan), sur le logo et la barre de chargement.

## 3. Typographie

- **IBM Plex Sans** via `next/font/google`, poids 400 / 500 / 600. Fallback `ui-sans-serif, system-ui`.
- Tailles : titre de page 28 px / 600 / interligne 1.2 ; titre de section 18 px / 600 ; texte 15 px / 400 / 1.5 ; libellés et tableaux 14 px ; petits textes 13 px ; grands chiffres KPI 36-44 px / 600.
- `font-variant-numeric: tabular-nums` sur tous les chiffres et montants.
- Formats : `Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })` → `59 266,93 €` ; gros montants `1,95 M€`, `549 k€` ; dates `19/10/2026` ou `lundi 30 novembre 2026` ; pourcentages `68,9 %` (espace insécable avant %).

## 4. Mise en page

- **Barre latérale** fixe 248 px, fond `--surface`, bordure droite. En haut, le logo Sentinel (version 2, `components/Logo.tsx`). Navigation : icône Lucide 18 px + libellé 15 px, hauteur 40 px, élément actif fond `--accent-soft` + texte accent. En bas : avatar rond initiale + nom + rôle (« Marion · PDG »), sélecteur de rôle de démo (Marion, Bureau, Technicien).
- **Barre du haut** 64 px : champ de recherche (« Rechercher… » + badge `Ctrl K`), filtre segmenté **Paris | Lyon | Groupe** (actif = fond nuit, texte clair, logo qui allume la boucle du site), date de référence à droite (« Données au 1er décembre 2026 »).
- Contenu : largeur max 1280 px, marges 32 px, grille de 8 px, espacement entre sections 32 px, entre cartes 16 px.
- Cartes : fond `--surface`, bordure 1 px `--line`, rayon 8 px, padding 20-24 px, pas d'ombre (ou `0 1px 2px rgb(0 0 0 / .04)`).
- Tableaux : en-tête fond `--accent-soft`, lignes 44 px, séparateurs 1 px, montants alignés à droite, ligne survolée fond `--subtle`, clic = ouvre le détail.
- Responsive : 1440 / 1020 / 768 / 390 px, aucun défilement horizontal. Sous 1020 px la barre latérale devient un menu repliable. `/technicien` est conçu d'abord pour 390 px.

## 5. Composants (dans `web/components/`)

- `Kpi` : libellé (13 px muted), valeur (36 px), sous-texte, couleur sémantique optionnelle (loss/gain), lien `source`.
- `MoneyTag` : montant formaté, variante loss/gain/neutral.
- `StatusBadge` : badge arrondi 6 px, 12-13 px, couleurs selon statut (en attente = pending, validée = gain, ignorée = muted, en retard = loss).
- `SiteBadge` : « Paris » / « Lyon ».
- `ActionCard` (le cœur du produit) : en-tête agent (icône + « Agent Facturation »), titre (phrase), client + site, montant à droite, détail (pourquoi, 1-2 lignes), échéance éventuelle (« J-12 »), lien source, boutons **Valider** (accent plein), **Modifier** (contour), **Ignorer** (texte). Après validation : la carte passe en vert (`--gain-soft`) « Validé par Marion à 14:32 », l'animation est courte (150-200 ms, ease-out), sans confetti.
- `SourceLink` : « source ↗ » 13 px accent, ouvre `/source/[table]/[id]` ou un panneau latéral avec la requête et les lignes.
- `ScoreRing` : anneau 0-100 avec la valeur au centre, et la liste des critères qui le composent.
- `DataTable` : tri, pagination côté serveur (50 lignes), état vide.
- `CommandPalette` (Ctrl+K / Cmd+K) : recherche globale, résultats groupés (Clients, Factures, Machines, Interventions), navigation clavier.
- `SiteFilter` : segmenté, met à jour `?site=` dans l'URL.
- `EmptyState`, `Skeleton`, `ErrorState` : une phrase claire et une action ; l'état vide porte l'illustration 2.5D du module (`Empty` de `PageHero.tsx`).
- `PhoneFrame` (pour /technicien en bureau) : cadre de téléphone 390 × 844 centré, fond `--bg`.

## 6. Langue et textes

- 100 % français, tutoiement côté technicien (« Dicte ton bon »), vouvoiement côté bureau et direction (« 3 décisions attendent votre accord »).
- Jamais à l'écran : `idf`, `lyon` (→ Paris, Lyon), `piece_a_commander` (→ Pièce à commander), `depannage` (→ Dépannage), `controle_etancheite` (→ Contrôle d'étanchéité), `null`, `undefined`, `NaN`, ids techniques nus sans libellé.
- Noms d'agents : Agent Facturation, Agent Garanties, Agent Relances, Agent Renouvellements, Agent Radar, Agent F-gas, Agent Bon vocal.
- Boutons : verbes à l'infinitif (« Valider », « Envoyer la relance », « Créer la facture »).

## 7. Interaction et accessibilité

- Focus visible (anneau 2 px accent), contrastes AA, cibles ≥ 44 px (≥ 48 px sur /technicien).
- Transitions 150-200 ms sur couleur/opacité uniquement, `prefers-reduced-motion` respecté.
- Pas de modale bloquante pour une action simple : préférer un panneau latéral.
- Aucun bouton mort : si une fonction n'existe pas, le bouton n'est pas affiché.
