// Liste des jeux du hub. Pour ajouter un jeu : mets-le dans jeux/<dossier>/ et ajoute un bloc ici.
//   dossier : nom du dossier dans jeux/ (il contient index.html, affiche-portrait.jpg et affiche-paysage.jpg)
//   nom, texte : ce qui s'affiche sur la carte
//   decrit : ce que montre l'affiche, pour les lecteurs d'écran
//   progres (facultatif) : renvoie où en est la partie, ou '' si le joueur n'a pas commencé
const JEUX = [
  {
    dossier: 'petrole-rush',
    nom: 'Pétrole Rush',
    texte: 'Pompe, empile, vends et ramasse des montagnes de billets.',
    decrit: 'Un ouvrier porte une pile géante de billets à côté d’un lac de pétrole, de bidons rouges et d’une foule de clients',
    progres() {
      const partie = JSON.parse(localStorage.getItem('petrole-rush-1'));
      return partie && partie.k > 0 ? `Zone ${partie.k + 1}` : '';
    },
  },
  {
    dossier: 'lune-nickel',
    nom: 'Lune Nickel',
    texte: 'Nettoie la Lune et ramasse tout, de la petite vis à l’Univers.',
    decrit: 'Un astronaute pousse un grand balai dans la poussière de la Lune, entouré de robots araignées, avec la Terre dans le ciel',
    progres() {
      const partie = JSON.parse(localStorage.getItem('lune-nickel-1'));
      return !partie || partie.time < 5 ? '' : partie.done ? `${partie.done} secteur${partie.done > 1 ? 's' : ''} propre${partie.done > 1 ? 's' : ''}` : 'Partie en cours';
    },
  },
  {
    dossier: 'toc-toc-bunker',
    nom: 'Toc Toc Bunker',
    texte: 'On sonne : ouvre, et agrandis ton bunker salle par salle.',
    decrit: 'Un bunker vu en coupe, avec sa serre et son fournil, et devant, trois habitantes souriantes en tenue de travail',
    progres() {
      const partie = JSON.parse(localStorage.getItem('toc-toc-bunker-1'));
      return partie && partie.t > 5 ? `Jour ${partie.jour}` : '';
    },
  },
];
