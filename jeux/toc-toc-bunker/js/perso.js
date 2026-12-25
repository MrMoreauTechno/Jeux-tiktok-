// Dessin des personnages, tout en vectoriel. Repère : pieds en (0,0), sommet du crâne vers y = -600, y vers le bas.
// Chaque personnage est découpé en morceaux (dos, jambes, corps, bras, tête) pour pouvoir l'animer.
const memo = new Map();
const P = d => { let p = memo.get(d); if (!p) memo.set(d, p = new Path2D(d)); return p; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const NUIT = '#2a1b3d';
const sombre = (c, t = .22) => mix(c, NUIT, t), clair = (c, t = .3) => mix(c, '#ffffff', t);
const encre = c => mix(c, '#1c1230', .68);

// remplit puis trace le contour ; o.ombre = chemin d'ombre (cel shading) découpé dans la forme
function forme(c, d, coul, o = {}) {
  const p = P(d);
  c.fillStyle = coul; c.fill(p);
  if (o.ombre || o.lumiere) {
    c.save(); c.clip(p);
    if (o.ombre) { c.fillStyle = sombre(coul, o.force ?? .2); c.fill(P(o.ombre)); }
    if (o.lumiere) { c.fillStyle = clair(coul, .32); c.fill(P(o.lumiere)); }
    c.restore();
  }
  if (o.trait !== 0) { c.strokeStyle = o.encre || encre(coul); c.lineWidth = o.trait || 3.4; c.stroke(p); }
}
function ligne(c, d, coul, l = 3) { c.strokeStyle = coul; c.lineWidth = l; c.stroke(P(d)); }
function rond(c, x, y, rx, ry, coul, trait) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = coul; c.fill(); if (trait) { c.strokeStyle = encre(coul); c.lineWidth = trait; c.stroke(); } }
const miroir = (c, f) => { f(1); c.save(); c.scale(-1, 1); f(-1); c.restore(); };

/* ---------- tenues : une par métier ---------- */
export const TENUES = {
  heros:        { haut: 'veste', bas: 'pantalon', c1: '#4a6b8a', c2: '#e8dcc4', c3: '#4b4338', tete: '' },
  enfant:       { haut: 'pull', bas: 'pantalon', c1: '#f2a65a', c2: '#fff3df', c3: '#4f6f8f', tete: '' },
  enfant2:      { haut: 'salopette', bas: 'pantalon', c1: '#fff0c8', c2: '#5f9f8a', c3: '#5f9f8a', tete: '', court: 1 },
  apprenti:     { haut: 'salopette', bas: 'pantalon', c1: '#e9e2d0', c2: '#8a5a44', c3: '#8a5a44', tete: '', court: 1, ceinture: 1 },
  explorateur:  { haut: 'veste', bas: 'pantalon', c1: '#6a7f4f', c2: '#f2e6c9', c3: '#5b4a3a', tete: 'aventure', sac: 1 },
  agricultrice: { haut: 'salopette', bas: 'pantalon', c1: '#f0c04a', c2: '#4f78b0', c3: '#4f78b0', tete: 'paille', court: 1 },
  boulangere:   { haut: 'chemise', bas: 'jupe', c1: '#fff3df', c2: '#d9824a', c3: '#a8643e', tablier: '#ffffff', tete: 'toque', court: 1 },
  puisatiere:   { haut: 'combi', bas: 'pantalon', c1: '#3fa7c9', c2: '#ffe08a', c3: '#3fa7c9', tete: 'foulard' },
  mineuse:      { haut: 'salopette', bas: 'pantalon', c1: '#c25a48', c2: '#6a5a4e', c3: '#6a5a4e', tete: 'mine', court: 1 },
  eleveuse:     { haut: 'chemise', bas: 'jupe', c1: '#e86f6f', c2: '#fff0d8', c3: '#5d7f59', tablier: '#f4e3c1', tete: 'foulard', court: 1 },
  mecano:       { haut: 'combi', bas: 'pantalon', c1: '#e07b39', c2: '#3b3f4d', c3: '#e07b39', tete: 'goggles', court: 1, ceinture: 1 },
  cuisiniere:   { haut: 'chef', bas: 'pantalon', c1: '#fff6ee', c2: '#d64545', c3: '#434a5c', tete: 'bandana' },
  herboriste:   { haut: 'robe', bas: 'jupe', c1: '#6fa86a', c2: '#e9e2b8', c3: '#5a8f58', tete: 'feuilles', ceinture: 1 },
  medecin:      { haut: 'labo', bas: 'pantalon', c1: '#f7fbff', c2: '#4bb3a7', c3: '#3d5f7a', tete: '', stetho: 1 },
  couturiere:   { haut: 'pull', bas: 'jupe', c1: '#b86fb0', c2: '#ffe9f4', c3: '#59427a', tete: 'beret', metre: 1 },
  electricienne:{ haut: 'combi', bas: 'pantalon', c1: '#f3c433', c2: '#2f3a55', c3: '#f3c433', tete: 'casquette', ceinture: 1 },
  gardienne:    { haut: 'armure', bas: 'pantalon', c1: '#7f8fa8', c2: '#c44747', c3: '#39435a', tete: 'bandeau' },
  exploratrice: { haut: 'veste', bas: 'pantalon', c1: '#a9793f', c2: '#f2e6c9', c3: '#5f6a45', tete: 'aventure', sac: 1 },
  musicienne:   { haut: 'veste', bas: 'pantalon', c1: '#d8437a', c2: '#2b2540', c3: '#2f2947', tete: 'casque' },
  patissiere:   { haut: 'chemise', bas: 'jupe', c1: '#ffd9e5', c2: '#ff8fb3', c3: '#8a5a7a', tablier: '#fff7fa', tete: 'noeud', court: 1 },
  roboticienne: { haut: 'labo', bas: 'pantalon', c1: '#dfe7f5', c2: '#6a5be0', c3: '#343a5e', tete: 'visiere' },
  astronome:    { haut: 'robe', bas: 'jupe', c1: '#343f8f', c2: '#ffd76a', c3: '#2a3377', tete: 'etoiles', cape: '#252b66' },
  apicultrice:  { haut: 'chemise', bas: 'pantalon', c1: '#fdf3cf', c2: '#e6a92e', c3: '#8c7a4a', tete: 'paille', tablier: '#f2c14e' },
  alchimiste:   { haut: 'robe', bas: 'jupe', c1: '#6b3fa0', c2: '#7ee0c0', c3: '#542f82', tete: 'sorciere', cape: '#43246b', ceinture: 1 },
  bibliothecaire:{ haut: 'pull', bas: 'jupe', c1: '#8c4a3c', c2: '#f4e7cf', c3: '#4b5a4a', tete: 'lunettes' },
};

/* ---------- morceaux ---------- */
const CORPS = 'M-15-478 L-15-460 Q-48-454 -53-436 L-43-398 Q-35-375 -32-352 Q-37-322 -46-292 L46-292 Q37-322 32-352 Q35-375 43-398 L53-436 Q48-454 15-460 L15-478Z';
const HAUT = 'M-22-461 Q-50-455 -55-436 L-44-398 Q-36-375 -33-352 Q-38-322 -47-290 L47-290 Q38-322 33-352 Q36-375 44-398 L55-436 Q50-455 22-461 Q0-440 -22-461Z';
const HAUT_H = 'M-24-463 Q-60-458 -68-436 L-52-398 Q-46-372 -44-350 Q-44-320 -48-288 L48-288 Q44-320 44-350 Q46-372 52-398 L68-436 Q60-458 24-463 Q0-440 -24-463Z';
const OMBRE_G = 'M-90-480 L-20-480 Q-32-400 -18-350 Q-24-320 -26-280 L-90-280Z';

function dos(c, L, T) {
  const h = L.poil, S = L.sp;
  // ailes et queues
  if (S === 'abeille' || S === 'fee') miroir(c, () => {
    c.globalAlpha = .72;
    forme(c, 'M20-420 C70-540 160-540 150-470 C145-420 70-395 20-420Z', '#d9f3ff', { trait: 3, encre: '#7fb2d6' });
    forme(c, 'M20-410 C80-420 130-380 105-345 C85-325 40-370 20-410Z', '#c4e8ff', { trait: 3, encre: '#7fb2d6' });
    c.globalAlpha = 1;
  });
  if (S === 'oiseau') miroir(c, () => forme(c, 'M20-430 C70-500 150-500 158-430 C160-370 150-300 120-250 C118-290 108-300 100-270 C95-310 85-320 76-290 C70-340 40-380 20-430Z', L.poil2, { ombre: 'M20-430 C80-440 120-400 120-250 L0-250Z' }));
  if (S === 'dragonne') miroir(c, () => forme(c, 'M20-420 C60-520 120-545 160-520 C140-490 145-460 160-430 C130-440 112-425 112-395 C90-420 66-415 60-385 C50-400 32-405 20-420Z', L.marque, { ombre: 'M20-420 L160-430 L60-380Z' }));
  if (S === 'chatte') forme(c, 'M20-300 C120-270 130-360 108-410 C98-436 122-446 134-420 C162-350 140-230 20-262Z', h, { ombre: 'M20-262 C100-250 150-300 140-400 L160-240Z' });
  if (S === 'renarde') { forme(c, 'M10-300 C70-330 90-400 140-410 C185-400 190-300 150-240 C110-190 50-210 10-262Z', h, { ombre: 'M10-262 C90-250 150-280 175-380 L190-200 L40-190Z' }); forme(c, 'M140-410 C185-400 192-340 172-300 C160-330 135-330 122-352 C130-370 132-395 140-410Z', '#fff6ea'); }
  if (S === 'louve') { forme(c, 'M10-300 C60-300 110-300 130-250 C140-200 120-150 90-130 C80-190 50-240 10-262Z', h, { ombre: 'M10-262 C70-250 110-200 90-130 L60-130Z' }); }
  if (S === 'dragonne') forme(c, 'M14-300 C90-280 120-200 100-120 L128-96 L84-86 L74-128 C80-190 60-240 14-256Z', L.peau2, { ombre: 'M14-256 C60-240 90-190 80-100 L60-100Z' });
  if (S === 'ondine') forme(c, 'M20-300 C80-280 90-220 84-180 L130-140 L86-146 L60-110 L66-170 C66-210 50-240 20-262Z', L.peau2);
  if (T.cape) forme(c, 'M-50-452 C-84-330 -92-200 -98-96 Q0-70 98-96 C92-200 84-330 50-452Z', T.cape, { ombre: 'M-98-96 Q-60-260 -30-452 L30-452 Q50-260 40-80 L-98-60Z' });
  if (T.sac) forme(c, 'M-60-440 Q-66-300 -56-290 L56-290 Q66-300 60-440 Q40-462 0-462 Q-40-462 -60-440Z', '#7a5230', { ombre: OMBRE_G });
}

const DOS_CHEVEUX = {
  long: ['M-52-560 C-66-480 -68-420 -62-352 Q-40-336 -20-350 Q0-338 20-350 Q40-336 62-352 C68-420 66-480 52-560Z', 'M-62-352 C-50-430 -40-480 -34-520 L34-520 C30-470 24-420 20-350 L-20-330Z'],
  treslong: ['M-52-560 C-70-470 -78-360 -72-262 Q-48-280 -30-256 Q0-276 30-256 Q48-280 72-262 C78-360 70-470 52-560Z', 'M-72-262 C-54-400 -40-480 -34-520 L34-520 C34-430 26-340 30-240 L-40-240Z'],
  ondule: ['M-52-560 C-78-520 -58-492 -76-458 C-88-424 -62-404 -72-368 Q-44-350 -22-372 Q0-352 22-372 Q44-350 72-368 C62-404 88-424 76-458 C58-492 78-520 52-560Z', 'M-72-368 C-50-440 -40-490 -34-520 L34-520 C40-470 12-420 22-372 L0-340Z'],
  carre: ['M-52-565 C-66-520 -64-490 -58-462 Q-30-452 0-456 Q30-452 58-462 C64-490 66-520 52-565Z', 'M-58-462 L-36-530 L36-530 L40-450Z'],
  demi: ['M-52-565 C-64-510 -62-470 -84-438 Q-58-424 -38-436 Q0-420 38-436 Q58-424 84-438 C62-470 64-510 52-565Z', 'M-84-438 L-36-530 L36-530 L36-424Z'],
  court: ['M-50-575 C-60-530 -54-500 -44-482 L44-482 C54-500 60-530 50-575Z', 'M-44-482 L-40-530 L40-530 L44-482Z'],
  afro: ['M-60-520 C-104-520 -112-580 -84-606 C-84-650 -36-668 0-654 C36-668 84-650 84-606 C112-580 104-520 60-520 Q50-490 30-486 L-30-486 Q-50-490 -60-520Z', 'M-90-540 C-60-560 -40-540 -30-486 L60-486 L110-560 L104-500 L-60-480Z'],
  chignon: ['M-22-600 C-46-640 -20-668 2-666 C30-666 44-636 22-600 L40-560 C54-520 48-498 38-486 L-38-486 C-48-498 -54-520 -40-560Z', 'M-38-486 L-34-530 L34-530 L38-486Z M-30-622 Q0-600 34-630 L20-596 L-20-596Z'],
  queue: ['M10-610 C70-650 108-600 104-530 C100-470 78-420 92-376 C60-384 44-430 52-480 C56-520 50-560 30-580Z M-48-570 C-56-530 -50-500 -40-484 L40-484 C50-500 56-530 48-570Z', 'M60-600 C84-560 64-480 92-376 L44-400 L30-580Z M-40-484 L-34-530 L34-530 L40-484Z'],
  tresse: ['M-52-565 C-62-520 -58-490 -46-474 L46-474 C58-490 62-520 52-565Z', 'M-46-474 L-36-530 L36-530 L46-474Z'],
};
export const COIFFES = Object.keys(DOS_CHEVEUX);
function cheveuxDos(c, L) {
  if (L.homme) return;
  const [d, o] = DOS_CHEVEUX[L.coiffe];
  forme(c, d, L.poil, { ombre: o, force: .3 });
  if (L.coiffe === 'long' || L.coiffe === 'treslong') { const y = L.coiffe === 'long' ? 0 : 60; ligne(c, `M-48-470 Q-54-420 -48${-370 + y} M46-470 Q52-420 46${-370 + y}`, sombre(L.poil, .35), 2.6); }
}

function jambe(c, L, T, cote) { // origine : hanche
  const pant = T.bas === 'pantalon' ? T.c3 : '#4a3f55';
  forme(c, 'M-22-6 Q-24 60 -17 140 L-14 236 L14 236 L18 140 Q24 60 22-6Z', pant, { ombre: 'M-30-10 L-4-10 Q-8 100 -2 240 L-30 240Z' });
  const b = L.homme ? '#5b4030' : mix(T.c3, '#4a2f28', .75);
  forme(c, 'M-17 206 L17 206 L17 262 Q34 272 34 290 L34 298 L-17 298Z', b, { ombre: 'M-20 200 L0 200 L-2 280 L40 290 L40 300 L-20 300Z' });
  ligne(c, 'M-17 288 L34 288', encre(b), 3); ligne(c, 'M-16 218 L16 218', clair(b, .35), 3);
}

function bras(c, L, T) { // origine : épaule, bras gauche de l'image ; le droit est le miroir
  const col = T.haut === 'salopette' ? T.c1 : T.haut === 'armure' ? T.c3 : T.c1, w = L.homme ? 1.15 : 1;
  c.save(); c.scale(w, 1);
  forme(c, 'M-9 140 L-8 164 Q-10 182 1 186 Q12 184 11 164 L9 140Z', L.peau, { ombre: 'M-12 140 L0 140 L-2 190 L-14 190Z' });
  if (T.court) {
    forme(c, 'M-11 70 L-9 152 L10 152 L13 70Z', L.peau, { ombre: 'M-14 60 L0 60 L0 156 L-14 156Z' });
    forme(c, 'M-13 6 Q-12-9 3-10 Q16-8 15 10 L16 88 Q2 94 -14 88Z', col, { ombre: 'M-16-10 L-2-10 L-2 96 L-16 96Z' });
    forme(c, 'M-15 80 L17 80 L17 94 L-15 94Z', clair(col, .25), { trait: 3 });
  } else {
    forme(c, 'M-13 6 Q-12-9 3-10 Q16-8 15 10 L15 84 L12 150 L-11 150 L-14 84Z', col, { ombre: 'M-16-10 L-2-10 L-1 156 L-16 156Z' });
    forme(c, 'M-12 138 L13 138 L13 152 L-12 152Z', T.haut === 'labo' ? col : clair(col, .22), { trait: 3 });
  }
  if (T.haut === 'armure') { forme(c, 'M-20 14 Q-20-18 4-18 Q24-14 22 16 Q0 26 -20 14Z', T.c1, { ombre: 'M-24-20 L-4-20 L-4 30 L-24 30Z', lumiere: 'M6-14 Q18-10 18 4 L10 4Z' }); forme(c, 'M-14 92 L15 92 L13 140 L-12 140Z', T.c1, { ombre: 'M-16 90 L0 90 L0 142 L-16 142Z' }); }
  if (T.haut === 'veste' && !L.homme) ligne(c, 'M-12 112 L13 112', T.c2, 5);
  if (L.sp === 'androide') ligne(c, 'M-7 158 L10 158', L.marque, 3);
  c.restore();
}

function corps(c, L, T) {
  const H = L.homme ? HAUT_H : HAUT, c1 = T.c1, c2 = T.c2;
  forme(c, 'M-15-490 L-15-458 Q0-436 15-458 L15-490Z', L.peau, { ombre: 'M-20-490 L20-490 L20-470 Q0-452 -20-474Z', force: .26 });
  if (T.bas === 'jupe') {
    const longue = 'M-36-330 Q-50-290 -58-220 Q-68-140 -74-84 Q0-62 74-84 Q68-140 58-220 Q50-290 36-330Z';
    forme(c, longue, T.c3, { ombre: 'M-80-60 Q-40-200 -34-330 L-16-330 Q-24-200 -30-60Z M14-60 Q12-200 8-300 Q26-200 40-60Z' });
    ligne(c, 'M-71-104 Q0-82 71-104', clair(T.c3, .4), 4);
  }
  switch (T.haut) {
    case 'salopette':
      forme(c, H, c1, { ombre: OMBRE_G });
      forme(c, 'M-28-420 L28-420 L30-372 Q38-352 38-330 L48-288 L-48-288 L-38-330 Q-38-352 -30-372Z', c2, { ombre: OMBRE_G });
      forme(c, 'M-30-458 L-18-460 L-16-412 L-27-412Z', c2, { trait: 3 }); forme(c, 'M30-458 L18-460 L16-412 L27-412Z', c2, { trait: 3 });
      rond(c, -21, -412, 5, 5, '#ffd76a', 2); rond(c, 21, -412, 5, 5, '#ffd76a', 2);
      forme(c, 'M-15-398 L15-398 L14-370 Q0-362 -14-370Z', clair(c2, .15), { trait: 2.6 }); break;
    case 'combi':
      forme(c, H, c1, { ombre: OMBRE_G }); ligne(c, 'M0-448 L0-292', encre(c1), 3);
      forme(c, 'M-24-463 L0-444 L-10-428 L-30-452Z', c2, { trait: 3 }); forme(c, 'M24-463 L0-444 L10-428 L30-452Z', c2, { trait: 3 });
      forme(c, 'M12-416 L34-416 L33-396 L13-396Z', clair(c1, .2), { trait: 2.6 }); break;
    case 'chef':
      forme(c, H, c1, { ombre: OMBRE_G, force: .13 }); ligne(c, 'M-16-452 Q-6-400 -8-292', encre(c1), 2.6);
      for (const y of [-420, -385, -350]) { rond(c, 0, y, 4.5, 4.5, c2, 2); rond(c, 18, y, 4.5, 4.5, c2, 2); }
      forme(c, 'M-24-464 Q0-436 24-464 L18-444 Q0-424 -18-444Z', c2, { trait: 3 }); break;
    case 'labo':
      forme(c, H, c2, { ombre: OMBRE_G });
      miroir(c, () => forme(c, 'M22-462 Q52-456 56-436 L46-396 L40-350 Q48-300 60-190 L16-180 L12-380Z', c1, { ombre: 'M12-400 L24-400 L30-180 L10-170Z', force: .13 }));
      miroir(c, () => forme(c, 'M20-463 L34-440 L14-396 L10-440Z', clair(c1, .5), { trait: 2.6 })); break;
    case 'armure':
      forme(c, H, T.c3, { ombre: OMBRE_G });
      forme(c, 'M-44-450 Q0-430 44-450 L42-398 Q34-374 32-352 L-32-352 Q-34-374 -42-398Z', c1, { ombre: OMBRE_G, lumiere: 'M20-440 L34-444 L32-400 L22-390Z' });
      ligne(c, 'M0-436 L0-354 M-36-384 Q0-370 36-384', encre(c1), 3);
      forme(c, 'M-36-352 L36-352 L46-300 L22-310 L0-286 L-22-310 L-46-300Z', c2, { ombre: OMBRE_G }); break;
    case 'robe':
      forme(c, H, c1, { ombre: OMBRE_G }); forme(c, 'M-22-462 L0-396 L22-462 L13-466 Q0-446 -13-466Z', c2, { trait: 3 });
      ligne(c, 'M-40-392 Q0-376 40-392', c2, 3); break;
    case 'pull':
      forme(c, H, c1, { ombre: OMBRE_G }); forme(c, 'M-24-466 Q0-446 24-466 L22-446 Q0-428 -22-446Z', c2, { trait: 3 });
      for (const y of [-404, -386]) ligne(c, `M-40${y} L-30${y - 9} L-20${y} L-10${y - 9} L0${y} L10${y - 9} L20${y} L30${y - 9} L40${y}`, c2, 3); break;
    case 'veste':
      forme(c, H, c2, { ombre: OMBRE_G });
      c.save(); if (L.homme) c.scale(1.18, 1);
      miroir(c, () => { forme(c, 'M22-462 Q52-456 55-436 L44-398 L36-352 L48-290 L18-290 L13-400Z', c1, { ombre: 'M10-440 L22-400 L26-280 L10-280Z' }); forme(c, 'M20-464 L36-446 L16-410 L10-440Z', clair(c1, .2), { trait: 2.6 }); });
      c.restore(); break;
    default:
      forme(c, H, c1, { ombre: OMBRE_G, force: .14 }); ligne(c, 'M0-446 L0-300', encre(c1), 2.4);
      for (const y of [-425, -395]) rond(c, 0, y, 3, 3, c2, 1.5);
      miroir(c, () => forme(c, 'M22-464 L30-446 L8-430 L0-446Z', clair(c1, .4), { trait: 2.6 }));
  }
  if (T.tablier) {
    const t = T.tablier;
    forme(c, 'M-24-424 L24-424 L28-352 L50-346 Q56-240 52-160 Q0-140 -52-160 Q-56-240 -50-346 L-28-352Z', t, { ombre: 'M-60-430 L-14-430 Q-26-300 -28-130 L-60-130Z', force: .14 });
    ligne(c, 'M-50-348 Q0-334 50-348', c2, 7); ligne(c, 'M-24-424 L-20-460 M24-424 L20-460', encre(t), 4);
    forme(c, 'M-24-300 L24-300 L22-256 Q0-244 -22-256Z', t, { trait: 2.6 }); ligne(c, 'M-24-292 L24-292', c2, 4);
  }
  if (T.ceinture) { forme(c, 'M-37-338 L37-338 L41-316 L-41-316Z', '#5b3a2a', { trait: 3 }); forme(c, 'M-9-340 L9-340 L9-314 L-9-314Z', '#ffd76a', { trait: 3 }); forme(c, 'M22-322 L40-322 L40-290 Q30-284 22-290Z', '#7a5230', { trait: 3 }); }
  if (T.stetho) { ligne(c, 'M-20-460 Q-26-410 -4-398 Q14-392 16-372 M20-460 Q22-420 4-400', '#34405a', 4.5); rond(c, 16, -368, 8, 8, '#cfd8e6', 3); }
  if (T.metre) { ligne(c, 'M-22-458 Q-30-420 -24-360', '#ffd94f', 7); ligne(c, 'M22-458 Q30-420 26-380', '#ffd94f', 7); }
  if (T.sac) miroir(c, () => ligne(c, 'M36-458 Q32-410 38-366', '#5b3a2a', 8));
  if (L.sp === 'plante') { miroir(c, () => forme(c, 'M20-462 Q44-478 58-450 Q40-444 20-462Z', '#6cc06a', { trait: 2.6 })); }
  if (L.coiffe === 'tresse' && !L.homme) { // tresse posée sur l'épaule
    const h = L.poil;
    for (let i = 0; i < 6; i++) { const x = 36 + (i % 2 ? 3 : -2) - i * 1.2, y = -474 + i * 19, r = 14 - i * .9; c.save(); c.translate(x, y); c.rotate(i % 2 ? .45 : -.45); rond(c, 0, 0, r, 12, i % 2 ? h : sombre(h, .1), 3); c.restore(); }
    forme(c, 'M22-366 L36-366 L32-338 Q26-330 22-340Z', h, { trait: 3 }); forme(c, 'M20-374 L38-374 L37-363 L21-363Z', T.c2, { trait: 2.6 });
  }
}

/* ---------- tête ---------- */
const VISAGE = 'M-45-562 C-48-526 -42-506 -22-490 Q-8-478 0-478 Q8-478 22-490 C42-506 48-526 45-562 C45-602 -45-602 -45-562Z';
const VISAGE_H = 'M-46-562 C-49-526 -45-504 -28-487 Q-14-475 0-475 Q14-475 28-487 C45-504 49-526 46-562 C46-602 -46-602 -46-562Z';
const FRANGES = {
  droite: 'M-53-530 C-62-600 -40-622 0-622 C40-622 62-600 53-530 L50-492 Q44-520 41-548 Q30-556 26-550 Q14-558 8-551 Q-4-558 -10-551 Q-22-558 -28-550 Q-36-556 -41-548 Q-44-520 -50-492Z',
  cote: 'M-53-530 C-62-600 -40-622 0-622 C42-622 62-598 53-530 L48-488 Q44-530 34-566 Q10-542 -34-544 Q-42-520 -48-486Z',
  rideau: 'M-53-530 C-62-600 -40-622 0-622 C40-622 62-600 53-530 L50-478 Q36-505 38-538 Q14-560 2-594 Q-12-560 -38-538 Q-36-505 -50-478Z',
  meches: 'M-53-530 C-62-600 -44-616 -22-618 L-10-632 L2-620 C42-622 62-600 53-530 L46-500 L40-548 L28-530 L18-560 L4-532 L-6-562 L-20-530 L-28-558 L-40-534 L-48-498Z',
  degage: 'M-50-540 C-60-602 -40-620 0-620 C40-620 60-602 50-540 L44-552 Q36-592 0-594 Q-36-592 -44-552Z',
  longue: 'M-53-530 C-62-600 -40-622 0-622 C40-622 62-600 53-530 L52-440 Q40-470 40-545 Q20-566 -8-598 Q-14-560 -40-546 Q-40-470 -52-440Z',
};
export const FRANGE_NOMS = Object.keys(FRANGES);

function oeil(c, L, etat, d) {
  const simple = L.homme || L.jeune, lash = simple ? '#33241c' : mix(L.poil, '#1a1026', .8);
  if (etat === 'ferme') { ligne(c, 'M10-530 Q22-521 34-531', lash, 4); return; }
  if (etat === 'joie') { ligne(c, 'M10-526 Q22-544 34-527', lash, 4.4); return; }
  c.save();
  const b = P(simple ? 'M11-533 Q22-547 33-534 Q31-520 22-519 Q13-520 11-533Z' : 'M8-534 Q21-553 36-533 Q34-516 22-514 Q11-516 8-534Z');
  c.fillStyle = L.sp === 'androide' ? '#e8f4ff' : '#fffdfb'; c.fill(b); c.clip(b);
  const g = c.createLinearGradient(0, -546, 0, -518); g.addColorStop(0, sombre(L.oeil, .5)); g.addColorStop(.55, L.oeil); g.addColorStop(1, clair(L.oeil, .5));
  c.fillStyle = g; c.beginPath(); c.ellipse(21.5, -531, simple ? 8.6 : 10, simple ? 12 : 14.5, 0, 0, 7); c.fill();
  c.fillStyle = sombre(L.oeil, .85);
  c.beginPath();
  if (['chatte', 'dragonne', 'renarde'].includes(L.sp)) c.ellipse(21.5, -531, 2.4, 9, 0, 0, 7); else c.ellipse(21.5, -532, 3.8, 5.4, 0, 0, 7);
  c.fill();
  c.fillStyle = 'rgba(40,20,60,.28)'; c.fillRect(5, -552, 34, 12);
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(21.5 - 3.2 * d, -537, 3.9, 4.6, 0, 0, 7); c.ellipse(21.5 + 3.8 * d, -523, 2.2, 2.4, 0, 0, 7); c.fill();
  c.restore();
  if (simple) ligne(c, 'M10-534 Q22-548 34-535', lash, 4);
  else { ligne(c, 'M7-534 Q21-556 37-532', lash, 5); ligne(c, 'M33-541 Q39-543 43-548 M36-535 Q41-536 45-539', lash, 3); ligne(c, 'M15-514 Q22-511 30-515', lash, 1.8); ligne(c, 'M13-551 Q22-558 32-549', sombre(L.peau, .35), 1.6); }
}

function oreilles(c, L) {
  const S = L.sp, h = L.poil;
  if (S === 'elfe' || S === 'fee' || S === 'plante') miroir(c, () => forme(c, 'M42-545 Q70-560 92-578 Q82-528 44-518Z', L.peau, { ombre: 'M50-528 Q70-545 86-566 L80-530Z' }));
  else if (S === 'ondine') miroir(c, () => { forme(c, 'M42-548 L84-582 L78-552 L94-538 L74-526 L78-504 L42-516Z', L.marque, { ombre: 'M42-520 L90-534 L78-500Z' }); ligne(c, 'M46-540 L76-566 M46-532 L82-538 M46-524 L70-512', encre(L.marque), 2.4); });
  else if (S === 'androide') miroir(c, () => { rond(c, 48, -532, 11, 15, '#c9d4e6', 3.4); rond(c, 50, -532, 5, 7, L.marque); ligne(c, 'M50-546 L56-600', '#8b9ab5', 4); rond(c, 56, -602, 5, 5, L.marque, 2); });
  else if (!['chatte', 'renarde', 'louve', 'lapine'].includes(S)) miroir(c, () => forme(c, 'M42-540 Q56-548 54-528 Q52-512 42-514Z', L.peau, { trait: 3 }));
}
function dessus(c, L) { // oreilles d'animaux, cornes, antennes : par-dessus les cheveux et les chapeaux
  const S = L.sp, h = L.poil;
  if (S === 'chatte') miroir(c, () => { forme(c, 'M14-612 L50-664 L56-588 Q38-606 14-612Z', h, { ombre: 'M36-600 L52-660 L60-580Z' }); forme(c, 'M28-616 L46-645 L49-602Z', '#ffc2cc', { trait: 0 }); });
  if (S === 'renarde') miroir(c, () => { forme(c, 'M12-612 L56-690 L62-584 Q38-606 12-612Z', h, { ombre: 'M40-600 L58-680 L70-580Z' }); forme(c, 'M30-618 L50-660 L53-600Z', '#fff1e2', { trait: 0 }); forme(c, 'M45-670 L56-690 L58-655Z', '#3a2430', { trait: 0 }); });
  if (S === 'louve') miroir(c, () => { forme(c, 'M10-612 L38-676 L62-590 Q38-608 10-612Z', h, { ombre: 'M34-600 L40-670 L66-580Z' }); forme(c, 'M26-618 L38-648 L50-604Z', mix(h, '#ffffff', .55), { trait: 0 }); });
  if (S === 'lapine') miroir(c, () => { forme(c, 'M8-610 C0-690 14-744 32-742 C52-738 50-670 38-602Z', h, { ombre: 'M28-600 C40-660 44-700 36-745 L60-720 L46-600Z' }); forme(c, 'M18-620 C14-680 20-722 30-722 C40-718 38-670 32-614Z', '#ffcfd6', { trait: 0 }); });
  if (S === 'alienne') miroir(c, () => { ligne(c, 'M18-612 Q24-660 46-672', encre(L.peau2), 8); ligne(c, 'M18-612 Q24-660 46-672', L.peau2, 4.5); rond(c, 48, -674, 9, 9, L.marque, 3); rond(c, 45, -677, 3, 3, '#fff'); });
  if (S === 'abeille') miroir(c, () => { ligne(c, 'M12-616 Q14-660 40-660', '#33241c', 5); rond(c, 42, -660, 7, 7, '#ffcf3f', 3); });
  if (S === 'dragonne') miroir(c, () => forme(c, 'M22-606 C30-650 60-660 74-692 C84-644 66-606 44-590Z', '#f2e2c0', { ombre: 'M36-596 C60-620 74-650 76-690 L90-640 L50-580Z' }));
  if (S === 'cornue') miroir(c, () => { forme(c, 'M20-608 C40-650 92-640 88-592 C86-566 60-566 62-584 C74-588 68-616 46-596Z', L.marque, { ombre: 'M40-596 C60-620 80-600 62-570 L90-560 L96-620Z' }); });
  if (S === 'fee') { ligne(c, 'M-40-588 Q0-616 40-588', '#7dbb63', 6); [-32, 0, 32].forEach((x, i) => { const y = -606 + Math.abs(x) * .4; for (let k = 0; k < 5; k++) rond(c, x + Math.cos(k * 1.257) * 6, y + Math.sin(k * 1.257) * 6, 5, 5, ['#ff9ec4', '#fff', '#ffd66b'][i]); rond(c, x, y, 4, 4, '#ffcf3f'); }); }
  if (S === 'plante') { forme(c, 'M0-618 C-34-640 -44-664 -34-684 C-8-678 2-650 0-618Z', '#6cc06a', { ombre: 'M0-618 L-34-684 L6-660Z' }); forme(c, 'M0-618 C34-634 48-652 44-676 C16-674 0-650 0-618Z', '#8ad97f', {}); }
  if (S === 'oiseau') miroir(c, () => { forme(c, 'M40-590 C70-612 84-640 82-664 C60-650 40-626 30-606Z', L.poil2, { trait: 3 }); forme(c, 'M46-576 C74-588 92-606 96-626 C70-622 52-606 40-590Z', L.marque, { trait: 3 }); });
  if (S === 'celeste') { c.save(); c.globalAlpha = .35; c.lineWidth = 16; c.strokeStyle = '#ffe89a'; c.beginPath(); c.ellipse(0, -668, 44, 12, 0, 0, 7); c.stroke(); c.restore(); c.lineWidth = 7; c.strokeStyle = '#ffd34d'; c.beginPath(); c.ellipse(0, -668, 44, 12, 0, 0, 7); c.stroke(); c.lineWidth = 2.5; c.strokeStyle = '#fff6d2'; c.stroke(); }
  if (S === 'cristal') [[-30, -612, -.5, 1], [-8, -622, -.1, 1.35], [16, -620, .25, 1.1], [36, -606, .7, .8]].forEach(([x, y, r, k]) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(k, k); forme(c, 'M-9 6 L-10-22 L0-44 L10-22 L9 6Z', L.marque, { ombre: 'M0-44 L0 10 L14 10 L14-30Z', lumiere: 'M-8 0 L-8-20 L-2-34 L-4 4Z', trait: 3 }); c.restore(); });
}
function chapeau(c, L, T) {
  const t = T.tete, c1 = T.c1, c2 = T.c2;
  if (t === 'paille') { forme(c, 'M-94-590 Q-70-612 -48-606 C-46-652 -30-662 0-662 C30-662 46-652 48-606 Q70-612 94-590 Q50-572 0-574 Q-50-572 -94-590Z', '#f1cf77', { ombre: 'M-94-590 Q0-560 94-590 L94-560 L-94-560Z M-48-606 L-24-606 L-20-662 L-60-662Z' }); ligne(c, 'M-47-610 Q0-592 47-610', '#d1574a', 9); ligne(c, 'M-30-642 Q0-632 30-642 M-70-592 Q0-580 70-592', '#caa04e', 2.4); }
  if (t === 'toque') { forme(c, 'M-40-592 L-42-622 C-80-630 -70-684 -36-676 C-26-704 26-704 36-676 C70-684 80-630 42-622 L40-592 Q0-580 -40-592Z', '#ffffff', { ombre: 'M-40-592 L-42-622 C-80-630 -70-684 -40-680 Q-30-640 -16-590Z', force: .12 }); ligne(c, 'M-41-618 Q0-606 41-618 M-14-660 L-12-626 M16-660 L14-626', '#a99dba', 2.6); }
  if (t === 'foulard') { forme(c, 'M-51-560 C-58-608 -36-628 0-628 C36-628 58-608 51-560 Q30-600 0-600 Q-30-600 -51-560Z', c2 === '#fff0d8' ? '#e86f6f' : '#ffb84f', { ombre: 'M-60-560 L-30-600 L-30-630 L-70-630Z' }); [-30, -8, 16, 36].forEach((x, i) => rond(c, x, i % 2 ? -616 : -606, 3.6, 3.6, '#fff')); forme(c, 'M44-584 L74-598 L68-576 L82-562 L48-566Z', c2 === '#fff0d8' ? '#e86f6f' : '#ffb84f', { trait: 3 }); }
  if (t === 'mine') { forme(c, 'M-58-586 C-58-640 -34-656 0-656 C34-656 58-640 58-586 Q0-600 -58-586Z', '#f5b52e', { ombre: 'M-60-580 L-30-600 L-26-660 L-70-660Z', lumiere: 'M14-648 Q36-642 42-620 L30-622Z' }); forme(c, 'M-66-588 Q0-608 66-588 L64-576 Q0-594 -64-576Z', '#e09a1c', { trait: 3 }); rond(c, 0, -620, 15, 15, '#5a6072', 3.4); rond(c, 0, -620, 9, 9, '#fff6b8'); }
  if (t === 'goggles') { ligne(c, 'M-52-588 Q0-612 52-588', '#4b3426', 10); miroir(c, () => { rond(c, 20, -604, 17, 15, '#8a5a34', 3.4); rond(c, 20, -604, 11, 10, '#8fe0f0', 2.4); ligne(c, 'M14-606 L20-611', '#fff', 3.4); }); }
  if (t === 'bandana') { forme(c, 'M-52-566 C-58-612 -36-630 0-630 C36-630 58-612 52-566 Q0-604 -52-566Z', c2, { ombre: 'M-60-560 L-24-600 L-26-634 L-70-630Z' }); }
  if (t === 'feuilles') { ligne(c, 'M-48-580 Q0-614 48-580', '#5b7a3c', 5); [-40, -22, -4, 14, 32].forEach((x, i) => { c.save(); c.translate(x + 4, -590 - (24 - Math.abs(x) * .5) * .5); c.rotate(-.7 + i * .35); forme(c, 'M0 4 Q-10-8 0-22 Q10-8 0 4Z', i % 2 ? '#9bd36c' : '#74b85a', { trait: 2.4 }); c.restore(); }); }
  if (t === 'beret') { forme(c, 'M-56-592 C-84-640 -30-664 10-654 C62-650 76-612 48-588 Q0-606 -56-592Z', '#d8436e', { ombre: 'M-60-586 Q-50-620 10-612 Q50-606 60-600 L40-580Z' }); ligne(c, 'M8-654 L12-668', '#8c2546', 5); }
  if (t === 'casquette') { forme(c, 'M-53-584 C-58-636 -34-648 0-648 C34-648 58-636 53-584 Q0-602 -53-584Z', c2, { ombre: 'M-60-580 L-28-600 L-26-650 L-70-650Z' }); forme(c, 'M-44-592 Q0-612 44-592 Q56-574 40-570 Q0-588 -40-570 Q-56-574 -44-592Z', c1, { trait: 3.4 }); forme(c, 'M4-640 L-10-618 L0-618 L-6-602 L12-624 L2-624Z', '#ffd94f', { trait: 2 }); }
  if (t === 'bandeau') { forme(c, 'M-52-584 Q0-608 52-584 L52-570 Q0-594 -52-570Z', c2, { trait: 3.4 }); forme(c, 'M50-582 L86-566 L78-556 L92-540 L50-568Z', c2, { trait: 3 }); }
  if (t === 'aventure') { forme(c, 'M-92-584 Q-64-606 -46-602 C-46-650 -34-664 -12-654 Q0-648 12-654 C34-664 46-650 46-602 Q64-606 92-584 Q0-570 -92-584Z', '#8a6238', { ombre: 'M-92-584 L92-584 L60-560 L-60-560Z M-50-600 L-26-600 L-24-660 L-60-660Z' }); ligne(c, 'M-46-606 Q0-592 46-606', '#4f3420', 9); }
  if (t === 'casque') { ligne(c, 'M-52-548 C-62-640 62-640 52-548', '#2b2540', 10); ligne(c, 'M-46-590 C-30-624 30-624 46-590', '#ff7fb0', 3); miroir(c, () => { rond(c, 53, -540, 13, 21, '#2b2540', 3); rond(c, 56, -540, 7, 13, '#ff5f9a'); }); }
  if (t === 'noeud') { ligne(c, 'M-50-578 Q0-618 50-578', c2, 8); c.save(); c.translate(26, -612); c.rotate(.35); forme(c, 'M0 0 L-28-16 L-28 16Z', c2, { trait: 3 }); forme(c, 'M0 0 L28-16 L28 16Z', c2, { trait: 3 }); rond(c, 0, 0, 7, 8, clair(c2, .35), 3); c.restore(); }
  if (t === 'visiere') { ligne(c, 'M-52-584 Q0-608 52-584', '#454c78', 9); forme(c, 'M4-606 L50-592 L50-572 L8-584Z', '#8f7dff', { trait: 3 }); ligne(c, 'M14-598 L30-593', '#fff', 3); }
  if (t === 'etoiles') { ligne(c, 'M-49-578 Q0-614 49-578', '#ffd76a', 4.5); [[-28, -600, 9], [0, -610, 14], [28, -600, 9]].forEach(([x, y, r]) => etoile(c, x, y, r, '#ffe28a')); }
  if (t === 'sorciere') { forme(c, 'M-100-586 Q-60-612 -44-608 C-34-660 -10-700 34-726 C26-690 40-650 46-608 Q66-612 100-586 Q0-566 -100-586Z', '#4b2a78', { ombre: 'M-100-586 L100-586 L60-560 L-60-560Z M-46-600 L-16-604 C-10-660 6-700 34-726 L-40-700Z' }); ligne(c, 'M-45-612 Q0-598 46-612', '#7ee0c0', 9); etoile(c, 0, -608, 9, '#ffe28a'); }
}
function etoile(c, x, y, r, coul) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = coul; c.fill(); c.strokeStyle = '#b07c1c'; c.lineWidth = 2.4; c.stroke(); }

function tete(c, L, T, etat) {
  const S = L.sp, peau = L.peau;
  oreilles(c, L);
  forme(c, L.homme ? VISAGE_H : VISAGE, peau, { ombre: 'M-50-600 L-34-600 Q-40-530 -28-505 Q-14-484 10-476 L-40-476 L-60-540Z', force: .13 });
  // ombre portée de la frange
  c.save(); c.clip(P(VISAGE)); c.translate(0, 8); c.fillStyle = sombre(peau, .2); c.fill(P(L.homme ? FRANGES.meches : FRANGES[L.frange])); c.restore();
  // joues, marques
  c.globalAlpha = .42; miroir(c, () => rond(c, 29, -510, 9, 5, mix(peau, '#ff3f62', .6))); c.globalAlpha = 1;
  if (L.rousseur) miroir(c, () => [[20, -511], [27, -507], [33, -512]].forEach(([x, y]) => rond(c, x, y, 1.5, 1.5, sombre(peau, .4))));
  if (L.grain) rond(c, 14, -496, 1.9, 1.9, '#4a2c2c');
  if (S === 'alienne' || S === 'ondine') miroir(c, () => [[36, -520, 2.6], [32, -513, 2], [38, -512, 1.8]].forEach(([x, y, r]) => rond(c, x, y, r, r, L.marque)));
  if (S === 'androide') { ligne(c, 'M-41-520 L-28-512 L-28-497 M41-520 L28-512 L28-497', sombre(peau, .35), 2); rond(c, 0, -572, 4.5, 4.5, L.marque); }
  if (S === 'dragonne') miroir(c, () => [[37, -524], [39, -516], [34, -512]].forEach(([x, y]) => forme(c, `M${x - 4}${y} L${x}${y - 5} L${x + 4}${y} L${x}${y + 5}Z`, L.peau2, { trait: 0 })));
  if (S === 'cristal') forme(c, 'M0-580 L6-572 L0-562 L-6-572Z', L.marque, { trait: 2 });
  if (['chatte', 'renarde', 'louve'].includes(S)) miroir(c, () => ligne(c, 'M30-508 L46-511 M30-503 L45-502', sombre(peau, .32), 2));
  if (L.rides) miroir(c, () => ligne(c, 'M36-526 L42-523 M36-522 L41-517 M14-506 Q19-500 18-494', sombre(peau, .28), 1.7));
  // yeux
  oeil(c, L, etat, 1); c.save(); c.scale(-1, 1); oeil(c, L, etat, -1); c.restore();
  const sourcil = L.homme ? '#4a3123' : mix(L.poil, '#2a1626', .45), hy = etat === 'joie' ? -3 : 0;
  miroir(c, () => ligne(c, `M10${-562 + hy} Q22${-569 + hy} 35${-558 + hy}`, sourcil, L.homme ? 5 : 3.2));
  ligne(c, 'M1-515 Q4-510 0-508', sombre(peau, .42), 2.4);
  if (['chatte', 'renarde', 'louve', 'lapine'].includes(S)) forme(c, 'M-4-513 L4-513 L0-508Z', S === 'lapine' || S === 'chatte' ? '#e88a95' : '#4a2c34', { trait: 0 });
  const levre = L.homme || L.jeune ? sombre(peau, .5) : mix(peau, '#b3243f', .62);
  if (etat === 'joie') { forme(c, 'M-11-501 Q0-497 11-501 Q8-487 0-486 Q-8-487 -11-501Z', '#8c2a40', { trait: 2.4 }); forme(c, 'M-8-499 Q0-496 8-499 L6-495 Q0-493 -6-495Z', '#fff', { trait: 0 }); }
  else { ligne(c, 'M-12-501 Q0-490 12-501', levre, 3.2); if (!L.homme && !L.jeune) ligne(c, 'M-4-490 Q0-488 4-490', levre, 2); }
  if (L.homme && !L.jeune) { c.globalAlpha = .3; forme(c, 'M-42-522 Q-36-496 -14-498 Q0-507 14-498 Q36-496 42-522 Q44-498 26-486 Q12-475 0-475 Q-12-475 -26-486 Q-44-498 -42-522Z', '#4a3123', { trait: 0 }); c.globalAlpha = 1; }
  // cheveux du devant
  const h = L.poil;
  if (L.homme) forme(c, 'M-52-536 C-66-590 -52-626 -28-624 L-22-640 L-4-628 L12-644 L20-626 C52-630 64-590 52-536 L45-560 L32-574 L22-558 L10-580 L-4-560 L-16-582 L-28-560 L-42-572Z', h, { ombre: 'M-60-540 L-40-560 L-34-600 L-60-620Z', lumiere: 'M-20-612 Q6-622 30-606 L26-598 Q4-610 -18-602Z' });
  else {
    const p = FRANGES[L.frange];
    forme(c, p, h, { ombre: 'M-60-480 L-44-480 Q-46-560 -28-616 L-64-616Z M36-480 L56-480 L56-560 Q50-540 44-540Z' });
    c.save(); c.clip(P(p)); // reflet « anneau d'ange »
    c.strokeStyle = clair(h, .42); c.lineWidth = 7; c.setLineDash([26, 5, 12, 6, 30, 200]); c.beginPath(); c.moveTo(-42, -584); c.quadraticCurveTo(0, -606, 44, -584); c.stroke(); c.setLineDash([]);
    if (L.meche) { c.fillStyle = L.poil2; c.fill(P('M14-624 L34-618 Q50-560 56-470 L40-470 Q40-560 14-624Z')); }
    c.restore();
    c.strokeStyle = encre(h); c.lineWidth = 3.4; c.stroke(P(p));
  }
  chapeau(c, L, T);
  if (T.tete === 'lunettes' || L.lunettes) { miroir(c, () => { c.beginPath(); c.ellipse(22, -531, 17, 16, 0, 0, 7); c.fillStyle = 'rgba(210,240,255,.16)'; c.fill(); c.strokeStyle = '#6b3b2a'; c.lineWidth = 3.4; c.stroke(); ligne(c, 'M39-534 L46-538', '#6b3b2a', 3); }); ligne(c, 'M-5-533 Q0-537 5-533', '#6b3b2a', 3.2); }
  dessus(c, L);
}

/* ---------- assemblage ---------- */
const EPAULE = L => (L.homme ? 55 : 45) * (L.largeur || 1);
const ampleur = (c, L) => c.scale(L.largeur || 1, 1); // silhouette : de mince à ronde
export function dessine(c, L, { etat = 'ouvert', brasG = .08, brasD = .08, buste = false } = {}) {
  const T = TENUES[L.tenue];
  c.save(); c.lineJoin = c.lineCap = 'round';
  if (L.sp === 'fantome') c.globalAlpha *= .9;
  dos(c, L, T); cheveuxDos(c, L);
  if (!buste) for (const s of [-1, 1]) { c.save(); c.translate(19 * s * (L.largeur || 1), -302); c.scale(s, 1); ampleur(c, L); jambe(c, L, T); c.restore(); }
  for (const s of [-1, 1]) { c.save(); c.translate(EPAULE(L) * s, -434); c.scale(-s, 1); c.rotate(s < 0 ? brasG : brasD); ampleur(c, L); bras(c, L, T); c.restore(); }
  c.save(); ampleur(c, L); corps(c, L, T); c.restore(); tete(c, L, T, etat);
  c.restore();
}

// Vignettes précalculées pour la scène : x, y, l, h en unités de dessin
const K = .5;
const CADRES = { dos: [-200, -690, 400, 640], jambe: [-30, -12, 72, 316], bras: [-32, -28, 64, 222], corps: [-104, -492, 208, 440], tete: [-112, -750, 224, 285] };
const PEINTRES = {
  dos: (c, L, T) => { dos(c, L, T); cheveuxDos(c, L); }, jambe, bras, corps,
  ouvert: (c, L, T) => tete(c, L, T, 'ouvert'), ferme: (c, L, T) => tete(c, L, T, 'ferme'), joie: (c, L, T) => tete(c, L, T, 'joie'),
};
const enMemoire = new Set(); // seuls les 40 derniers personnages vus gardent leurs images
export function vignettes(L) {
  const T = TENUES[L.tenue], v = {};
  return nom => {
    if (v[nom]) { if (nom === 'corps') { enMemoire.delete(v); enMemoire.add(v); } return v[nom]; }
    enMemoire.add(v); if (enMemoire.size > 40) { const vieux = enMemoire.values().next().value; enMemoire.delete(vieux); for (const k in vieux) { vieux[k].width = 0; delete vieux[k]; } }
    const [x, y, w, h] = CADRES[nom] || CADRES.tete, t = document.createElement('canvas'); t.width = w * K; t.height = h * K;
    const c = t.getContext('2d'); c.scale(K, K); c.translate(-x, -y); c.lineJoin = c.lineCap = 'round';
    PEINTRES[nom](c, L, T); t.pos = [x, y, w, h]; return v[nom] = t;
  };
}
export function anime(c, L, v, p) { // p : { marche, travail, t, etat }
  const pose = im => c.drawImage(im, im.pos[0], im.pos[1], im.pos[2], im.pos[3]);
  const souffle = Math.sin(p.t * 2.1) * 2.2, pas = p.marche ? Math.sin(p.t * 9) : 0, saut = p.marche ? Math.abs(Math.cos(p.t * 9)) * 7 : 0;
  if (L.sp === 'fantome') c.globalAlpha *= .88;
  c.save(); c.translate(0, -saut);
  c.save(); c.translate(0, -400 + souffle); c.rotate(Math.sin(p.t * 1.7) * .02 - pas * .02); c.translate(0, 400); if (p.enfant) { c.translate(0, -478); c.scale(1.5, 1.5); c.translate(0, 478); } pose(v('dos')); c.restore();
  for (const s of [-1, 1]) { c.save(); c.translate(19 * s * (L.largeur || 1), -302); ampleur(c, L); c.rotate(pas * s * .32); c.scale(p.sens < 0 || p.marche ? (p.sens || 1) : s, 1); pose(v('jambe')); c.restore(); }
  for (const s of [-1, 1]) {
    c.save(); c.translate(EPAULE(L) * s, -434 + souffle); c.scale(-s, 1);
    c.rotate(p.marche ? .14 + pas * .26 : p.salut && s > 0 ? 2.5 + Math.sin(p.t * 11) * .3 : p.travail ? .42 + Math.sin(p.t * 6 + s * p.travail * 2) * .3 : .08 + Math.sin(p.t * 2.1) * .02);
    ampleur(c, L); pose(v('bras')); c.restore();
  }
  c.translate(0, souffle * .6); c.save(); ampleur(c, L); pose(v('corps')); c.restore();
  c.save(); c.translate(0, souffle * .6 - 478); c.rotate(Math.sin(p.t * 1.1) * .025); if (p.enfant) c.scale(1.5, 1.5); c.translate(0, 478); pose(v(p.etat || 'ouvert')); c.restore();
  c.restore();
}
