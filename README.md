# Pétrole Rush

Jeu 3D satisfaisant, jouable dans un navigateur (iPhone, Android, ordinateur) : pompe, empile, vends, ramasse les billets et ouvre les 4 zones.

- **Téléphone** : glisse le doigt pour bouger.
- **Ordinateur** : flèches, ZQSD ou souris.
- **iPhone, plein écran** : Safari > Partager > « Sur l'écran d'accueil ».

## Mise en ligne

Site statique, rien à compiler : *Settings > Pages > Deploy from a branch > `main` / `(root)`*.

En local : `python3 -m http.server`, puis http://localhost:8000.

## Fichiers

- `js/main.js` : règles, prix (`PRICE`), zones (`ZONES`), vitesses, caméra
- `js/models.js` : modèles 3D construits par le code
- `js/audio.js` : sons synthétisés
- `lib/` : three.js r180 (licence MIT)
