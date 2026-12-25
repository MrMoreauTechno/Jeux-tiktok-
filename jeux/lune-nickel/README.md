# Lune Nickel

Deuxième jeu du [hub](../../README.md).

Jeu 3D de nettoyage, jouable dans un navigateur (iPhone, Android, ordinateur) : enlève la poussière de la Lune, vends-la, achète de plus gros outils, des robots araignées et une chaîne d’usine. Les zones se suivent à l’infini.

- **Téléphone** : glisse le doigt pour avancer, un 2e doigt pour regarder autour.
- **Ordinateur** : flèches ou ZQSD, Espace pour sauter, B pour la boutique, souris pour regarder autour.
- **iPhone, plein écran** : Safari > Partager > « Sur l'écran d'accueil ».

## Fichiers

- `js/eco.js` : outils, prix, améliorations et zones générées par numéro
- `js/world.js` : relief, couche de poussière qui s'enlève, ciel
- `js/models.js` : modèles 3D construits par le code
- `js/main.js` : règles, caméra, boutique, graphismes (`TIERS`)
- `js/audio.js` : sons et musique synthétisés
- `lib/` : three.js r180 (licence MIT)

Ajouter `#test` à l'adresse arrête la boucle du jeu et donne l'objet `game`, pour les tests automatiques.
