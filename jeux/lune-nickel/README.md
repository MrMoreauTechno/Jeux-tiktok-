# Lune Nickel

Deuxième jeu du [hub](../../README.md).

Jeu 3D de nettoyage, jouable dans un navigateur (iPhone, Android, ordinateur). On enlève la poussière de la Lune et on ramasse des objets de plus en plus lourds, de la petite vis à l'Univers, pour débloquer 147 outils, engins, robots et drones.

- **Carte** : une seule grande Lune sans bord, avec la base au centre, découpée en secteurs de 32 m. Un secteur propre donne un bonus et un relais (vente, améliorations, téléportation). Une couronne (tous les secteurs à la même distance de la base) augmente la valeur de tout.
- **Poids** : le premier objet soulève 1 g. Chaque objet suivant soulève le précédent × (1 + 0,1 × son rang) + 33 %. L'objectif est 10¹²⁶ g, et la barre avance en échelle logarithmique.
- **Station** de la base : améliorations du combi, des robots et de l'usine.
- **Robots aspirateurs** : on les pose sur un secteur, ils le finissent puis passent aux voisins. Ils se vident dans leur station, qu'on relie à la base en tirant un tapis roulant.

## Commandes

- **Téléphone**, de préférence à l'horizontale : pouce gauche pour avancer, pouce droit pour regarder, petite carte pour ouvrir la grande.
- **Ordinateur** : ZQSD ou flèches, clic pour capturer la souris et regarder, molette pour zoomer, Espace pour sauter (maintenir pour le jetpack), E/F pour les actions proposées, B pour les objets, M pour la carte.
- **iPhone, plein écran** : Safari > Partager > « Sur l'écran d'accueil ».

## Fichiers

- `js/eco.js` : objets, poids, prix, améliorations, butin et régions de la carte
- `js/world.js` : relief et poussière créés autour du joueur, contenu des secteurs, ciel
- `js/models.js` : modèles 3D construits par le code
- `js/choses.js` : butin, robots aspirateurs, stations, drones et tapis (modèles)
- `js/flotte.js` : règles des robots à poser, des tapis et des drones
- `js/rendu.js` : lueurs et finitions d'image à partir du niveau Ultra
- `js/main.js` : règles, caméra, boutique, carte, graphismes (`TIERS`)
- `js/audio.js` : sons et musique synthétisés
- `lib/` : three.js r180 (licence MIT)

Ajouter `#test` à l'adresse arrête la boucle du jeu et donne l'objet `game`, pour les tests automatiques.
