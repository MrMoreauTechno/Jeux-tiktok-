// Images peintes : salles et personnages. Ce qui n'a pas encore d'image garde le dessin vectoriel.
// En préparation : visible seulement avec #peint dans l'adresse, tant que toutes les salles ne sont pas peintes.
const ACTIF = location.hash.includes('peint');
const SALLES = ['heros', 'agricultrice', 'boulangere', 'mineuse', 'puisatiere'];
export const PERSONNAGES = {
  'agricultrice-1': { metier: 'agricultrice', sp: 'humaine' }, 'boulangere-1': { metier: 'boulangere', sp: 'renarde' },
  'puisatiere-1': { metier: 'puisatiere', sp: 'elfe' }, 'eleveuse-1': { metier: 'eleveuse', sp: 'humaine' }, 'mecano-1': { metier: 'mecano', sp: 'humaine' },
  'herboriste-1': { metier: 'herboriste', sp: 'alienne' }, 'cuisiniere-1': { metier: 'cuisiniere', sp: 'humaine' }, 'electricienne-1': { metier: 'electricienne', sp: 'chatte' },
};
const cache = new Map();
function charge(url) { // renvoie l'image une fois prête, sinon null
  let i = cache.get(url); if (!i) { cache.set(url, i = new Image()); i.decoding = 'async'; i.src = url; }
  return i.complete && i.naturalWidth ? i : null;
}
export const salleP = m => ACTIF && SALLES.includes(m) ? charge(`img/salle-${m}.webp`) : null;
export const persoP = L => ACTIF && L.peint && PERSONNAGES[L.peint] ? charge(`img/p-${L.peint}.webp`) : null;
