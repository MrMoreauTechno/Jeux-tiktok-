# Toc Toc Bunker

Jeu de survie et de gestion en 2D, vu en coupe. On sonne à la porte, on accueille une habitante, elle ouvre sa salle.

- `js/data.js` : produits, métiers, peuples, caractères, duos de salles, plans, objectifs
- `js/jeu.js` : les règles, sans affichage (production, visiteuses, familles, événements, absence, sauvegarde)
- `js/perso.js` : dessin des personnages en vectoriel
- `js/salles.js` : décor des salles
- `js/scene.js` : caméra, déplacements, bulles, gestes
- `js/main.js` : panneaux et boutons
- `js/icones.js`, `js/audio.js` : icônes SVG et sons

Règles d'écriture : les habitantes arrivent toujours adultes par la porte. Les enfants vivent dans une liste à part et ne participent à aucune histoire de couple, même une fois grands. Rien de sexuel ni de suggestif.

Sauvegarde : `localStorage`, clé `toc-toc-bunker-1`. Ajouter `#test` à l'adresse donne accès à l'état dans la console (`TTB`).

Police : Baloo 2, licence OFL (`lib/baloo-2-LICENSE.txt`).

Mods (ordinateur) : Menu, puis Mods. Le joueur remplace l'image du héros et des habitantes adultes ; tout reste dans son navigateur (`js/mods.js`).
