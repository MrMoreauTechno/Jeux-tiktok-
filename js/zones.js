// Zones : les 4 premières sont dessinées à la main, toutes les suivantes sont générées à partir de leur numéro.
export function seeded(n) { let a = (n + 1) * 0x9E3779B1 >>> 0; return () => { a = a + 0x6D2B79F5 >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const FIRST = [
  { name: 'Pétrole', kind: 'can', col: ['#e2303a', '#b81d2b'], crowd: 110, pump: 1, liquid: ['#141b2b', '#27324b', '#46587c'], item: 'bidons' },
  { name: 'Acier', kind: 'ingot', col: ['#b9c6d6', '#e8f0f8'], crowd: 130, liquid: ['#aab8c8', '#e3ebf3', '#ffffff'], rock: '#8d9aa8', furnace: ['#f0762c', '#ffd23c'], item: 'lingots' },
  { name: 'Or', kind: 'ingot', col: ['#ffc21f', '#ffe27a'], crowd: 140, liquid: ['#f08a00', '#ffc922', '#fff2a0'], rock: '#ffb81c', furnace: ['#d8443c', '#ffc93c'], item: 'lingots d’or' },
  { name: 'Cristal', kind: 'gem', col: ['#c04bff', '#ec9bff'], crowd: 150, liquid: ['#7a1fd0', '#c45cff', '#ffd0ff'], rock: '#a94df0', furnace: ['#6a4be0', '#ff8ae0'], item: 'cristaux' },
];
const BASE = [ // nom, teinte, saturation, luminosité, objet vendu
  ['Slime', 105, 80, 48, 'jar'], ['Lave', 14, 95, 50, 'cube'], ['Miel', 40, 95, 50, 'jar'], ['Mercure', 210, 18, 66, 'barrel'], ['Jade', 155, 62, 40, 'gem'], ['Rubis', 350, 85, 45, 'gem'], ['Saphir', 222, 88, 52, 'gem'],
  ['Chocolat', 22, 58, 28, 'ingot'], ['Plasma', 300, 92, 58, 'barrel'], ['Néon', 170, 95, 50, 'disc'], ['Ambre', 32, 92, 46, 'gem'], ['Menthe', 160, 60, 64, 'cube'], ['Cuivre', 20, 66, 48, 'ingot'], ['Corail', 8, 85, 64, 'disc'],
  ['Encre', 245, 55, 24, 'can'], ['Nectar', 325, 85, 62, 'jar'], ['Glace', 195, 82, 72, 'cube'], ['Magma', 4, 90, 40, 'barrel'], ['Obsidienne', 270, 30, 24, 'ingot'], ['Perle', 340, 35, 82, 'disc']];
const ADJ = ['cosmique', 'solaire', 'lunaire', 'électrique', 'magique', 'fantôme', 'quantique', 'arctique', 'volcanique', 'galactique', 'toxique', 'mystique', 'nucléaire', 'féerique', 'stellaire'];
const ITEM = { jar: 'bocaux', cube: 'cubes', barrel: 'barils', gem: 'cristaux', ingot: 'lingots', disc: 'palets', can: 'bidons' };
export const TRAITS = [
  { n: 'Foule généreuse', pay: 1.5 }, { n: 'Fuites en série', leak: 0.5 }, { n: 'Invités en or', vip: 0.2 }, { n: 'Haute pression', rate: 1.6 }, { n: 'Soldes', price: 0.7 }, { n: 'Clients pressés', serve: 1.6 }];
export const BIOMES = [ // teinte du sol, de l'herbe, arbres
  { sand: '#ffffff', grass: '#ffffff', fog: '#5aa757', tree: ['#3f9a55', '#4fb164', '#6ccb78'] }, { sand: '#fff0c8', grass: '#ffd68a', fog: '#c8a050', tree: ['#d9772c', '#f0983a', '#ffc05c'] },
  { sand: '#e4eefc', grass: '#cfe6ff', fog: '#a8c8dc', tree: ['#8fc4d8', '#b8dfec', '#eefaff'] }, { sand: '#e6c8f0', grass: '#a884ff', fog: '#7a62b8', tree: ['#a63fc0', '#d05cd8', '#ff9ae8'] },
  { sand: '#b8a8a4', grass: '#806a72', fog: '#54464c', tree: ['#7a2c2c', '#b03a2c', '#f0642c'] }, { sand: '#d2ffe8', grass: '#58e0d0', fog: '#3ca89c', tree: ['#1f8fa8', '#2fb8c0', '#7cf0dc'] }];
// Chaque matière vaut plus que la précédente, et l'écart grandit : x1,2 puis x1,3 puis x1,4...
export const gain = k => k ? 1.1 + k * 0.1 : 1;
const M = [10]; export function value(k) { while (M.length <= k) M.push(Math.min(1e290, M[M.length - 1] * gain(M.length))); return M[k]; }
const cache = new Map();
export function zone(k) {
  if (cache.has(k)) return cache.get(k);
  const r = seeded(k); let d;
  if (k < 4) d = { ...FIRST[k] };
  else {
    const [n, h0, s, l, kind] = BASE[(k * 7 + 3) % 20], h = h0 + (r() - 0.5) * 34, H = (dh, ds, dl) => `hsl(${Math.round((h + dh + 360) % 360)}, ${Math.round(Math.max(5, Math.min(100, s + ds)))}%, ${Math.round(Math.max(8, Math.min(92, l + dl)))}%)`;
    d = { name: `${n} ${ADJ[Math.floor(r() * ADJ.length)]}`, kind, col: [H(0, 0, 4), H(8, 0, 22)], crowd: 120 + Math.floor(r() * 4) * 10, pump: r() < 0.4, liquid: [H(-8, 5, -10), H(8, 0, 8), H(14, 0, 32)], rock: H(0, -8, 0), furnace: [H(180, 10, 52 - l), H(150, 20, 62 - l)], item: ITEM[kind] };
  }
  d.k = k; d.mult = Math.round(value(k)); d.biome = BIOMES[Math.floor(k / 4) % BIOMES.length]; d.trait = k > 1 && r() < 0.8 ? TRAITS[Math.floor(r() * TRAITS.length)] : null;
  // disposition de l'atelier : position de la pompe, du dépôt et tracé des tapis
  const j = k ? r() : 0.4, PX = k ? -0.1 + j : 0.35, PZ = k ? 1.9 + r() * 0.9 : 2.5, z1 = PZ - 1, z2 = PZ + 0.5, v = k ? Math.floor(r() * 3) : 0, w = k ? Math.floor(r() * 3) : 0;
  const A = [[[-5.2, z1], [-5.2, -2.7]], [[-5.3, z1], [-5.3, -0.7], [-2, -0.7], [-2, -2.9]], [[-4.2, z1], [-4.2, -0.5], [-5.4, -1.2], [-5.4, -2.9]]][v], B = [[[5.3, z2], [5.3, -2.7]], [[5.4, z2], [5.4, -0.7], [2.2, -0.7], [2.2, -2.9]], [[4, z2], [4, -0.3], [5.5, -1], [5.5, -2.9]]][w];
  d.L = { MX: -2.6, MZ: PZ + 1.1, PX, PZ, belts: [[[PX - 1.05, z1], ...A, [-3.6, -3.4], [-3.6, -5.3]], [[PX + 1.05, z2], ...B, [3.8, -3.4], [3.8, -5.3]]] };
  cache.set(k, d); return d;
}
const U = ['', 'K', 'M', 'Md', 'T'];
export function fmt(n) { n = Math.floor(n + 0.001); if (n < 10000) return String(n); let i = 0; while (n >= 1000 && i < 110) { n /= 1000; i++; } const u = U[i] ?? String.fromCharCode(97 + (i - 5) / 26 | 0, 97 + (i - 5) % 26); return (n < 100 ? n.toFixed(1).replace('.', ',').replace(',0', '') : Math.floor(n)) + u; }
