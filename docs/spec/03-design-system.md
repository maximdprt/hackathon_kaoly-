# 03 · Design system Brévane OS

Référence absolue : les maquettes `brainstorm/public/visuels/*.png` (tableau-marion, fiche-client, parc-machines, boite-reception, planning-dispatch, telephone-technicien, pipeline-cash, campagnes-commerciales, journal-agents, accueil-fil-actions). L'app doit leur ressembler. En cas de doute : plus sobre.

## 1. Principes

1. **Un écran = une décision.** Chaque page répond à « qu'est-ce que je fais maintenant ? ». L'action principale est visible en 2 secondes.
2. **L'argent d'abord.** Les montants en euros sont les éléments les plus visibles de la page.
3. **La preuve à côté du chiffre.** Chaque chiffre important a un lien « source » discret.
4. **L'humain valide.** Toute action d'agent a « Valider » (principal) et « Modifier » / « Ignorer » (secondaires). Jamais d'action automatique sans bouton.
5. **Pour des gens du métier, pas des développeurs.** Vocabulaire de Brévane, phrases courtes, aucune valeur brute.

## 2. Couleurs (variables CSS dans `globals.css`, utilitaires Tailwind via `@theme`)

| Token | Valeur | Usage |
|---|---|---|
| `--bg` | `#f6f7f9` | fond de l'application |
| `--surface` | `#ffffff` | cartes, tableaux, panneaux |
| `--ink` | `#14181f` | texte principal, bouton noir |
| `--muted` | `#5b6573` | texte secondaire, libellés |
| `--line` | `#dfe3e8` | bordures, séparateurs |
| `--accent` | `#1f5f99` | liens, bouton principal, élément actif de navigation, barres de progression |
| `--accent-soft` | `#eef5fb` | fond de l'élément actif, bandeaux d'information |
| `--loss` | `#b42318` (fond `#fef3f2`) | argent perdu, retard, alerte — seulement ça |
| `--gain` | `#067647` (fond `#ecfdf3`) | argent récupéré, validé — seulement ça |
| `--pending` | `#b54708` (fond `#fffaeb`) | en attente de validation |

Interdits : dégradés, violet, néon, fond sombre, glassmorphism, ombres fortes, emojis, plus de 1 accent.

## 3. Typographie

- **IBM Plex Sans** via `next/font/google`, poids 400 / 500 / 600. Fallback `ui-sans-serif, system-ui`.
- Tailles : titre de page 28 px / 600 / interligne 1.2 ; titre de section 18 px / 600 ; texte 15 px / 400 / 1.5 ; libellés et tableaux 14 px ; petits textes 13 px ; grands chiffres KPI 36-44 px / 600.
- `font-variant-numeric: tabular-nums` sur tous les chiffres et montants.
- Formats : `Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })` → `59 266,93 €` ; gros montants `1,95 M€`, `549 k€` ; dates `19/10/2026` ou `lundi 30 novembre 2026` ; pourcentages `68,9 %` (espace insécable avant %).

## 4. Mise en page

- **Barre latérale** fixe 240 px, fond blanc, bordure droite. En haut, logo texte « Brévane **OS** » (OS en accent). Navigation : icône Lucide 18 px + libellé 15 px, hauteur 40 px, élément actif fond `--accent-soft` + texte accent. En bas : avatar rond initiale + nom + rôle (« Marion · PDG »), sélecteur de rôle de démo (Marion, Bureau, Technicien).
- **Barre du haut** 64 px : champ de recherche (« Rechercher… » + badge `Ctrl K`), filtre segmenté **Paris | Lyon | Groupe** (actif = fond accent, texte blanc), date de référence à droite (« Données au 1er décembre 2026 »).
- Contenu : largeur max 1280 px, marges 32 px, grille de 8 px, espacement entre sections 32 px, entre cartes 16 px.
- Cartes : fond blanc, bordure 1 px `--line`, rayon 8 px, padding 20-24 px, pas d'ombre (ou `0 1px 2px rgb(0 0 0 / .04)`).
- Tableaux : en-tête fond `--accent-soft`, lignes 44 px, séparateurs 1 px, montants alignés à droite, ligne survolée fond `#fafbfc`, clic = ouvre le détail.
- Responsive : 1440 / 1020 / 768 / 390 px, aucun défilement horizontal. Sous 1020 px la barre latérale devient un menu repliable. `/technicien` est conçu d'abord pour 390 px.

## 5. Composants (dans `web/components/`)

- `Kpi` : libellé (13 px muted), valeur (36 px), sous-texte, couleur sémantique optionnelle (loss/gain), lien `source`.
- `MoneyTag` : montant formaté, variante loss/gain/neutral.
- `StatusBadge` : badge arrondi 6 px, 12-13 px, couleurs selon statut (en attente = pending, validée = gain, ignorée = muted, en retard = loss).
- `SiteBadge` : « Paris » / « Lyon ».
- `ActionCard` (le cœur du produit) : en-tête agent (icône + « Agent Facturation »), titre (phrase), client + site, montant à droite, détail (pourquoi, 1-2 lignes), échéance éventuelle (« J-12 »), lien source, boutons **Valider** (accent plein), **Modifier** (contour), **Ignorer** (texte). Après validation : la carte passe en vert « Validé par Marion à 14:32 », l'animation est courte (150-200 ms, ease-out), sans confetti.
- `SourceLink` : « source ↗ » 13 px accent, ouvre `/source/[table]/[id]` ou un panneau latéral avec la requête et les lignes.
- `ScoreRing` : anneau 0-100 avec la valeur au centre, et la liste des critères qui le composent.
- `DataTable` : tri, pagination côté serveur (50 lignes), état vide.
- `CommandPalette` (Ctrl+K / Cmd+K) : recherche globale, résultats groupés (Clients, Factures, Machines, Interventions), navigation clavier.
- `SiteFilter` : segmenté, met à jour `?site=` dans l'URL.
- `EmptyState`, `Skeleton`, `ErrorState` : une phrase claire, pas d'illustration.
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
