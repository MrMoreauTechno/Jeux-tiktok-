// Tout le contenu du jeu : produits, métiers, espèces, caractères, combinaisons.
export const PRODUITS = { // prix de vente ; repas = nombre de repas que donne une unité
  eau: { nom: 'eau', prix: 1 },
  ble: { nom: 'blé', prix: 2, repas: 1 },
  pain: { nom: 'pain', prix: 8, repas: 3 },
  ferraille: { nom: 'ferraille', prix: 4 },
  lait: { nom: 'lait', prix: 7, repas: 2 },
  outil: { nom: 'outils', prix: 18 },
  herbe: { nom: 'herbes', prix: 8 },
  plat: { nom: 'plats chauds', prix: 26, repas: 6 },
  tissu: { nom: 'tissu', prix: 20 },
  remede: { nom: 'remèdes', prix: 34 },
  batterie: { nom: 'batteries', prix: 28 },
  miel: { nom: 'miel', prix: 16, repas: 3 },
  gateau: { nom: 'gâteaux', prix: 44, repas: 5 },
  relique: { nom: 'reliques', prix: 60 },
  robot: { nom: 'robots', prix: 150 },
  elixir: { nom: 'élixirs', prix: 130 },
};

// palier : nombre d'habitantes à partir duquel le métier peut sonner à la porte
export const METIERS = {
  heros: { nom: 'survivant', salle: 'Salle de vie', sort: { eau: 2 }, duree: 12, palier: 0 },
  agricultrice: { nom: 'agricultrice', salle: 'Serre à blé', sort: { ble: 2 }, duree: 7, palier: 0, phrases: ['Sous les lampes, le blé pousse deux fois plus vite.', 'J’ai gardé ces graines dans ma poche pendant tout le voyage.'] },
  boulangere: { nom: 'boulangère', salle: 'Fournil', entre: { ble: 2 }, sort: { pain: 1 }, duree: 9, palier: 1, phrases: ['L’odeur du pain chaud, ça remonte le moral de tout le monde.', 'Mon levain a survécu à la fin du monde. Il a plus de caractère que moi.'] },
  mineuse: { nom: 'mineuse', salle: 'Galerie', sort: { ferraille: 2 }, duree: 10, palier: 2, phrases: ['J’entends quelque chose de creux derrière ce mur…', 'Chaque pelletée est une surprise.'] },
  puisatiere: { nom: 'puisatière', salle: 'Citerne', sort: { eau: 5 }, duree: 10, palier: 2, phrases: ['L’eau de la nappe est plus vieille que nous tous.', 'Pas une goutte perdue, c’est ma règle.'] },
  eleveuse: { nom: 'éleveuse', salle: 'Étable', entre: { ble: 1 }, sort: { lait: 1 }, duree: 9, palier: 3, phrases: ['La vache s’appelle Capitaine. Elle répond au garde-à-vous.', 'Les poules ont encore ouvert la barrière.'] },
  mecano: { nom: 'mécano', salle: 'Atelier', entre: { ferraille: 2 }, sort: { outil: 1 }, duree: 13, palier: 4, phrases: ['Donne-moi une clé de douze et dix minutes.', 'Ce bruit-là, c’est normal. Celui-là, non.'] },
  herboriste: { nom: 'herboriste', salle: 'Jardin d’herbes', sort: { herbe: 1 }, duree: 10, palier: 5, phrases: ['Celle-ci soigne la toux. Celle-là, on n’y touche pas.', 'Les plantes poussent mieux quand on leur parle.'] },
  cuisiniere: { nom: 'cuisinière', salle: 'Cuisine', entre: { pain: 1, eau: 1 }, sort: { plat: 1 }, duree: 13, palier: 5, phrases: ['Goûte. Non, goûte encore.', 'Avec trois ingrédients, je te fais un festin.'] },
  electricienne: { nom: 'électricienne', salle: 'Centrale', entre: { ferraille: 1, eau: 2 }, sort: { batterie: 1 }, duree: 14, palier: 6, phrases: ['Si la lumière clignote, ne panique pas. Appelle-moi, puis panique.', 'J’ai refait tout le câblage pendant la nuit.'] },
  gardienne: { nom: 'gardienne', salle: 'Poste de garde', defense: 12, duree: 10, palier: 6, phrases: ['Personne ne passe cette porte sans que je le sache.', 'Dormez tranquilles. Je veille.'] },
  couturiere: { nom: 'couturière', salle: 'Atelier de couture', entre: { ble: 3 }, sort: { tissu: 1 }, duree: 14, palier: 7, phrases: ['La paille tressée, c’est plus solide qu’on croit.', 'Ta veste a encore craqué ? Donne.'] },
  medecin: { nom: 'médecin', salle: 'Infirmerie', entre: { herbe: 2, eau: 1 }, sort: { remede: 1 }, duree: 15, palier: 8, phrases: ['Repos, eau, et on arrête de sauter dans l’ascenseur.', 'Tout le monde est en bonne santé. J’aime ces journées-là.'] },
  apicultrice: { nom: 'apicultrice', salle: 'Ruches', sort: { miel: 1 }, duree: 14, palier: 9, phrases: ['Bouge doucement et elles t’ignorent.', 'La reine est de bonne humeur aujourd’hui.'] },
  musicienne: { nom: 'musicienne', salle: 'Petite scène', moral: .1, duree: 10, palier: 9, phrases: ['Ici, l’acoustique est meilleure que dans un théâtre.', 'J’ai écrit un morceau sur la sonnette de la porte.'] },
  patissiere: { nom: 'pâtissière', salle: 'Pâtisserie', entre: { lait: 2, ble: 2 }, sort: { gateau: 1 }, duree: 16, palier: 10, phrases: ['Un gâteau raté reste un gâteau.', 'J’ai compté : on fête quelque chose tous les trois jours.'] },
  exploratrice: { nom: 'exploratrice', salle: 'Salle des cartes', entre: { pain: 1 }, sort: { relique: 1 }, duree: 26, palier: 11, phrases: ['À trois jours de marche, il y a une ville entière sous le sable.', 'Je ramène toujours plus de questions que d’objets.'] },
  bibliothecaire: { nom: 'bibliothécaire', salle: 'Bibliothèque', remise: .06, duree: 10, palier: 12, phrases: ['Chut. Sauf si c’est pour me demander un livre.', 'Tout ce qu’il faut savoir pour reconstruire est sur cette étagère.'] },
  roboticienne: { nom: 'roboticienne', salle: 'Labo de robots', entre: { outil: 2, batterie: 1 }, sort: { robot: 1 }, duree: 24, palier: 14, phrases: ['Il n’est pas dangereux. Enfin, plus maintenant.', 'Celui-ci sait plier les draps. Presque.'] },
  astronome: { nom: 'astronome', salle: 'Observatoire', chance: .5, duree: 10, palier: 15, phrases: ['Cette étoile n’était pas là hier soir.', 'Quelqu’un, là-haut, nous répond.'] },
  alchimiste: { nom: 'alchimiste', salle: 'Laboratoire d’alchimie', entre: { remede: 1, miel: 1 }, sort: { elixir: 1 }, duree: 22, palier: 16, phrases: ['Si ça devient violet, recule de trois pas.', 'La recette dit « remuer jusqu’à demain ».'] },
};

export const RARETES = [
  { nom: 'Commune', bonus: 1, poids: 62, couleur: '#8fa3b8' },
  { nom: 'Rare', bonus: 1.25, poids: 26, couleur: '#3f9be8' },
  { nom: 'Épique', bonus: 1.6, poids: 10, couleur: '#a35be8' },
  { nom: 'Légendaire', bonus: 2.2, poids: 2, couleur: '#f2a51e' },
];

// ages : fourchette d'âge, toujours adulte (24 ans minimum) ; rarete : la plus basse possible
const HUMAIN = ['#ffdcc2', '#ffe6d4', '#f2c39c', '#d99f72', '#a86b43', '#7a4a2e', '#5f3a26'];
const NATUREL = ['#1f1a24', '#3b2418', '#6b3a22', '#9a5a2c', '#d8a24e', '#f0d08a', '#b5442c', '#8d8a94'];
export const ESPECES = {
  humaine: { nom: 'Humaine', rarete: 0, poids: 30, ages: [24, 62], peaux: HUMAIN, poils: NATUREL, noms: ['Camille', 'Inès', 'Aya', 'Léonie', 'Fatou', 'Margaux', 'Naïma', 'Sakura', 'Élise', 'Rosa', 'Mei', 'Awa', 'Clara', 'Yuki', 'Solène', 'Imane', 'Olga', 'Dalia'], phrases: ['Avant, j’avais un balcon et trois plantes. Je recommence petit.', 'On m’avait dit qu’il n’y avait plus personne par ici.'] },
  chatte: { nom: 'Femme-chat', rarete: 0, poids: 12, ages: [25, 48], peaux: HUMAIN, poils: ['#f0a13a', '#3a3440', '#e8dccb', '#9a8f98', '#b06a3a'], noms: ['Mina', 'Tigra', 'Nekoya', 'Saphir', 'Cannelle', 'Ombeline'], phrases: ['Je dors seize heures par jour. Le reste du temps, je suis redoutable.', 'J’ai fait tomber un verre. C’était pour vérifier la gravité.'] },
  renarde: { nom: 'Femme-renard', rarete: 0, poids: 11, ages: [25, 50], peaux: HUMAIN.slice(0, 5), poils: ['#e2632f', '#c9502a', '#f1f0f4', '#4a3a40'], noms: ['Kitsuya', 'Rousseline', 'Vulpina', 'Ember', 'Akane', 'Goupilde'], phrases: ['Je connais quarante chemins jusqu’à ta porte. Tu devrais en boucher trente-neuf.', 'Je ne triche pas. J’optimise.'] },
  louve: { nom: 'Femme-loup', rarete: 0, poids: 10, ages: [26, 52], peaux: HUMAIN, poils: ['#8d93a8', '#4b4f60', '#d8dce8', '#6b5444'], noms: ['Lupa', 'Fenra', 'Isengrine', 'Volga', 'Ysolde', 'Garance'], phrases: ['La meute, c’est ceux avec qui on partage le repas.', 'J’ai senti le pain à deux kilomètres.'] },
  lapine: { nom: 'Femme-lapin', rarete: 0, poids: 10, ages: [25, 46], peaux: HUMAIN, poils: ['#f4e6dc', '#c9a27c', '#8a7468', '#ffffff'], noms: ['Lièvrine', 'Usagi', 'Praline', 'Noisette', 'Séraphie', 'Clémentine'], phrases: ['Creuser, c’est de famille.', 'J’entends la pluie une heure avant tout le monde.'] },
  elfe: { nom: 'Elfe', rarete: 1, poids: 10, ages: [140, 620], peaux: ['#ffe8d6', '#f2d2b4', '#c99a72', '#cfc4e8'], poils: ['#f2d27a', '#dfe8f5', '#7fae6a', '#b78ad8'], noms: ['Aelwen', 'Sylmaril', 'Eliandre', 'Nymeria', 'Thalassë', 'Orlaith'], phrases: ['J’ai déjà connu deux fins du monde. Celle-ci a de meilleurs biscuits.', 'La forêt repoussera. Elle est patiente, moi aussi.'] },
  alienne: { nom: 'Alienne', rarete: 1, poids: 11, ages: [80, 340], peaux: ['#9fe3a8', '#a9b8ff', '#f0a8d8', '#8fe0dc'], poils: ['#5ad1c0', '#ff8fc8', '#7a6bff', '#f5f27a'], noms: ['Zyx’ra', 'Oolima', 'Vexia', 'Nibula', 'Qorinne', 'Xanthé'], phrases: ['Mon vaisseau est tombé en panne. Votre planète aussi, visiblement.', 'Chez nous, une porte qui sonne est une demande d’amitié officielle.'] },
  ondine: { nom: 'Ondine', rarete: 1, poids: 8, ages: [60, 280], peaux: ['#a8dcf0', '#bfe8dc', '#c4d0ff'], poils: ['#3f7fd8', '#2fa7a0', '#7a5ad0'], noms: ['Maréa', 'Coraline', 'Naïade', 'Ondélia', 'Perle', 'Thétys'], phrases: ['L’air est sec, ici. Je peux loger près de la citerne ?', 'La mer se souvient de tout.'] },
  abeille: { nom: 'Femme-abeille', rarete: 1, poids: 7, ages: [25, 44], peaux: HUMAIN, poils: ['#3a2a20', '#f2b632', '#5a3a1a'], noms: ['Mellie', 'Honorine', 'Apia', 'Cirella', 'Ambrette'], phrases: ['Une ruche, c’est juste un bunker avec du miel.', 'Je te danse le chemin, c’est plus clair que d’expliquer.'] },
  oiseau: { nom: 'Femme-oiseau', rarete: 1, poids: 8, ages: [25, 55], peaux: HUMAIN, poils: ['#4a7fd0', '#d8572f', '#3a8a6a', '#e8e4ee'], noms: ['Hirondine', 'Colombe', 'Paloma', 'Mésange', 'Avia', 'Huppette'], phrases: ['Vu d’en haut, il reste plus de vert qu’on ne croit.', 'Vivre sous terre, pour moi, c’est un vrai geste d’amitié.'] },
  plante: { nom: 'Dryade', rarete: 1, poids: 8, ages: [90, 700], peaux: ['#d7ecb0', '#b9dba0', '#e6d9a8'], poils: ['#5fa850', '#3f7f58', '#c9743a', '#d86a9a'], noms: ['Sylvestre', 'Fougère', 'Églantine', 'Linnéa', 'Mousseline', 'Verveine'], phrases: ['Un peu de lumière, un peu d’eau, et je ne demande rien d’autre.', 'Tes murs manquent de racines.'] },
  androide: { nom: 'Androïde', rarete: 2, poids: 10, ages: [30, 120], peaux: ['#eef2fa', '#d9e2f2', '#f4dcd0', '#8f98b0'], poils: ['#8fb8ff', '#ff7fae', '#5b6478', '#e8ecf6'], noms: ['Unité Iris', 'Ada-9', 'Sélène-3', 'Vega MkII', 'Nova-7', 'Théa-12'], phrases: ['Probabilité que cet abri soit le bon : 94 %. Les 6 % restants sont pour le café.', 'Je n’ai pas besoin de dormir. J’aime juste la couverture.'] },
  fee: { nom: 'Fée', rarete: 2, poids: 9, ages: [120, 480], peaux: ['#ffe6da', '#d8b08c', '#e8d8ff'], poils: ['#f79ac0', '#a8e08a', '#ffd66b', '#9ad0ff'], noms: ['Églantia', 'Morgane', 'Titania', 'Lueur', 'Viviane', 'Mélusine'], phrases: ['Je peux exaucer un vœu par siècle. J’ai déjà utilisé celui-ci pour des chaussettes sèches.', 'Méfie-toi des champignons qui chuchotent.'] },
  cornue: { nom: 'Cornue', rarete: 2, poids: 8, ages: [70, 390], peaux: ['#d98f8f', '#b88ad0', '#8f9ad8', '#e8b48e'], poils: ['#2b2030', '#f1f0f4', '#7a1f3a'], noms: ['Lilibelle', 'Ashara', 'Belzine', 'Obsidienne', 'Malvina', 'Capria'], phrases: ['Les gens voient les cornes et s’enfuient. Toi, tu as proposé du thé.', 'Oui, je me cogne dans les portes. Tout le temps.'] },
  fantome: { nom: 'Fantôme', rarete: 2, poids: 7, ages: [150, 420], peaux: ['#e4ecfb', '#dcefee', '#ece0f6'], poils: ['#dfe8f5', '#b9c8e8', '#c8b4e0'], noms: ['Éthéline', 'Brumaire', 'Wilhelmine', 'Spectra', 'Aubeline'], phrases: ['J’ai frappé pour être polie. J’aurais pu passer à travers.', 'Je hante uniquement sur rendez-vous.'] },
  dragonne: { nom: 'Dragonne', rarete: 3, poids: 12, ages: [300, 1400], peaux: ['#f5c9a8', '#ffdcc2', '#a86b43', '#cfe0c0'], poils: ['#c0304a', '#2f3a55', '#f2e6c9', '#2f7f6a'], noms: ['Ignès', 'Pyralis', 'Drakaïna', 'Escarbelle', 'Tarasque', 'Volcanne'], phrases: ['Je garde un trésor. C’est une cuillère. Ne juge pas.', 'Besoin de rallumer le four ?'] },
  cristal: { nom: 'Femme de cristal', rarete: 3, poids: 9, ages: [900, 5000], peaux: ['#d9c7ff', '#c4ecf2', '#ffd0e4'], poils: ['#b58cf0', '#6fc6e8', '#f08cc0'], noms: ['Améthyste', 'Opaline', 'Célestine', 'Topaze', 'Béryl'], phrases: ['Je dormais dans ta roche. Tu creuses bruyamment, tu sais.', 'Je me souviens de ce caillou quand il était montagne.'] },
  celeste: { nom: 'Céleste', rarete: 3, poids: 7, ages: [2000, 9000], peaux: ['#fff1e2', '#c99a72', '#7a4a2e', '#e8e0ff'], poils: ['#fff0c0', '#ffffff', '#ffc6d8', '#a8c8ff'], noms: ['Séraphine', 'Aurore', 'Astrée', 'Cassiopée', 'Lumina'], phrases: ['J’ai vu ta petite lumière depuis tout là-haut. Alors je suis descendue.', 'Là-haut, personne ne sait faire le pain.'] },
};

export const CARACTERES = {
  joyeuse: { nom: 'Joyeuse', bonjour: 'Toc toc ! Dis-moi que c’est ici, le fameux bunker !', phrases: ['On devrait inventer une fête. Pour quoi ? On verra après.', 'J’ai compté les marches en chantant.'] },
  calme: { nom: 'Calme', bonjour: 'Bonsoir. J’ai vu de la lumière. Je peux me réchauffer un moment ?', phrases: ['J’aime le bruit de la ventilation. On dirait la mer.', 'Rien ne presse. On est à l’abri.'] },
  attentionnee: { nom: 'Attentionnée', bonjour: 'Bonsoir ! Tu as l’air fatigué. Laisse-moi entrer, je m’occupe du thé.', phrases: ['Ton escalier grinçait. Je l’ai réparé pendant que tu dormais.', 'Tu as mangé, au moins ? Assieds-toi cinq minutes.'] },
  timide: { nom: 'Timide', bonjour: 'Euh… pardon de déranger… il reste une petite place ?', phrases: ['J’ai laissé un mot sur ta porte. Tu peux le lire quand je serai partie.', 'C’est la première fois que je me sens chez moi.'] },
  curieuse: { nom: 'Curieuse', bonjour: 'C’est profond comment, là-dessous ? Et ce tuyau, il va où ?', phrases: ['Pourquoi le mur du fond est tiède ?', 'J’ai démonté la radio. Et je l’ai remontée. Presque pareil.'] },
  reveuse: { nom: 'Rêveuse', bonjour: 'J’ai rêvé de cette porte il y a trois nuits. Elle était bleue.', phrases: ['Et si, un jour, on ouvrait un jardin là-haut ?', 'Les fissures du plafond dessinent une carte.'] },
  farceuse: { nom: 'Farceuse', bonjour: 'Livraison de pizza ! Non ? Alors livraison de moi !', phrases: ['Si tu trouves une chaussette dans la soupe, ce n’était pas moi.', 'J’ai appris au robot à dire « bouh ».'] },
  brave: { nom: 'Brave', bonjour: 'J’ai traversé la tempête à pied. Une porte, ça ne me fait pas peur.', phrases: ['S’il y a du bruit cette nuit, je passe devant.', 'Le courage, c’est surtout de bonnes chaussures.'] },
  savante: { nom: 'Savante', bonjour: 'D’après mes calculs, cet abri a besoin de moi.', phrases: ['En théorie, on peut creuser encore neuf cents étages.', 'J’ai pris des notes. Quarante pages.'] },
  genereuse: { nom: 'Généreuse', bonjour: 'J’ai apporté de quoi partager. Ce n’est pas grand-chose, mais c’est de bon cœur.', phrases: ['Prends la dernière part, j’insiste.', 'J’ai tricoté une écharpe pour la porte. Elle avait froid.'] },
};
// confidences débloquées aux niveaux de confiance 2, 3, 4 et 5
export const CONFIDENCES = [
  c => `« J’ai marché ${c.jours} jours avant de voir ta porte. Je n’osais pas sonner. »`,
  c => `« Maintenant, je dépose ma production moi-même. Tu as assez à faire. »`,
  c => `« Je suis ${c.nomMetier} depuis toujours, mais ici, c’est la première fois que ça compte vraiment. »`,
  c => `« Si un jour on rouvre la porte pour de bon, je veux qu’on sorte tous ensemble. »`,
];

// Deux salles voisines qui vont bien ensemble : +50 % pour les deux
export const COMBOS = [
  ['agricultrice', 'boulangere', 'Du champ au four'], ['agricultrice', 'eleveuse', 'La petite ferme'], ['agricultrice', 'puisatiere', 'Irrigation'],
  ['boulangere', 'patissiere', 'La rue gourmande'], ['mineuse', 'mecano', 'La forge'], ['mineuse', 'exploratrice', 'Les fouilles'],
  ['mecano', 'electricienne', 'Le garage'], ['electricienne', 'roboticienne', 'L’usine du futur'], ['herboriste', 'medecin', 'La clinique verte'],
  ['herboriste', 'apicultrice', 'Le jardin fleuri'], ['herboriste', 'alchimiste', 'Le chaudron vert'], ['puisatiere', 'herboriste', 'L’oasis'],
  ['apicultrice', 'patissiere', 'Le pain d’épices'], ['cuisiniere', 'eleveuse', 'La cantine'], ['cuisiniere', 'musicienne', 'Le dîner-concert'],
  ['couturiere', 'musicienne', 'Les coulisses'], ['bibliothecaire', 'astronome', 'La tour du savoir'], ['bibliothecaire', 'medecin', 'L’école de médecine'],
  ['gardienne', 'exploratrice', 'Le quartier général'], ['gardienne', 'mecano', 'L’armurerie'], ['medecin', 'alchimiste', 'La pharmacie'],
  ['astronome', 'exploratrice', 'Le grand voyage'], ['heros', 'musicienne', 'La veillée'],
];

export const PLANS = { // améliorations de l'abri, payées en étoiles
  reserve: { nom: 'Grande réserve', texte: 'Stocke deux fois plus de chaque produit.', cout: n => 3 + n * 3, max: 8 },
  veilleuse: { nom: 'Veilleuse', texte: 'L’abri travaille 2 heures de plus en ton absence.', cout: n => 4 + n * 3, max: 10 },
  sonnette: { nom: 'Belle sonnette', texte: 'Plus de visiteuses rares.', cout: n => 6 + n * 6, max: 5 },
  porte: { nom: 'Porte blindée', texte: 'Ajoute 15 en défense.', cout: n => 3 + n * 2, max: 10 },
  marche: { nom: 'Bonne réputation', texte: 'Ventes et commandes : +15 %.', cout: n => 5 + n * 5, max: 10 },
};

// Bonus de famille : +6 % par enfant pour toutes les salles du même domaine
export const DOMAINES = {
  recolte: { nom: 'Famille des récoltes', texte: 'récoltes et eau', metiers: ['agricultrice', 'puisatiere', 'eleveuse', 'herboriste', 'apicultrice'] },
  table: { nom: 'Famille des fourneaux', texte: 'pain, plats et gâteaux', metiers: ['boulangere', 'cuisiniere', 'patissiere'] },
  atelier: { nom: 'Famille des ateliers', texte: 'mine et ateliers', metiers: ['mineuse', 'mecano', 'electricienne', 'couturiere', 'roboticienne'] },
  savoir: { nom: 'Famille des savoirs', texte: 'soins, élixirs et livres', metiers: ['medecin', 'bibliothecaire', 'astronome', 'alchimiste'] },
  garde: { nom: 'Famille des sentinelles', texte: 'garde, expéditions et moral', metiers: ['gardienne', 'exploratrice', 'musicienne'] },
};
export const domaineDe = m => Object.keys(DOMAINES).find(d => DOMAINES[d].metiers.includes(m));
export const PRENOMS = { fille: ['Lila', 'Zoé', 'Anouk', 'Jade', 'Romy', 'Alba', 'Suzie', 'Nina', 'Maya', 'Capucine', 'Iris', 'Lou'], garcon: ['Milo', 'Noé', 'Basile', 'Tom', 'Kenji', 'Sacha', 'Oscar', 'Ilan', 'Marius', 'Eliott', 'Nino', 'Gaspard'] };
export const PHRASES_ENFANT = ['Regarde, j’ai fait un dessin du bunker !', 'On joue à cache-cache dans l’ascenseur ?', 'Aujourd’hui, à l’école, on a appris les étoiles.', 'J’ai compté douze tuyaux !', 'Quand je serai grand, je verrai la mer.', 'C’est quoi, un nuage ?'];

// L'histoire : chaque chapitre s'ouvre quand la population du bunker atteint n
export const CHAPITRES = [
  { n: 1, titre: 'Le dernier abri', texte: ['La Grande Tempête a vidé les villes. Dans ton bunker, il ne reste que toi, un lit, un poêle et une vieille sonnette.', 'Et si quelqu’un sonnait ? À plusieurs, une petite humanité pourrait renaître ici.'] },
  { n: 3, titre: 'On n’est plus seul', texte: ['Il y a du pain, des voix et une deuxième tasse sur la table.', 'Sous le bunker coule une source étrange. Depuis que tu en bois, tu ne vieillis plus. Celles qui te rejoignent non plus.'] },
  { n: 6, titre: 'La lumière qui attire', texte: ['Humaines, elfes, aliennes : toutes ont vu ta lampe de très loin.', 'Chacune apporte un savoir que le monde avait failli perdre.'] },
  { n: 10, titre: 'Un vrai foyer', texte: ['Le soir, on mange ensemble. On parle d’avenir pour la première fois depuis longtemps.', 'Des familles peuvent grandir ici, en sécurité.'] },
  { n: 16, titre: 'Les voix de la radio', texte: ['D’autres abris répondent. Vous n’étiez pas les derniers.', 'Un jour, ceux qui auront grandi ici pourront partir les aider.'] },
  { n: 25, titre: 'Le village sous la terre', texte: ['On ne dit plus « le bunker », on dit « chez nous ».', 'Il y a une école, des fêtes et des disputes pour la dernière part de gâteau.'] },
  { n: 40, titre: 'La graine', texte: ['Là-haut, quelqu’un a trouvé une pousse verte dans le sable.', 'La terre commence à guérir. Vous aussi.'] },
  { n: 60, titre: 'Une petite humanité', texte: ['Tu étais seul avec une sonnette. Aujourd’hui, tout un peuple te dit bonjour le matin.', 'La porte reste ouverte. Il y a encore de la place.'] },
];

// Reconnaissance : dites à partir de 2 cœurs de confiance
export const MERCIS = ['Tu m’as ouvert quand tout le monde fermait. Je ne l’oublierai pas.', 'Merci d’avoir allumé cette lampe là-haut. Elle m’a guidée.', 'Ce qu’on reconstruit ici, on le reconstruit ensemble.', 'Je t’ai gardé une part bien chaude.', 'Grâce à toi, je refais des projets.', 'Tu as sauvé bien plus que nos vies : l’envie de recommencer.', 'Repose-toi un peu. Ce soir, c’est nous qui veillons.'];

export const PHRASES_EQUIPE = ['À plusieurs, ça va deux fois plus vite !', 'Passe-moi ça, je m’en occupe.', 'On forme une bonne équipe, non ?', 'Tu me montres comment tu fais ?', 'Pause thé dans dix minutes, tout le monde.', 'Avec toi, même le travail est amusant.'];

// Objectifs : v = valeur actuelle, but = valeur à atteindre
const hab = g => g.salles.filter(s => s && s.p.metier !== 'heros').length;
const meres = g => g.salles.filter(s => s?.p.famille), enfants = g => meres(g).reduce((n, s) => n + s.p.famille.enfants.length, 0);
export const OBJECTIFS = [
  { t: 'Touche la bulle d’eau pour la ramasser', v: g => g.produit.eau || 0, but: 2, prix: 10 },
  { t: 'On sonne ! Ouvre la porte', v: hab, but: 1, prix: 20 },
  { t: 'Ramasse 6 blés', v: g => g.produit.ble || 0, but: 6, prix: 25 },
  { t: 'Accueille une deuxième habitante', v: hab, but: 2, prix: 30 },
  { t: 'Ramasse 3 pains', v: g => g.produit.pain || 0, but: 3, prix: 60 },
  { t: 'Améliore une salle au niveau 2', v: g => Math.max(...g.salles.map(s => s?.niveau || 0)), but: 2, prix: 60 },
  { t: 'Discute avec une habitante', v: g => g.paroles, but: 1, prix: 60 },
  { t: 'Livre une commande à la radio', v: g => g.livrees, but: 1, etoiles: 1 },
  { t: 'Accueille 5 habitantes', v: hab, but: 5, etoiles: 2 },
  { t: 'Mets côte à côte deux salles qui vont bien ensemble', v: g => g.combos.length, but: 1, etoiles: 2 },
  { t: 'Monte une salle au niveau 5 : elle va deux fois plus vite', v: g => Math.max(...g.salles.map(s => s?.niveau || 0)), but: 5, etoiles: 1 },
  { t: 'Achète un plan dans l’onglet Abri', v: g => Object.keys(g.plans).length, but: 1, etoiles: 2 },
  { t: 'Accueille 8 habitantes', v: hab, but: 8, etoiles: 3 },
  { t: 'Gagne 4 cœurs de confiance avec une habitante', v: g => Math.max(...g.salles.map(s => s ? [0, 3, 9, 20, 40].filter(x => s.p.confiance >= x).length : 0)), but: 4, etoiles: 2 },
  { t: 'Fonde une famille', v: g => meres(g).length, but: 1, etoiles: 3 },
  { t: 'Accueille un premier enfant', v: enfants, but: 1, etoiles: 3 },
  { t: 'Accueille 12 habitantes', v: hab, but: 12, etoiles: 4 },
  { t: 'Forme une équipe de 3 dans une salle', v: g => Math.max(...g.salles.map(s => s ? 1 + g.salles.filter(x => x?.va === s.p.id).length : 0)), but: 3, etoiles: 3 },
];
export function objectif(g) { // après la liste, les objectifs continuent sans fin
  if (g.obj < OBJECTIFS.length) return OBJECTIFS[g.obj];
  const k = g.obj - OBJECTIFS.length, n = Math.floor(k / 4) + 1;
  return [
    { t: `Livre ${n * 8} commandes en tout`, v: x => x.livrees, but: n * 8, etoiles: 3 },
    { t: `Accueille ${12 + n * 3} habitantes`, v: hab, but: 12 + n * 3, etoiles: 5 },
    { t: `Découvre ${Math.min(23, 2 + n * 2)} duos de salles`, v: x => x.combos.length, but: Math.min(23, 2 + n * 2), etoiles: 4 },
    { t: `Rencontre ${Math.min(18, 7 + n * 2)} peuples différents`, v: x => x.especes.length, but: Math.min(18, 7 + n * 2), etoiles: 4 },
  ][k % 4];
}
