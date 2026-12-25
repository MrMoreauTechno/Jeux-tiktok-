// Règles et prix du jeu. Aucun rendu ici : ce fichier peut tourner seul dans Node pour simuler une partie.
// 1 unité de poussière = 1 m² nettoyé = 10 g.

// w : largeur de brosse, bag : bac, sp : vitesse, reach : distance entre le joueur et la brosse, cam : recul de la caméra
export const TOOLS = [
  { id: 'dents', n: 'Brosse à dents', d: 'Officielle, règlementaire, ridicule.', cost: 0, w: 0.75, bag: 35, sp: 4.6, reach: 1.45, cam: 6.4 },
  { id: 'ongles', n: 'Brosse à ongles', d: 'Un peu plus large. Un tout petit peu.', cost: 30, w: 1.15, bag: 70, sp: 4.8, reach: 1.35, cam: 6.7 },
  { id: 'balayette', n: 'Balayette', d: 'Enfin un vrai coup de poignet.', cost: 140, w: 1.7, bag: 150, sp: 5, reach: 1.5, cam: 7.2 },
  { id: 'balai', n: 'Grand balai', d: 'Le manche télescopique change tout.', cost: 520, w: 2.5, bag: 320, sp: 5.2, reach: 1.9, cam: 8 },
  { id: 'laveuse', n: 'Autolaveuse', d: 'Deux disques qui tournent à fond.', cost: 2200, w: 3.5, bag: 800, sp: 5.6, reach: 1.9, cam: 9 },
  { id: 'tornade', n: 'Rouleau Tornade', d: 'Un rouleau à moteur, large comme une voiture.', cost: 9000, w: 4.8, bag: 1900, sp: 6.2, reach: 1.8, cam: 10.4 },
  { id: 'moto', n: 'Moto-balai', d: 'Les gaz à fond, la poussière derrière.', cost: 55000, w: 5.8, bag: 4500, sp: 10, reach: -2.3, cam: 11.5, ride: 1, turn: 3.2, r: 0.9 },
  { id: 'camion', n: 'Camion-balai', d: 'Six tonnes de propreté.', cost: 350000, w: 8.4, bag: 12000, sp: 9.5, reach: 3.1, cam: 17, ride: 1, turn: 2.1, r: 1.8 },
  { id: 'titan', n: 'Titan', d: 'Un rouleau de 13 mètres au bout d’une grue.', cost: 2400000, w: 13, bag: 40000, sp: 9, reach: 8.2, cam: 27, ride: 1, turn: 1.5, r: 3 },
];
// m : part de valeur ajoutée par niveau
export const MACHINES = [
  { id: 'broyeur', n: 'Broyeur', d: 'Poussière en poudre fine', cost: 400, m: 0.4 },
  { id: 'four', n: 'Four à verre', d: 'Poudre fondue en verre', cost: 2500, m: 0.7 },
  { id: 'presse', n: 'Presse', d: 'Verre moulé en lentilles', cost: 24000, m: 1.1 },
  { id: 'labo', n: 'Labo', d: 'Lentilles gravées en puces', cost: 190000, m: 1.8 },
  { id: 'fusee', n: 'Atelier spatial', d: 'Puces montées en satellites', cost: 1400000, m: 3 },
];
// max absent : amélioration infinie
export const UPS = [
  { id: 'bac', tab: 'combi', n: 'Bac extensible', cost: 45, k: 1.62, t: l => `Bac +${Math.round((bagMul(l) - 1) * 100)} %` },
  { id: 'poils', tab: 'combi', n: 'Poils plus longs', cost: 90, k: 2.1, max: 10, t: l => `Brosse +${l * 6} % de largeur` },
  { id: 'bottes', tab: 'combi', n: 'Bottes à ressort', cost: 70, k: 1.95, max: 10, t: l => `Vitesse +${l * 6} %` },
  { id: 'semelles', tab: 'combi', n: 'Semelles-brosses', cost: 110, k: 2.2, max: 10, t: l => `Chaque saut nettoie ${stomp(l).toFixed(1).replace('.', ',')} m autour de toi` },
  { id: 'jet', tab: 'combi', n: 'Jetpack', cost: 180, k: 2, max: 8, t: l => `Garde le bouton de saut appuyé : ${(0.7 * l).toFixed(1).replace('.', ',')} s de vol` },
  { id: 'radar', tab: 'combi', n: 'Radar à épaves', cost: 350, k: 2.4, max: 6, t: l => `Montre sur la carte les épaves à ${(l + 1) * SEC * 2} m` },
  { id: 'rayon', tab: 'combi', n: 'Rayon de collecte', cost: 260, k: 2.3, max: 8, t: l => `Vend ton bac plein à distance, toutes les ${beamCd(l)} s` },
  { id: 'recherche', tab: 'combi', n: 'Recherche', cost: 160, k: 1.8, t: l => `Toute la poussière vaut +${l * 15} %` },
  { id: 'robot', tab: 'robots', n: 'Robot araignée', cost: 240, k: 2.3, max: 12, t: l => `${l} robot${l > 1 ? 's' : ''} qui nettoie${l > 1 ? 'nt' : ''} tout seul${l > 1 ? 's' : ''}` },
  { id: 'rvit', tab: 'robots', n: 'Pattes rapides', cost: 450, k: 2, max: 12, need: 'robot', t: l => `Robots +${l * 12} % de vitesse` },
  { id: 'rlarg', tab: 'robots', n: 'Pieds larges', cost: 600, k: 2.1, max: 10, need: 'robot', t: l => `Robots +${l * 15} % de largeur` },
];
export const SEC = 32; // côté d'un secteur, en mètres
export const bagMul = l => Math.pow(1.3, l);
export const stomp = l => (l ? 1.5 + l * 0.5 : 0);
export const beamCd = l => [0, 40, 30, 22, 16, 12, 8, 5, 2][l];
export const cost = (u, l) => Math.round(u.cost * Math.pow(u.k, l));
export const machCost = (m, l) => Math.round(m.cost * Math.pow(1.9, l));

export const newGame = () => ({ v: 2, money: 0, earned: 0, tool: 0, best: 0, up: {}, mach: {}, bag: 0, bagV: 0, belt: 0, time: 0, area: 0, done: 0, crowns: 0, wrecks: 0, tuto: 0, seen: Date.now() });
export const lv = (S, id) => S.up[id] || 0;
export const bagCap = S => Math.round(TOOLS[S.tool].bag * bagMul(lv(S, 'bac')));
export const width = S => TOOLS[S.tool].w * (1 + 0.06 * lv(S, 'poils'));
export const speed = S => TOOLS[S.tool].sp * (1 + 0.06 * lv(S, 'bottes'));
// Plus on va loin, plus la poussière est riche (d = distance à la base, en secteurs)
export const rich = d => Math.pow(1 + d, 1.35);
// Une couronne = tous les secteurs à la même distance de la base. La finir augmente la valeur de tout, pour toujours.
export const CROWN = 1.35;
export const crownMul = S => Math.pow(CROWN, S.crowns);
export const value = S => crownMul(S) * (1 + 0.15 * lv(S, 'recherche'));
export const factory = S => MACHINES.reduce((a, m) => a + (S.mach[m.id] || 0) * m.m, 0); // valeur ajoutée par l'usine
export const robotW = S => 1.7 * (1 + 0.15 * lv(S, 'rlarg'));
export const robotV = S => 2.1 * (1 + 0.12 * lv(S, 'rvit'));
export const sectorBonus = (S, d) => Math.round(260 * rich(d) * value(S));
export const crownBonus = (S, d) => Math.round(1500 * d * rich(d) * value(S));
export const wreckBonus = (S, d) => Math.round(420 * rich(d) * value(S) * (1 + S.best * 0.3));

const SUF = ['', 'k', 'M', 'Md', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞';
  if (n < 1e4) return Math.floor(n).toLocaleString('fr-FR').replace(/\s/g, '\u202f');
  const e = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (e >= SUF.length) return n.toExponential(1).replace('.', ',').replace('e+', 'e');
  const v = n / 10 ** (e * 3);
  return (v < 100 ? (Math.floor(v * 10) / 10).toString().replace('.', ',') : Math.floor(v)) + '\u202f' + SUF[e];
}
export const kg = u => (u < 100 ? `${Math.floor(u) * 10} g` : u < 1e5 ? `${(u / 100).toFixed(u < 1000 ? 2 : 1).replace('.', ',')} kg` : `${(u / 1e5).toFixed(1).replace('.', ',')} t`);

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
