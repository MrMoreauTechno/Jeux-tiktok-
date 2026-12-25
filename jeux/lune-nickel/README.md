# Lune Nickel

Deuxième jeu du [hub](../../README.md).

Jeu 3D de nettoyage, jouable dans un navigateur (iPhone, Android, ordinateur) : enlève la poussière de la Lune, vends-la, achète de plus gros outils, des robots araignées et une chaîne d’usine.

La Lune est une seule grande carte sans bord, avec la base au centre. Elle est découpée en secteurs de 32 m : un secteur propre donne un bonus et un relais où vendre et se téléporter. Une couronne (tous les secteurs à la même distance de la base) augmente la valeur de tout. Plus on va loin, plus la poussière est riche.

- **Téléphone**, de préférence à l'horizontale : pouce gauche pour avancer, pouce droit pour regarder, petite carte pour ouvrir la grande.
- **Ordinateur** : flèches ou ZQSD, Espace pour sauter (maintenir pour le jetpack), B pour la boutique, M pour la carte, souris pour regarder autour.
- **iPhone, plein écran** : Safari > Partager > « Sur l'écran d'accueil ».

## Fichiers

- `js/eco.js` : outils, prix, améliorations, bonus et régions de la carte
- `js/world.js` : relief et poussière créés autour du joueur, contenu des secteurs, ciel
- `js/models.js` : modèles 3D construits par le code
- `js/main.js` : règles, caméra, boutique, carte, graphismes (`TIERS`)
- `js/audio.js` : sons et musique synthétisés
- `lib/` : three.js r180 (licence MIT)

Ajouter `#test` à l'adresse arrête la boucle du jeu et donne l'objet `game`, pour les tests automatiques.
