# Pétrole Rush

Jeu 3D satisfaisant, jouable dans un navigateur (iPhone, Android, ordinateur) : pompe, empile, vends, ramasse les billets et ouvre des zones à l’infini.

- **Téléphone** : glisse le doigt pour bouger.
- **Ordinateur** : flèches, ZQSD ou souris.
- **iPhone, plein écran** : Safari > Partager > « Sur l'écran d'accueil ».

## Mise en ligne

Site statique, rien à compiler : *Settings > Pages > Deploy from a branch > `main` / `(root)`*.

En local : `python3 -m http.server`, puis http://localhost:8000.

## Fichiers

- `js/main.js` : règles, prix (`PRICE`), labo (`LAB`), graphismes (`TIERS`), caméra
- `js/models.js` : modèles 3D construits par le code
- `js/audio.js` : sons synthétisés
- `lib/` : three.js r180 (licence MIT)
- `js/zones.js` : zones infinies générées par numéro (matières, prix, bonus, ambiances)
- `js/goo.js` : fluide au sol et vagues du lac
