# 10 · Passe « concision » (19/12, 15:20 → 16:30 max)

Retour du fondateur : « dans chaque onglet il y a trop d'infos quand on scrolle, trop de trucs à regarder. Moins de choses, plus de filtres, plus friendly. Reste concis avec les KPIs importants. »

## Règles pour chaque page
1. **Au-dessus de la ligne de flottaison (1440×900)** : le titre, **3 à 4 KPI maximum** (les plus importants pour la décision de la page), puis **une seule liste ou un seul tableau principal**. Rien d'autre.
2. **Filtres** : une barre de filtres compacte au-dessus de la liste principale (pastilles ou menus : site déjà global, statut, agent, période, tri, recherche). Filtres dans l'URL (`?`), Server Components, pas de bouton mort.
3. **Le reste est replié** : graphiques secondaires, explications, tableaux annexes → onglets, `<details>` « Voir le détail », ou panneau latéral. Une page ne doit pas dépasser ~2 hauteurs d'écran à l'ouverture.
4. **Textes courts** : une phrase de sous-titre max ; supprime les paragraphes explicatifs (garde-les en infobulle ou dans « Voir le détail »). Libellés ≤ 4 mots.
5. **Listes** : 10 lignes par défaut + « Voir plus » ou pagination ; lignes cliquables vers la fiche ; colonnes essentielles seulement (≤ 6), le reste dans la fiche.
6. **Ne supprime aucune donnée ni fonctionnalité** : on replie, on ne détruit pas. Chiffres et requêtes inchangés, liens source conservés (dans le détail si besoin), étiquettes Prouvé/Mesuré/Simulé conservées sur les KPI.
7. **Charte** : `DESIGN.md` (Corentin) fait foi : couleurs, logo, typo, cyan réservé à l'IA. N'édite **pas** `web/app/globals.css` ni `web/components/Shell.tsx` (Corentin) : styles dans des modules CSS ou classes Tailwind de tes fichiers.
8. Vérifie chaque page sur http://localhost:3200 (Chrome, nouvel onglet ; mobile via iframe 390 px si la fenêtre ne se réduit pas), `npx tsc --noEmit -p .` propre. Pas de commit, pas de déploiement. Rapport : par page, avant → après (nombre de blocs visibles à l'ouverture), captures.
