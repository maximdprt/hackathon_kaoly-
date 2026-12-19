# 11 · Pivot : Sentinel devient une application (19/12, 15:10 → 16:00)

## Décision du fondateur
- Un technicien n'a **jamais de PC** : le produit principal est **l'application mobile du technicien** (`/m`). Elle doit être un vrai support de travail, utilisable d'une main, dans un camion, en plein soleil.
- Le **web reste l'espace Admin** (patron, data analysts) : les rendements chiffrés de Sentinel, des KPI essentiels, puis le détail si on veut creuser.
- Ce qui ne va pas : **les couleurs**. Le reste est bien (logo, chargements, features) → on garde les features, on change la palette et on recentre la structure.

## Ce que le jury attend (rappel court)
Démo live sur vraies données (35) · valeur business pour des salariés non techniques sous zéro embauche (30) · créativité, réinventer l'entreprise (25) · orchestration IA (10). Persona imposé : le technicien français, pas d'ordi, dans son camion. Pitch = vendre à Marion avec une offre chiffrée.

## Architecture cible
**App technicien (`/m/tech/[id]`)**, onglets en bas :
1. **Aujourd'hui** : ma prochaine intervention en grand (client, adresse → Maps, créneau, machine, contrat, alerte panne répétée, pièce attendue), bouton **« Écouter mon brief »**, puis le reste de la journée.
2. **Bon** (bouton central) : dicter / écrire / photo → bon rempli par l'IA, score, garantie, facture, compte rendu client, « Envoyer au bureau ». Lien de suivi à partager au client.
3. **Pièces** : ce qu'il y a dans mon camion, les pièces qui me manquent pour mes interventions, où les trouver (magasin, collègue).
4. **Clients** : recherche, fiche courte (machines, contrat, historique).
5. **Moi** : mes bons de la semaine, mon score moyen, mes heures rendues.

**App admin (`/m/admin`)** : Impact (4 KPI), À valider, Clients.

**Web Admin (PC)** : navigation réduite à l'essentiel : **Impact** (accueil), **Décisions** (journal des agents), **Clients** (liste + carte), **Argent** (cash + devis + commercial regroupés), **Atelier**, puis « Présenter » (démo, offre, contrat, pitch, histoire). Le lien Technicien ouvre l'app.

## Palette
Nouvelle palette à définir (agent palette) : lisible en extérieur (contraste AA minimum, AAA pour le texte du technicien), crédible pour un métier technique, pas de dégradés, pas de violet, cyan réservé à l'IA conservé ou remplacé par une couleur IA unique. Tout passe par les jetons de `globals.css` : changer les jetons doit changer toute l'app et tout le web.

## Règles
Zéro chiffre en dur, vraies données, français, aucune feature supprimée (on déplace ou on replie), pas de commit ni de déploiement (Claude le fait), vérifie sur http://localhost:3200 (Chrome, iframe 390 px pour le mobile), `npx tsc --noEmit -p .` propre. 40 minutes maximum.
