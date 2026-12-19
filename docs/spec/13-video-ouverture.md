# 13 · Vidéo d'ouverture du pitch (Codex / Astra)

## But
Un **motion design d'exactement 60 secondes**, en **anglais**, **sans voix off** (les fondateurs parlent par-dessus en direct), avec une musique libre de droits calée sur le rythme. Il ouvre le pitch de 3 minutes devant des CEO à la finale du Kaoly Hackathon. Il doit leur faire **ressentir** le problème, puis montrer la solution qui marche. Niveau de finition : film de lancement Apple / Linear / Stripe, pas un diaporama animé.

## Histoire (5 temps)
1. **0-10 s : l'accroche.** Brévane, 150 people, refrigeration, Paris + Lyon, under court-protected safeguard. Needs +€1M/year. No hiring. No firing.
2. **10-25 s : l'argent qui fuit** (chiffres vérifiés, à reprendre tels quels de `docs/spec/02-data-contract.md` § 12) : 1,859 jobs done but never invoiced (€398k) · 158 warranty claims missed · quotes sent late lose deals · €1.9M overdue receivables · 32% of Monday-morning calls missed.
3. **25-45 s : Sentinel.** The technician speaks 30 seconds into his phone → the AI fills the report, finds the warranty, prices the invoice, prepares the quote → the office validates in one click. Montre les **vraies captures** : `docs/screens/tech-*.png`, `demo-bon-1440.png`, `cash-1440.png`, `agents-1440.png`, `cockpit-1440.png` (recadrées, dans un cadre de téléphone / navigateur, avec mouvement de caméra). 13 AI agents, human in the loop, nobody replaced.
4. **45-55 s : le résultat.** Chiffre fort : €850k/year of value found in Brévane's own data (revenue €712,860 + profit €137,338) — no new hire.
5. **55-60 s : fin.** Logo Sentinel (`web/public/icons/`, `web/app/icon.svg`) + « Every intervention, billed. » ou mieux.

## Exigences
- Charte : logo et couleurs de `DESIGN.md` / `web/app/globals.css`. Typographie propre, gros chiffres, typographie cinétique.
- 1920×1080, 30 i/s, MP4 H.264, < 25 Mo → `web/public/video/sentinel-pitch.mp4`, plus une image d'affiche `web/public/video/sentinel-pitch.jpg`.
- Musique libre de droits (licence vérifiable, citée dans `docs/video-credits.md`) ; coupes calées sur les temps (skill librosa / beat-sync).
- Utilise tes skills : motionmaxxing, cinetic, motion-design-boost, app-promo-video-remotion, beat-sync-motion-design, librosa.
- Code de la vidéo dans `video/pitch/` (Remotion ou autre). Ne touche à rien d'autre. Pas de git.
- Vérifie : regarde des images extraites toutes les 5 s (ffmpeg), durée = 60 s, son présent. Rends le chemin du MP4 et les limites.
