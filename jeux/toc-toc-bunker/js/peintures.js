// Images peintes : salles et personnages. Ce qui n'a pas encore d'image garde le dessin vectoriel.
// En préparation : visible seulement avec #peint dans l'adresse, tant que toutes les salles ne sont pas peintes.
const ACTIF = location.hash.includes('peint');
const SALLES = ['heros', 'agricultrice', 'boulangere', 'mineuse', 'puisatiere'];
export const PERSONNAGES = {
  'agricultrice-1': { metier: 'agricultrice', sp: 'humaine' }, 'boulangere-1': { metier: 'boulangere', sp: 'renarde' },
  'puisatiere-1': { metier: 'puisatiere', sp: 'elfe' }, 'eleveuse-1': { metier: 'eleveuse', sp: 'humaine' }, 'mecano-1': { metier: 'mecano', sp: 'humaine' },
  'herboriste-1': { metier: 'herboriste', sp: 'alienne' }, 'cuisiniere-1': { metier: 'cuisiniere', sp: 'humaine' }, 'electricienne-1': { metier: 'electricienne', sp: 'chatte' },
};

/* Objets peints réutilisables, posés par-dessus n'importe quelle salle à chaque palier (niveaux 5, 10 et 20).
   [objet, x, y du bas, hauteur], dans le repère de la salle (330 x 200, sol vers y = 176). */
const PALIERS = [
  [['lampe', 24, 88, 34], ['lampe', 306, 88, 34], ['caisse', 296, 176, 34]],
  [['tonneau', 24, 180, 60], ['sac', 262, 180, 38]],
  [['poele', 58, 174, 104], ['caisse', 300, 146, 28]],
];
const PALIERS_PROPRES = { // salles qui ont déjà ces objets
  heros: [[['lampe', 24, 88, 34], ['lampe', 306, 88, 34], ['caisse', 24, 182, 34]], [['tonneau', 300, 182, 58]], [['bonbonnes', 268, 160, 84]]],
  puisatiere: [[['caisse', 226, 182, 34]], [['sac', 24, 184, 40]], [['poele', 92, 168, 104]]],
  boulangere: [[['lampe', 112, 62, 28], ['lampe', 220, 62, 28]], [['sac', 100, 186, 42], ['sac', 232, 186, 42]], [['tonneau', 165, 168, 44]]],
  mineuse: [[['lampe', 112, 104, 26], ['lampe', 220, 104, 26]], [['caisse', 74, 182, 36], ['tonneau', 262, 182, 56]], [['poele', 100, 170, 92]]],
};
const cache = new Map();
function charge(url) { // renvoie l'image une fois prête, sinon null
  let i = cache.get(url); if (!i) { cache.set(url, i = new Image()); i.decoding = 'async'; i.src = url; }
  return i.complete && i.naturalWidth ? i : null;
}
export const salleP = m => ACTIF && SALLES.includes(m) ? charge(`img/salle-${m}.webp`) : null;
const objet = n => charge(`img/o-${n}.webp`);
export function ameliorations(m, rang) { // liste à dessiner, ou null tant que les images arrivent
  const l = (PALIERS_PROPRES[m] || PALIERS).slice(0, rang).flat().map(([n, x, y, h]) => ({ n, im: objet(n), x, y, h }));
  return l.every(o => o.im) ? l : null;
}
export const persoP = L => ACTIF && L.peint && PERSONNAGES[L.peint] ? charge(`img/p-${L.peint}.webp`) : null;
