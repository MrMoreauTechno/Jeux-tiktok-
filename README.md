# Hub de jeux

Une page d'accueil pour choisir un jeu, sur téléphone ou ordinateur. Site statique, rien à compiler.

## Jeux

- [Pétrole Rush](jeux/petrole-rush/README.md)
- [Lune Nickel](jeux/lune-nickel/README.md)
- [Toc Toc Bunker](jeux/toc-toc-bunker/README.md)

## Mise en ligne

*Settings > Pages > Deploy from a branch > `main` / `(root)`*.

En local : `python3 -m http.server`, puis http://localhost:8000.

## Ajouter un jeu

1. Crée `jeux/<dossier>/` avec le jeu (`index.html`) et ses affiches : `affiche-portrait.jpg` (1000 × 1360) et `affiche-paysage.jpg` (1600 × 996).
2. Ajoute un bloc dans `jeux.js`.
3. Dans le jeu, mets un lien vers `../../index.html` pour revenir au hub.
4. Donne aux sauvegardes `localStorage` un nom propre au jeu : tous les jeux partagent le même stockage.

## Fichiers

- `index.html` : le hub
- `jeux.js` : la liste des jeux
- `icone.svg`, `icone-180.png`, `icone-512.png`, `manifest.json` : icône et ajout à l'écran d'accueil
