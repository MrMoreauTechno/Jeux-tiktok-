// Règles et prix du jeu. Aucun rendu ici : ce fichier peut tourner seul dans Node pour simuler une partie.

// ----- les objets à débloquer -------------------------------------------------
// Poids max soulevé : 1 g pour le premier, puis à chaque objet × (1 + 0,1 × rang) + 33 %. La hausse s'emballe jusqu'à dépasser l'objectif.
export const GOAL = 1e126, CAP = [1];
while (CAP.at(-1) < GOAL) CAP.push(CAP.at(-1) * (1.33 + 0.1 * CAP.length));

// kind : outil et engin se tiennent en main, robot et drone rejoignent l'équipe. m : modèle 3D.
// w : largeur nettoyée, bag : bac (m²), sp : vitesse, reach : distance entre le joueur et la brosse, cam : recul de la caméra, fly : vole au-dessus des rochers
const HAND = {
  0: { reach: 1.45 }, 1: { reach: 1.35 }, 2: { reach: 1.5 }, 3: { reach: 1.9 }, 4: { reach: 1.9 }, 5: { reach: 1.8 }, 9: { reach: 1.7 }, 10: { reach: 2.6 },
  13: { reach: 10.5, ride: 1, turn: 1.5, r: 9, giant: 1 }, 14: { reach: 0, ride: 1, turn: 2, r: 12, fly: 1, giant: 1 }, 15: { reach: 13, ride: 1, turn: 1.4, r: 10, giant: 1 },
  6: { reach: -2.3, ride: 1, turn: 3.2, r: 0.9 }, 7: { reach: 3.1, ride: 1, turn: 2.1, r: 1.8 }, 8: { reach: 8.2, ride: 1, turn: 1.5, r: 3 }, 11: { reach: 0, ride: 1, turn: 3, r: 1.6, fly: 1 }, 12: { reach: 0.6, ride: 1, turn: 2.4, r: 1.6, fly: 1 },
};
const hand = (n, d, m, w, bag, sp, cam) => ({ n, d, kind: HAND[m].ride ? 'engin' : 'outil', m, w, bag, sp, cam, ...HAND[m] });
export const SEC = 32; // côté d'un secteur, en mètres
// Largeur des véhicules géants, en secteurs : 1, 1,5, 2, 3, 4… puis un peu plus à chaque fois
export const SIZES = [1, 1.5, 2, 3, 4, 5, 6, 7, 8, 9, 10], sizeOf = n => SIZES[n] ?? 10 + (n - 10) * 0.2;
export const OBJ = [
  hand('Brosse à dents', 'Officielle, règlementaire, ridicule.', 0, 0.75, 35, 4.6, 6.4),
  hand('Brosse à ongles', 'Un peu plus large. Un tout petit peu.', 1, 1.15, 60, 4.8, 6.7),
  hand('Balayette', 'Enfin un vrai coup de poignet.', 2, 1.6, 100, 5, 7.2),
  hand('Grand balai', 'Le manche télescopique change tout.', 3, 2.2, 170, 5.2, 7.8),
  hand('Aspirateur-balai', 'Il aspire, donc il existe.', 9, 2.6, 260, 5.4, 8.2),
  hand('Autolaveuse', 'Deux disques qui tournent à fond.', 4, 3.5, 420, 5.6, 9),
  hand('Rouleau Tornade', 'Un rouleau à moteur, large comme une voiture.', 5, 4.8, 700, 6.2, 10.4),
  hand('Canon à succion', 'Le réacteur est dans le bon sens. Normalement.', 10, 5.6, 1100, 6.6, 11),
  hand('Moto-balai', 'Les gaz à fond, la poussière derrière.', 6, 5.8, 1700, 10, 11.5),
  hand('Camion-balai', 'Six tonnes de propreté.', 7, 8.4, 3000, 9.5, 17),
  hand('Titan', 'Un rouleau de 13 mètres au bout d’une grue.', 8, 13, 6000, 9, 27),
  hand('Soucoupe', 'Elle aspire tout ce qui passe dessous. Même les vaches.', 11, 12, 8000, 13, 22),
  { n: 'Robot Galette', d: 'Pose-le sur un secteur : il le finit, puis passe aux voisins.', kind: 'robot' },
  { n: 'Robot Crêpe', d: 'Le même, en plus motivé.', kind: 'robot' },
  { n: 'Robot Blini', d: 'Petit, rond, sans pitié.', kind: 'robot' },
  { n: 'Drone Moustique', d: 'Il va chercher les objets lourds à ta place.', kind: 'drone' },
  { n: 'Drone Frelon', d: 'Deux drones, deux fois plus de butin.', kind: 'drone' },
  { n: 'Drone Pélican', d: 'Il ne mange que du métal.', kind: 'drone' },
];
{ // la suite est créée par règles : engin, robot, drone, outil, et on recommence avec un nouveau nom et de nouvelles couleurs
  const EPI = ['Turbo', 'Méga', 'Comète', 'Plasma', 'Magnéto', 'Éclipse', 'Mars', 'Orion', 'Ion', 'Aurore', 'Soleil', 'Pulsar', 'Quasar', 'Nébuleuse', 'Supernova', 'Trou noir', 'Galaxie', 'Andromède', 'Antimatière', 'Hyperespace', 'Quanta', 'Tachyon', 'Cosmos', 'Paradoxe', 'Zénith', 'Multivers', 'Big Bang', 'Infini', 'Oméga', 'Néant', 'Absolu', 'Ultime', 'Final'];
  const V = [['Colosse', 13, 'Une usine sur chenilles derrière un rouleau géant.'], ['Vaisseau-mère', 14, 'Un jardin sous le dôme, une tornade dessous.'], ['Ville roulante', 15, 'Les habitants ne descendent jamais. Ils balaient.']], H = [['Canon', 10, 'Il aspire ce qui n’existe pas encore.'], ['Rouleau', 5, 'Une seule passe suffit.']];
  for (let i = OBJ.length; i < CAP.length; i++) {
    const k = i - 18, q = k >> 2, e = EPI[q % EPI.length], t = 1 - Math.exp(-k / 45), w = 13.5 + 5 * t, bag = Math.round(9000 * (1 + k * 0.2)), sp = 12 + 5 * t;
    if (!k) OBJ.push({ ...hand(`Manta ${e}`, 'Une aile qui rase le sol et avale tout.', 12, w, bag, sp, 21), pal: 1 });
    else if (k % 4 === 0) { const [n, m, d] = V[(q - 1) % 3], s = sizeOf(q - 1); OBJ.push({ ...hand(`${n} ${e}`, d, m, s * SEC, bag * s * 2, 12.5 * s ** 0.55, 14 + s * SEC * (m === 14 ? 1.3 : 1.45)), size: s, pal: q - 1 }); }
    else if (k % 4 === 1) OBJ.push({ n: `Robot ${e}`, d: 'Un robot aspirateur de plus, et toute la troupe accélère.', kind: 'robot' });
    else if (k % 4 === 2) OBJ.push({ n: `Drone ${e}`, d: 'Un drone de plus, et tout l’essaim accélère.', kind: 'drone' });
    else { const [n, m, d] = H[q % 2]; OBJ.push({ ...hand(`${n} ${e}`, d, m, w * 0.85, bag, sp * 0.8, 17), pal: q + 1 }); }
  }
}
export const giant = o => o.size || 0; // taille en secteurs, 0 pour un objet normal
export const count = (S, kind) => OBJ.reduce((a, o, i) => a + (i <= S.best && o.kind === kind), 0);

const MLV = 20, CROWN = 1.15; // niveau max d'une machine, effet d'une couronne
const crownAt = c => CROWN ** Math.min(c, 12) * (1 + 0.05 * Math.max(0, c - 12));
// Prix : une surface à nettoyer × ce que vaut 1 m² au rang d'avant × les améliorations attendues à ce moment
const WORK = [0, 26, 60, 120, 210, 360, 600, 950, 1700, 3000, 5200, 7000, 7500, 8500, 9500, 10500, 12000, 13500];
// Un véhicule géant nettoie bien plus de surface par seconde : les objets suivants coûtent plus cher
const rate = i => { let r = 1; for (let j = 0; j < i; j++) if (OBJ[j].size) r = Math.max(r, 1 + 0.75 * (OBJ[j].w * OBJ[j].sp / 190 - 1)); return r > 1 ? 1.9 * r ** 1.65 : 1; };
const objCost = i => (WORK[i] ?? 15000 + 620 * (i - 17)) * rate(i) * CAP[i - 1] * boost(i);
const boost = i => (1 + 0.1 * Math.min(100, i - 1)) * (1 + 2.6 * Math.max(0.03 * (i - 1), Math.min(MLV, (i - 8) / 2.1))) * crownAt(i / 6);
OBJ.forEach((o, i) => { o.cost = i ? Math.round(objCost(i)) : 0; });
// Une amélioration suit la même courbe : x est un rang, qui peut tomber entre deux objets
const curve = x => { x = Math.min(x, OBJ.length - 1.001); const i = Math.max(1, Math.floor(x)); return OBJ[i].cost * (OBJ[Math.min(i + 1, OBJ.length - 1)].cost / OBJ[i].cost) ** (x - i); };
const nice = v => { const p = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };

// m : part de valeur ajoutée par niveau, at : rang où elle devient abordable
export const MACHINES = [
  { id: 'broyeur', n: 'Broyeur', d: 'Poussière en poudre fine', at: 3.6, m: 0.2 },
  { id: 'four', n: 'Four à verre', d: 'Poudre fondue en verre', at: 6, m: 0.3 },
  { id: 'presse', n: 'Presse', d: 'Verre moulé en lentilles', at: 9.2, m: 0.45 },
  { id: 'labo', n: 'Labo', d: 'Lentilles gravées en puces', at: 13, m: 0.7 },
  { id: 'fusee', n: 'Atelier spatial', d: 'Puces montées en satellites', at: 17, m: 1.1 },
];
const c1 = v => v.toFixed(1).replace('.', ','), P = '\u00a0%';
// at : rang de départ, by : rangs entre deux niveaux, c : part du prix de l'objet à ce rang
export const UPS = [
  { id: 'recherche', tab: 'combi', n: 'Recherche', at: 1.6, by: 1.35, c: 0.45, max: 100, t: l => `Tout ce que tu ramasses vaut +${l * 15}${P}` },
  { id: 'bac', tab: 'combi', n: 'Bac extensible', at: 1.4, by: 1.5, c: 0.4, max: 30, t: l => `Bac +${Math.round((bagMul(l) - 1) * 100)}${P}` },
  { id: 'aimant', tab: 'combi', n: 'Aimant à butin', at: 2.6, by: 2.4, c: 0.45, max: 12, t: l => `Attire les objets à ${c1(magnet(l))} m autour de toi` },
  { id: 'poils', tab: 'combi', n: 'Poils plus longs', at: 2.2, by: 2.2, c: 0.5, max: 10, t: l => `Largeur nettoyée +${l * 6}${P}, moitié moins pour les géants` },
  { id: 'bottes', tab: 'combi', n: 'Bottes à ressort', at: 2, by: 2, c: 0.4, max: 10, t: l => `Vitesse +${l * 6}${P}` },
  { id: 'semelles', tab: 'combi', n: 'Semelles-brosses', at: 2.4, by: 2.5, c: 0.4, max: 10, t: l => `Chaque saut nettoie ${c1(stomp(l))} m autour de toi` },
  { id: 'jet', tab: 'combi', n: 'Jetpack', at: 3.2, by: 3, c: 0.5, max: 8, t: l => `Garde le bouton de saut appuyé : ${c1(0.7 * l)} s de vol` },
  { id: 'rayon', tab: 'combi', n: 'Rayon de collecte', at: 4.4, by: 2.6, c: 0.7, max: 8, t: l => `Vend ton bac plein à distance, toutes les ${beamCd(l)} s` },
  { id: 'radar', tab: 'combi', n: 'Radar à épaves', at: 4, by: 4, c: 0.4, max: 6, t: l => `Montre sur la carte les épaves à ${(l + 1) * SEC * 2} m` },
  { id: 'aspi', tab: 'robots', n: 'Robot aspirateur', at: 3, by: 3, c: 0.8, max: 10, t: l => `${l} à poser où tu veux, avec sa station` },
  { id: 'robot', tab: 'robots', n: 'Robot araignée', at: 6, by: 3, c: 0.9, max: 12, t: l => `${l} araignée${l > 1 ? 's' : ''} qui nettoie${l > 1 ? 'nt' : ''} autour de la base` },
  { id: 'moiss', tab: 'robots', n: 'Moissonneuse', at: 7, by: 3.2, c: 0.9, max: 8, t: l => `${l} moissonneuse${l > 1 ? 's' : ''} qui rase${l > 1 ? 'nt' : ''} les secteurs bande par bande` },
  { id: 'cyclone', tab: 'robots', n: 'Cyclone', at: 10, by: 3.6, c: 0.9, max: 6, t: l => `${l} tornade${l > 1 ? 's' : ''} qui avale${l > 1 ? 'nt' : ''} poussière et butin autour de toi` },
  { id: 'sat', tab: 'robots', n: 'Satellite laser', at: 13.5, by: 3.6, c: 1, max: 6, t: l => `${l} satellite${l > 1 ? 's' : ''} qui nettoie${l > 1 ? 'nt' : ''} un secteur au laser depuis le ciel` },
  { id: 'rvit', tab: 'robots', n: 'Moteurs rapides', at: 4, by: 2.3, c: 0.45, max: 12, t: l => `Robots et machines vont ${l * 12}${P} plus vite` },
  { id: 'rlarg', tab: 'robots', n: 'Brosses larges', at: 4.6, by: 2.6, c: 0.5, max: 10, t: l => `Robots et machines nettoient ${l * 15}${P} plus large` },
  { id: 'rbac', tab: 'robots', n: 'Grands réservoirs', at: 4.3, by: 3, c: 0.4, max: 10, t: l => `Réservoir des robots et de leurs stations +${l * 40}${P}` },
  { id: 'dvit', tab: 'robots', n: 'Hélices turbo', at: 16, by: 3.5, c: 0.45, max: 10, need: 15, t: l => `Drones ${l * 15}${P} plus rapides, portée ${droneR(l)} m` },
];
export const bagMul = l => 1.22 ** l;
export const magnet = l => (l ? 1 + l * 0.75 : 0);
export const stomp = l => (l ? 1.5 + l * 0.5 : 0);
export const beamCd = l => [0, 40, 30, 22, 16, 12, 8, 5, 2][l];
export const droneR = l => 45 + l * 6;
export const cost = (u, l) => nice(u.c * curve(u.at + l * u.by));
export const machCost = (m, l) => nice(0.8 * curve(m.at + l * 2.1));

export const newGame = () => ({ v: 3, money: 0, earned: 0, mass: 0, tool: 0, best: 0, up: {}, mach: {}, bag: 0, bagV: 0, belt: 0, time: 0, area: 0, loot: 0, done: 0, crowns: 0, wrecks: 0, tuto: 0, docks: [], seen: Date.now() });
// Anciennes parties : 9 outils et une poussière à 10 g le m². On garde l'outil, les améliorations et la même avance vers l'objet suivant.
export function upgradeSave(o) {
  const best = [0, 1, 2, 3, 5, 6, 8, 9, 10], was = [30, 140, 520, 2200, 9000, 55000, 350000, 2400000, 2e7], up = {};
  for (const u of UPS) if (o.up?.[u.id]) up[u.id] = Math.min(u.max, o.up[u.id]);
  const b = best[o.best | 0] ?? 0, k = Math.min(0.95, (o.money || 0) / (was[o.best | 0] || 1)), mass = (o.area || 0) * DUST * CAP[b] * 0.4;
  return { ...newGame(), time: o.time || 0, area: o.area || 0, wrecks: o.wrecks || 0, tuto: (o.tuto || 0) & 31, px: o.px, pz: o.pz, seen: o.seen || Date.now(), up, mach: { ...o.mach }, best: b, tool: best[o.tool | 0] ?? 0, money: Math.round(k * OBJ[b + 1].cost), mass };
}
export const lv = (S, id) => S.up[id] || 0;
export const cap = S => CAP[S.best];
export const DUST = 0.02, PRICE = 50; // 1 m² de poussière pèse 2 % du poids max, 1 g rapporte 50 pièces
export const dustG = S => DUST * cap(S);
export const bagCap = S => Math.round(OBJ[S.tool].bag * bagMul(lv(S, 'bac')));
export const wide = (S, o) => 1 + (o.size ? 0.03 : 0.06) * lv(S, 'poils');
export const width = S => OBJ[S.tool].w * wide(S, OBJ[S.tool]);
export const speed = S => OBJ[S.tool].sp * (1 + 0.06 * lv(S, 'bottes'));
// Avancement en échelle logarithmique : chaque zéro de plus compte autant que le précédent
export const progress = S => Math.min(1, Math.log10(1 + S.mass) / Math.log10(GOAL));
// Plus on va loin, plus la poussière est dense (d = distance à la base, en secteurs)
export const rich = d => (1 + d) ** 0.4;
// Une couronne = tous les secteurs à la même distance de la base. La finir augmente la valeur de tout, pour toujours.
export { MLV };
// Pleine valeur pour les 12 premières couronnes, puis 5 % de cette valeur par couronne : un véhicule géant en finit des centaines
export const crownMul = S => crownAt(S.crowns);
export const crownGain = c => crownAt(c + 1) / crownAt(c) - 1;
export const value = S => PRICE * crownMul(S) * (1 + 0.15 * lv(S, 'recherche')); // pièces par gramme
export const factory = S => MACHINES.reduce((a, m) => a + (S.mach[m.id] || 0) * m.m, 0); // valeur ajoutée par l'usine
export const botW = S => 1.7 * (1 + 0.15 * lv(S, 'rlarg')) * (1 + 0.03 * count(S, 'robot'));
export const botV = S => 2.1 * (1 + 0.12 * lv(S, 'rvit')) * (1 + 0.03 * count(S, 'robot'));
export const botBag = S => 70 * (1 + 0.4 * lv(S, 'rbac')) * (1 + 0.1 * count(S, 'robot')); // m²
export const stock = S => Math.min(24, lv(S, 'aspi') + count(S, 'robot')); // robots aspirateurs possédés
// Machines autonomes : demi-largeur nettoyée (m) et vitesse (m/s), selon l'objet le plus avancé
const grow = (S, a, b, m) => Math.min(m, (a + b * S.best) * (1 + 0.05 * lv(S, 'rlarg'))), quick = S => 1 + 0.08 * lv(S, 'rvit');
export const AUTO = {
  moiss: { hw: S => grow(S, 1.6, 0.1, 15), v: S => 4.6 * quick(S) },
  cyclone: { hw: S => grow(S, 1.5, 0.07, 9), v: S => 5 * quick(S) },
  sat: { hw: S => grow(S, 1.8, 0.07, 9), v: S => 9 * quick(S) },
};
export const drones = S => Math.min(12, count(S, 'drone'));
export const droneV = S => 13 * (1 + 0.15 * lv(S, 'dvit')) * (1 + 0.03 * count(S, 'drone'));
// Bonus, comptés en m² de poussière du moment
export const sectorBonus = (S, d) => Math.round(260 * rich(d) * dustG(S) * value(S));
export const crownBonus = (S, d) => Math.round(1500 * d * rich(d) * dustG(S) * value(S));
export const wreckBonus = (S, d) => Math.round((420 + 130 * Math.min(S.best, 20)) * rich(d) * dustG(S) * value(S));

// ----- écriture des nombres ------------------------------------------------------
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', sup = n => String(n).replace(/\d/g, d => SUP[d]), NB = '\u202f', cut = v => (v < 100 ? (Math.floor(v * 10 + 1e-9) / 10).toString().replace('.', ',') : String(Math.floor(v)));
const SUF = ['', 'k', 'M', 'Md', 'T', 'Qa', 'Qi', 'Sx', 'Sp'], sci = n => { const e = Math.floor(Math.log10(n) + 1e-12); return `${cut(n / 10 ** e)}×10${sup(e)}`; };
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞'; if (n < 1e4) return Math.floor(n).toLocaleString('fr-FR').replace(/\s/g, NB);
  const e = Math.floor(Math.log10(n) / 3 + 1e-9); return e < SUF.length ? cut(n / 10 ** (e * 3)) + NB + SUF[e] : sci(n);
}
export const kg = g => (g < 10 ? `${(Math.floor(g * 100) / 100).toString().replace('.', ',')} g` : g < 1000 ? `${Math.floor(g)} g` : g < 1e6 ? `${cut(g / 1e3)} kg` : g < 1e12 ? `${fmt(g / 1e6)} t` : `${sci(g)} g`);
export const full = n => { if (n < 1e15) return String(Math.floor(Math.max(0, n))).replace(/\B(?=(\d{3})+$)/g, NB); const [m, e] = n.toExponential(5).split('e+'); return m.replace('.', '').padEnd(+e + 1, '0').replace(/\B(?=(\d{3})+$)/g, NB); };

// ----- le butin : ce qu'on trouve par terre ------------------------------------------
// Vraies masses en grammes jusqu'à l'Univers observable. Après, la science n'a pas d'avis.
export const LOOT = [
  [0.1, 'Grain de météorite', 'caillou'], [0.4, 'Miette de Lune', 'caillou'], [0.8, 'Petite vis', 'vis'], [2.5, 'Pièce rouge', 'piece'], [5, 'Bille', 'bille'], [12, 'Boulon', 'vis'], [20, 'Pièce d’or', 'piece'], [46, 'Balle de golf', 'golf'], [120, 'Clé de rover', 'cle'], [350, 'Canette', 'canette'],
  [900, 'Clé à molette', 'cle'], [2500, 'Boîte de conserve', 'canette'], [6000, 'Casque perdu', 'casque'], [2e4, 'Pneu de rover', 'pneu'], [6e4, 'Fût de carburant', 'fut'], [1.5e5, 'Caisse de ravitaillement', 'caisse'], [4e5, 'Rover', 'rover'], [1.4e6, 'Voiture', 'voiture'], [5e6, 'Satellite', 'satellite'], [2e7, 'Capsule', 'capsule'],
  [1e8, 'Fusée', 'fusee'], [4e8, 'Station spatiale', 'station'], [3e9, 'Fusée géante', 'fusee'], [1e10, 'Tour Eiffel', 'tour'], [4e11, 'Gratte-ciel', 'immeuble'], [6e12, 'Grande Pyramide', 'pyramide'], [2e14, 'Colline', 'mont'], [1e16, 'Montagne', 'mont'], [1e18, 'Comète', 'comete'], [1e20, 'Astéroïde', 'asteroide'], [1e23, 'Planète naine', 'pluton'],
  [7e25, 'Autre Lune', 'lune'], [6e26, 'Mars', 'mars'], [6e27, 'Terre', 'terre'], [1e29, 'Neptune', 'neptune'], [5.7e29, 'Saturne', 'saturne'], [1.9e30, 'Jupiter', 'jupiter'], [2e32, 'Naine rouge', 'naine'], [2e33, 'Soleil', 'soleil'], [4e34, 'Géante bleue', 'geante'], [2e36, 'Trou noir', 'trou'], [1e38, 'Nébuleuse', 'nebuleuse'], [8e39, 'Trou noir géant', 'trou'], [1e42, 'Galaxie naine', 'galaxie'], [2e45, 'Voie lactée', 'galaxie'], [1e48, 'Amas de galaxies', 'amas'], [1e51, 'Superamas', 'amas'], [1e56, 'Univers observable', 'univers'],
  [1e60, 'Univers d’à côté', 'univers'], [1e64, 'Grappe d’univers', 'multivers'], [1e68, 'Multivers', 'multivers'], [1e72, 'Univers en conserve', 'canette'], [1e76, 'Dé de la réalité', 'de'], [1e80, 'Bille des dieux', 'bille'], [1e84, 'Cube du temps', 'cube'], [1e88, 'Big Bang en bocal', 'bocal'], [1e92, 'Sablier éternel', 'sablier'], [1e96, 'Écrou de l’espace-temps', 'vis'], [1e100, 'Gogol de poussière', 'mouton'], [1e104, 'Pièce de l’infini', 'piece'], [1e108, 'Casque du Créateur', 'casque'], [1e112, 'Clé de l’Univers', 'cle'], [1e116, 'Dé du destin', 'de'], [1e120, 'Trou noir de trous noirs', 'trou'], [1e126, 'La Poussière ultime', 'mouton'],
].map(([m, n, g]) => ({ m, n, g }));
export const lootAt = w => { let b = 0, d = 1e9; for (let i = 0; i < LOOT.length; i++) { const q = Math.abs(Math.log(LOOT[i].m / w)); if (q < d) { d = q; b = i; } } return b; };
// Contenu d'un secteur au rang L : [x, z, poids, sorte, angle]. Les 2 premiers sont trop lourds pour ce rang : de quoi donner envie du suivant.
export function lootOf(sx, sz, L) {
  const r = seeded(hash(sx, sz, 900 + L) * 1e9 | 0), c = CAP[L], up = CAP[Math.min(L + 1, CAP.length - 1)] / c, o = [], n = 11 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const w = i < 2 ? c * (1.08 + r() * Math.min(up, 6) * 0.9) : c * (0.05 + 0.95 * r() ** 1.3); o.push([sx * SEC + (r() - 0.5) * (SEC - 3), sz * SEC + (r() - 0.5) * (SEC - 3), w, lootAt(w), r() * 6.28]); }
  return o;
}

// Tout le reste du monde se calcule à partir des coordonnées : sans fin, et toujours pareil au même endroit.
export function hash(i, j, s) { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
export function seeded(s) { let a = (s * 2654435761) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const KIND = ['Mer', 'Lac', 'Baie', 'Océan', 'Plaine', 'Golfe', 'Marais'], OF = ['des Pluies', 'des Songes', 'des Tempêtes', 'du Nectar', 'des Crises', 'du Sommeil', 'de l’Oubli', 'du Froid', 'des Vapeurs', 'des Miettes', 'des Chaussettes', 'du Dimanche', 'des Moutons', 'du Grenier', 'des Paillettes', 'du Savon', 'des Bulles', 'du Placard', 'des Plumeaux', 'de l’Éponge', 'du Citron', 'des Étincelles', 'du Tapis', 'de la Vaisselle', 'des Serpillières'];
// couleurs des régions : teinte, saturation, clarté de la poussière
const LOOKS = [[250, 0.05, 0.47], [212, 0.22, 0.42], [18, 0.28, 0.42], [268, 0.22, 0.42], [38, 0.32, 0.45], [168, 0.2, 0.38], [345, 0.24, 0.44], [225, 0.12, 0.27], [250, 0.05, 0.47], [28, 0.12, 0.5]];
const RGB = LOOKS.map(([h, s, l]) => [0, 8, 4].map(n => { const k = (n + h / 30) % 12, c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.sqrt(c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); })); // racine de la couleur linéaire
const REG = 170, site = (i, j) => (!i && !j ? [0, 0, 0] : [(i + (hash(i, j, 51) - 0.5) * 0.7) * REG, (j + (hash(i, j, 52) - 0.5) * 0.7) * REG, Math.floor(hash(i, j, 53) * LOOKS.length)]);
const ds = new Float64Array(9), ls = new Int32Array(9);
export function look(x, z, out) { const i = Math.round(x / REG), j = Math.round(z / REG); let m = 1e9, w = 0; for (let n = 0; n < 9; n++) { const s = site(i + n % 3 - 1, j + (n / 3 | 0) - 1), d = Math.hypot(s[0] - x, s[1] - z); ds[n] = d; ls[n] = s[2]; if (d < m) m = d; } out[0] = out[1] = out[2] = 0; for (let n = 0; n < 9; n++) { const k = Math.max(0, 1 - (ds[n] - m) / 34); if (!k) continue; w += k; const c = RGB[ls[n]]; out[0] += c[0] * k; out[1] += c[1] * k; out[2] += c[2] * k; } out[0] /= w; out[1] /= w; out[2] /= w; return out; }
export function region(x, z) { const i = Math.round(x / REG), j = Math.round(z / REG); let m = 1e9, b = [0, 0]; for (let n = 0; n < 9; n++) { const a = i + n % 3 - 1, c = j + (n / 3 | 0) - 1, s = site(a, c), d = Math.hypot(s[0] - x, s[1] - z); if (d < m) { m = d; b = [a, c]; } } return !b[0] && !b[1] ? 'Mer de la Tranquillité' : `${KIND[Math.floor(hash(b[0], b[1], 54) * KIND.length)]} ${OF[Math.floor(hash(b[0], b[1], 55) * OF.length)]}`; }
// Secteurs dans l'ordre, en spirale autour de la base (sert aux robots et aux anciennes parties)
export function ringOf(d) { if (!d) return [[0, 0]]; const o = []; for (let i = -d; i < d; i++) o.push([i, -d], [d, i], [-i, d], [-d, -i]); return o.sort((a, b) => Math.atan2(a[0], a[1]) - Math.atan2(b[0], b[1])); }
