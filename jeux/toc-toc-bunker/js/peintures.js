// Images peintes : salles et personnages. Ce qui n'a pas encore d'image garde le dessin vectoriel.
import { METIERS } from './data.js';
import { modDe } from './mods.js';
const VERSION = new URL(import.meta.url).search; // le « ?v= » de index.html : un navigateur ne garde jamais une ancienne image
const SALLES = Object.keys(METIERS); // toutes les salles sont peintes
export const PERSONNAGES = {
  'heros-1': { metier: 'heros', sp: 'humaine', L: {} },
  'agricultrice-2': { metier: 'agricultrice', sp: 'humaine', L: { peau: '#f3cba6', poil: '#d8709a', oeil: '#6b4226', marque: '#7fae5a' } },
  'mineuse-2': { metier: 'mineuse', sp: 'humaine', L: { peau: '#f3cba6', poil: '#8a2f28', oeil: '#6b4226', marque: '#f2b632' } },
  'gardienne-1': { metier: 'gardienne', sp: 'humaine', L: { peau: '#c98f5f', poil: '#26222a', oeil: '#4a3226', marque: '#4a5a8a' } },
  'couturiere-1': { metier: 'couturiere', sp: 'chatte', L: { peau: '#ffe0c8', poil: '#d8642a', oeil: '#5a4a32', marque: '#8a4aa8' } },
  'medecin-1': { metier: 'medecin', sp: 'ondine', L: { peau: '#8fc8ec', poil: '#25346a', oeil: '#26304a', marque: '#4fa8a0' } },
  'apicultrice-1': { metier: 'apicultrice', sp: 'abeille', L: { peau: '#e8b48a', poil: '#3a2428', oeil: '#6b4226', marque: '#f2c02e' } },
  'musicienne-1': { metier: 'musicienne', sp: 'cornue', L: { peau: '#f6ddd0', poil: '#cfc8e8', oeil: '#8a5ab0', marque: '#8a2a48' } },
  'patissiere-1': { metier: 'patissiere', sp: 'lapine', L: { peau: '#ffe2cc', poil: '#e8c24a', oeil: '#4a3a32', marque: '#f08aa8' } },
  'exploratrice-1': { metier: 'exploratrice', sp: 'humaine', L: { peau: '#7a4a2e', poil: '#241c20', oeil: '#5a3822', marque: '#e8702a' } },
  'bibliothecaire-1': { metier: 'bibliothecaire', sp: 'humaine', age: 61, L: { peau: '#f3d8c4', poil: '#a8a8b4', oeil: '#7a6a9a', marque: '#7a3a52' } },
  'roboticienne-1': { metier: 'roboticienne', sp: 'androide', L: { peau: '#e4eef6', poil: '#6fb0cc', oeil: '#4a5a6a', marque: '#e8823a' } },
  'astronome-1': { metier: 'astronome', sp: 'elfe', L: { peau: '#9a6238', poil: '#e6e6f0', oeil: '#9a5a2a', marque: '#3a4a8a' } },
  'alchimiste-1': { metier: 'alchimiste', sp: 'dragonne', L: { peau: '#ffdcc8', poil: '#a02a28', oeil: '#8a4a2a', marque: '#6a3a8a' } },
  'agricultrice-1': { metier: 'agricultrice', sp: 'humaine', L: { peau: '#8a5a3c', poil: '#2a2226', oeil: '#6b4226', marque: '#d8982a' } }, 'boulangere-1': { metier: 'boulangere', sp: 'renarde', L: { peau: '#f6d3b8', poil: '#e2632f', oeil: '#a8662a', marque: '#f0e2a0' } },
  'mineuse-1': { metier: 'mineuse', sp: 'louve', L: { peau: '#f3cba6', poil: '#a9aebf', oeil: '#d0982a', marque: '#f2b632' } },
  'puisatiere-1': { metier: 'puisatiere', sp: 'elfe', L: { peau: '#ffe2cc', poil: '#e8c65a', oeil: '#8a6a3a', marque: '#4a78c0' } }, 'eleveuse-1': { metier: 'eleveuse', sp: 'humaine', L: { peau: '#d8a078', poil: '#6a4028', oeil: '#6b4226', marque: '#b84a44' } }, 'mecano-1': { metier: 'mecano', sp: 'humaine', L: { peau: '#f3cba6', poil: '#26302e', oeil: '#6b4a32', marque: '#e8742a' } },
  'herboriste-1': { metier: 'herboriste', sp: 'alienne', L: { peau: '#9fe3a8', poil: '#f07fa8', oeil: '#d0982a', marque: '#6a8a4a' } }, 'cuisiniere-1': { metier: 'cuisiniere', sp: 'humaine', L: { peau: '#7a4a2e', poil: '#241c20', oeil: '#5a3822', marque: '#c04a58' } }, 'electricienne-1': { metier: 'electricienne', sp: 'chatte', L: { peau: '#f8dcc8', poil: '#a8a6ae', oeil: '#8a6a3a', marque: '#e8b832' } },
  'boulangere-2': { metier: 'boulangere', sp: 'chatte', L: { peau: '#f8d8bc', poil: '#4a2a22', oeil: '#6b4226', marque: '#7fa8d8' } },
  'puisatiere-2': { metier: 'puisatiere', sp: 'ondine', L: { peau: '#8fdcd8', poil: '#1f7a7c', oeil: '#2a3a3a', marque: '#4a5a8a' } },
  'eleveuse-2': { metier: 'eleveuse', sp: 'humaine', L: { peau: '#8f5a38', poil: '#a09aa0', oeil: '#5a3822', marque: '#c84450' } },
  'herboriste-2': { metier: 'herboriste', sp: 'humaine', L: { peau: '#ecc09a', poil: '#26262e', oeil: '#4a4a50', marque: '#8a8a4a' } },
  'cuisiniere-2': { metier: 'cuisiniere', sp: 'humaine', L: { peau: '#f3c8a4', poil: '#c0422a', oeil: '#6b4226', marque: '#a03048' } },
  'electricienne-2': { metier: 'electricienne', sp: 'louve', L: { peau: '#f8dcc8', poil: '#c4c8cc', oeil: '#5a6068', marque: '#e8742a' } },
  'couturiere-2': { metier: 'couturiere', sp: 'humaine', L: { peau: '#8a5638', poil: '#22242a', oeil: '#4a3226', marque: '#d0a84a' } },
  'medecin-2': { metier: 'medecin', sp: 'humaine', L: { peau: '#f3d0b0', poil: '#4a2c22', oeil: '#6b4226', marque: '#8a2a40' } },
  'musicienne-2': { metier: 'musicienne', sp: 'alienne', L: { peau: '#f0a8b8', poil: '#4a2a5a', oeil: '#5a3a3a', marque: '#3a4a8a' } },
  'exploratrice-2': { metier: 'exploratrice', sp: 'renarde', L: { peau: '#f8d4b8', poil: '#e2702f', oeil: '#a8662a', marque: '#b83048' } },
  'gardienne-2': { metier: 'gardienne', sp: 'louve', L: { peau: '#f8dcc8', poil: '#a4a8b4', oeil: '#5a5a62', marque: '#4a7a4a' } },
  'mecano-2': { metier: 'mecano', sp: 'cornue', L: { peau: '#e8b48e', poil: '#22222a', oeil: '#4a4a50', marque: '#4a5a8a' } },
  'apicultrice-2': { metier: 'apicultrice', sp: 'humaine', L: { peau: '#ecc09a', poil: '#d8a83a', oeil: '#6b4a32', marque: '#e8c65a' } },
  'patissiere-2': { metier: 'patissiere', sp: 'humaine', L: { peau: '#d8a078', poil: '#f07fa0', oeil: '#6b4a42', marque: '#7fd8c8' } },
  'bibliothecaire-2': { metier: 'bibliothecaire', sp: 'elfe', L: { peau: '#ffe0cc', poil: '#9a5a30', oeil: '#6b4a42', marque: '#9a2a44' } },
  'roboticienne-2': { metier: 'roboticienne', sp: 'humaine', L: { peau: '#c98f5f', poil: '#3a2458', oeil: '#6b4226', marque: '#e0c04a' } },
  'astronome-2': { metier: 'astronome', sp: 'ondine', L: { peau: '#a8d8ec', poil: '#e4e4ea', oeil: '#4a5a6a', marque: '#5a4a9a' } },
  'alchimiste-2': { metier: 'alchimiste', sp: 'humaine', L: { peau: '#f8d4b8', poil: '#b8502a', oeil: '#8a5a2a', marque: '#2f7a7a' } },
};

// Enfants : même visage en grandissant quand l'image adulte existe (grand), sinon le dessin aux mêmes couleurs
const ENFANTS = {
  'enfant-1': { garcon: true, grand: 'grand-1', L: { peau: '#ffd9b4', poil: '#4a2a22' } }, 'enfant-2': { garcon: false, grand: 'grand-2', L: { peau: '#ffe0cc', poil: '#1f2433' } },
  'enfant-3': { garcon: true, grand: 'grand-3', L: { peau: '#8a5638', poil: '#3a221c' } }, 'enfant-4': { garcon: false, grand: 'grand-4', L: { peau: '#ffe0cc', poil: '#d8a850' } },
  'enfant-5': { garcon: true, L: { peau: '#ffd9bc', poil: '#c04a24' } }, 'enfant-6': { garcon: false, L: { peau: '#9a6238', poil: '#33201f' } },
  'enfant-7': { garcon: true, L: { peau: '#fbd0a8', poil: '#20242c' } }, 'enfant-8': { garcon: false, L: { peau: '#ffdcc0', poil: '#5a4030' } },
};
const clair = k => parseInt(k.slice(1, 3), 16) + parseInt(k.slice(3, 5), 16) > 330;
export function peintEnfant(g, mere, garcon) { // le teint de la mère d'abord, puis l'image la moins portée dans le bunker
  const vus = g.salles.flatMap(s => s?.p.famille?.enfants.map(e => e.L.peint) || []), nb = k => vus.filter(v => v === k).length, freres = mere.famille?.enfants.map(e => e.L.peint) || [];
  const note = k => (freres.includes(k) ? 100 : 0) + (clair(ENFANTS[k].L.peau) === clair(mere.L.peau) ? 0 : 5) + nb(k) + Math.random() * .5;
  const k = Object.keys(ENFANTS).filter(k => ENFANTS[k].garcon === garcon).sort((a, b) => note(a) - note(b))[0];
  return { ...ENFANTS[k].L, peau2: ENFANTS[k].L.peau, poil2: ENFANTS[k].L.poil, oeil: '#4a3226', peint: k };
}
function image(L) { // nom du fichier de ce personnage, ou null s'il garde le dessin
  const e = ENFANTS[L.peint]; if (e) return L.tenue.startsWith('enfant') ? L.peint : e.grand || null;
  return PERSONNAGES[L.peint] ? L.peint : null;
}

/* Objets peints réutilisables, posés par-dessus n'importe quelle salle à chaque palier (niveaux 5, 10 et 20).
   [objet, x, y du bas, hauteur], dans le repère de la salle (330 x 200, sol vers y = 176). */
const PALIERS = [
  [['lampe', 24, 88, 34], ['lampe', 306, 88, 34], ['caisse', 296, 176, 34]],
  [['tonneau', 24, 180, 60], ['sac', 262, 180, 38]],
  [['lampe', 60, 52, 28], ['lampe', 270, 52, 28], ['caisse', 300, 146, 28]],
];
const PALIERS_PROPRES = { // salles qui ont déjà ces objets
  heros: [[['lampe', 24, 88, 34], ['lampe', 306, 88, 34], ['caisse', 24, 182, 34]], [['tonneau', 300, 182, 58]], [['bonbonnes', 268, 160, 84]]],
  puisatiere: [[['caisse', 226, 182, 34]], [['sac', 24, 184, 40]], [['poele', 92, 168, 104]]],
  boulangere: [[['lampe', 112, 62, 28], ['lampe', 220, 62, 28]], [['sac', 100, 186, 42], ['sac', 232, 186, 42]], [['tonneau', 165, 168, 44]]],
  mineuse: [[['lampe', 112, 104, 26], ['lampe', 220, 104, 26]], [['caisse', 74, 182, 36], ['tonneau', 262, 182, 56]], [['poele', 100, 170, 92]]],
};
const cache = new Map();
function charge(url) { // renvoie l'image une fois prête, sinon null
  let i = cache.get(url); if (!i) { cache.set(url, i = new Image()); i.decoding = 'async'; i.src = url + VERSION; }
  return i.complete && i.naturalWidth ? i : null;
}
export const salleP = m => SALLES.includes(m) ? charge(`img/salle-${m}.webp`) : null;
export const objet = n => charge(`img/o-${n}.webp`);
export function ameliorations(m, rang) { // liste à dessiner, ou null tant que les images arrivent
  const l = (PALIERS_PROPRES[m] || PALIERS).slice(0, rang).flat().map(([n, x, y, h]) => ({ n, im: objet(n), x, y, h }));
  return l.every(o => o.im) ? l : null;
}
export const persoP = L => modDe(L) || (image(L) ? charge(`img/p-${image(L)}.webp`) : null);
export const matiere = n => charge(`img/m-${n}.webp`);
export const estPeint = L => !!image(L);
export function busteP(L, pret) { // image du buste, ou null en attendant : pret() est appelé à son arrivée
  const url = `img/b-${image(L)}.webp`, im = charge(url); if (!im) cache.get(url).addEventListener('load', pret, { once: true });
  return im;
}
export function precharge(g) { for (const s of g.salles) if (s) persoP(s.p.L); SALLES.forEach(salleP); matiere('roche'); matiere('beton');  for (const o of ['lampe', 'caisse', 'tonneau']) objet(o); }
/* Une habitante peinte est unique dans le bunker : la suivante du même métier garde le dessin, pour ne jamais croiser sa jumelle. */
const libres = (g, metier) => { const prises = new Set(g.salles.map(s => s?.p.L.peint)); return Object.keys(PERSONNAGES).filter(k => PERSONNAGES[k].metier === metier && !prises.has(k)); };
export const peinteLibre = (g, metier) => { const l = libres(g, metier); return l[Math.random() * l.length | 0]; };
export function adopte(g) { // anciennes parties : une habitante du même métier et de la même espèce prend son image
  for (const s of g.salles) if (s && !s.p.L.peint) { const k = libres(g, s.p.metier).find(k => PERSONNAGES[k].sp === s.p.L.sp); if (k) s.p.L = { ...s.p.L, ...PERSONNAGES[k].L, taille: 1, largeur: 1, peint: k }; }
  for (const s of g.salles) for (const e of s?.p.famille?.enfants || []) if (!e.L.peint) e.L = { ...e.L, ...peintEnfant(g, s.p, e.garcon) };
  return g;
}
