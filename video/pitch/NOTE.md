# BRÉVANE Sentinel — Every intervention, billed. (v3)

v3 : Brévane (ce qu'ils font) → la fuite modélisée → 3 chiffres → BRÉVANE Sentinel, la V2 de Brévane → photo / voix / texte → rapport, devis, scoring, fiche, facture → app technicien, devis, validation, 6 agents, scoring → fin sur la marque et « Great. But what does it really change for Brévane? ». Captures à jour : `node capture.cjs` (serveur local sur :3200), puis `python score.py`, `node render.cjs`, `python verify.py`.

## Version précédente

La trame orange matérialise les 1 859 interventions terminées sans facture. Elle revient en vert et se rassemble pour former le potentiel annuel estimé. Le montant de 850 k€ agrège les leviers du pitch. Il ne correspond pas à la seule facturation des 1 859 interventions.

## Reproduire le film

Depuis `video/pitch/`, avec Python, NumPy, SciPy, Node, les dépendances existantes de `web/`, Edge, FFmpeg et ffprobe dans le PATH, exécuter dans cet ordre les trois commandes suivantes.

```powershell
python score.py
node render.cjs
python verify.py
```

Le rendu détermine chaque image à partir de son numéro. Playwright ouvre `index.html` dans Edge et capture le canvas 1920 × 1080. FFmpeg reçoit les 1 800 images par un tube, ajoute le son puis encode le H.264. Le script recopie le MP4 et l’affiche dans `web/public/video/`. Pour inspecter quelques instants sans exporter la vidéo, utiliser par exemple `node render.cjs preview 378 1017 1570`.

## Montage

| Temps musical | Image de départ | Séquence |
| --- | ---: | --- |
| 0 | 0 | Brévane, procédure de sauvegarde et objectif |
| 17 | 306 | Interventions, garanties, devis, impayés et appels |
| 42 | 756 | Sentinel, dictée, bon, chiffrage et validation |
| 75 | 1350 | Potentiel annuel et effectif inchangé |
| 92 | 1656 | Signature Sentinel |

La grille vient du synthétiseur. Le module Python librosa étant absent, le script de contrôle mesure la période par autocorrélation du flux spectral avec NumPy sur l’AAC décodé. La planche `review.jpg` prend une image au milieu de chaque intervalle de cinq secondes.

Les captures proviennent du dépôt. Cash affiche une indisponibilité, donc seule sa navigation est visible. Le cockpit fournit le détail des impayés. Les intitulés de l’application restent en français. Le devis de Mélanie suit le bon de Manon comme second exemple. Le curseur et les surlignages sont animés. Sources et musique dans [les crédits](../../docs/video-credits.md).
