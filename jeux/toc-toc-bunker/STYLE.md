# Recette du style peint

Pour ajouter une salle, une amélioration ou une habitante sans repartir de zéro. Images faites avec Z-Image Turbo (Hugging Face), 8 étapes, shift 3.

## Lumière et couleurs

Murs froids bleu-gris, lumière chaude de lanterne ou de poêle, ombres profondes. Vue de face, un seul point de fuite, sol libre en bas.

## Une salle

Format 1280x720. Remplacer `CONTENU` :

> Interior of one underground bunker room, perfectly frontal one-point perspective, the room fills the whole image edge to edge, no people. CONTENU. Detailed semi-realistic anime background painting, rich textures, bright warm lantern light against dark cold blue concrete walls, deep shadows, visible depth, wide clear empty floor along the bottom foreground. No text, no people.

Recadrée puis réduite en 726x440, éclaircie (gamma 0,8), WebP qualité 80 : `img/salle-<metier>.webp`.

Plusieurs salles d'un coup : demander « A 3 by 2 grid of six separate game background paintings with thin black borders » en 2048x1152, puis donner les bords de chaque panneau à `grille()` dans `outils/planches.py`.

## Des habitantes

Format 1872x1248, quatre par image, bien espacées. Remplacer `LISTE` :

> Anime character lineup, high-end detailed Japanese anime illustration, detailed eyes, finely drawn hair strands, painterly soft shading, fabric folds. Four different adult women aged 30 to 40 standing side by side in a row, wide empty gaps between them, each full body from head to boots, front view, relaxed pose, arms down, long sleeves, high necklines. LISTE. Mature adult faces, kind gentle smiles, tall realistic adult proportions. Plain uniform flat light green background, no cast shadows, no text.

Toujours adultes, en tenue de travail, rien de suggestif. Pour les femmes-animaux, préciser « fully human face, only the ears and tail of a … ». Ne pas écrire « lantern » : elle apparaît dans l'image. Éviter le vert clair dans les tenues. Vêtements de travail amples, jamais moulants.

Détourées puis réduites à 460 px de haut : `img/p-<metier>-<n>.webp`, puis ajouter une ligne dans `PERSONNAGES`.

## Les améliorations

`img/o-*.webp` sont des objets détourés (tonneau, sac, caisse, lampe, poêle, bonbonnes). `PALIERS` les pose dans toute salle aux niveaux 5, 10 et 20 ; `PALIERS_PROPRES` règle une salle précise. Un nouvel objet : ajouter son contour dans `outils/objets.py`.

## Outils

    python3 outils/decoupe.py <dossier des images d'origine>
    python3 outils/objets.py img <dossier des images d'origine>

    python3 outils/planches.py <dossier des images d'origine>
    python3 outils/matieres.py <dossier des images d'origine>
    python3 outils/mineuse.py <dossier des images d'origine>

`matieres.py` tire la roche et le béton des salles peintes. `b-*.webp` sont les bustes des portraits. À chaque mise en ligne, changer le numéro `?v=` partout dans `index.html`.

Les images d'origine sont dans les fichiers du projet : `toc-toc-bunker/sources`.

Les enfants (`ENFANTS`) sont des enfants ordinaires en vêtements chauds de tous les jours, jamais modifiables par les mods.
