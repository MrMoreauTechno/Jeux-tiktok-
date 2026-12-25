// Vue en coupe du bunker : caméra tactile, habitants, bulles à ramasser, événements.
import { METIERS, PRODUITS, CARACTERES, ESPECES, PHRASES_ENFANT, PHRASES_EQUIPE, MERCIS, COMBOS } from './data.js';
import { vignettes, anime, mix } from './perso.js';
import { salle, RW, RH, SOL } from './salles.js';
import { image } from './icones.js';
import { salleP, persoP, matiere, objet } from './peintures.js';
import * as J from './jeu.js';

const EH = 232, HAUT = 44, PUITS = 46, ECH = .25;
const posSalle = i => ({ x: i % 2 ? PUITS : -PUITS - RW, y: HAUT + (i >> 1) * EH });
const solEtage = e => e < 0 ? 0 : HAUT + e * EH + SOL;
const alea = (a, b) => a + Math.random() * (b - a), graine = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
const lisse = (a, b, t) => a + (b - a) * t;

export function creeScene(toile, jeu, dire) { // jeu() renvoie l'état ; dire(action, données) prévient l'interface
  const c = toile.getContext('2d', { alpha: false });
  let W = 1, H = 1, dpr = 1, dprMax = 2.5, t = 0, secousse = 0, haut = 100, bas = 90;
  const cam = { x: 0, y: 160, z: .5, vx: 0, vy: 0, but: null };
  const acteurs = new Map(), grains = [], envols = [], drones = [], textes = [];
  let parole = null, prochaineParole = 6, deplace = -1, coup = 0, cabine = HAUT + SOL;

  /* ---------- caméra ---------- */
  const zMin = () => Math.min(W / 790, H / 420), zBase = () => Math.min(W / 790, H / 560);
  function taille() { const r = toile.getBoundingClientRect(), premier = W === 1; const k = cam.z / zBase(); W = r.width || 1; H = r.height || 1; dpr = Math.min(devicePixelRatio || 1, dprMax); toile.width = Math.round(W * dpr); toile.height = Math.round(H * dpr); cam.z = premier ? zBase() : zBase() * Math.max(.7, Math.min(3, k)); if (premier) cam.y = 175; borne(); }
  function borne() {
    const g = jeu(), etages = Math.ceil((g.salles.length + 1) / 2), dw = Math.max(0, 400 - W / cam.z / 2);
    cam.z = Math.max(zMin() * .8, Math.min(zBase() * 3, cam.z));
    cam.x = Math.max(-dw, Math.min(dw, cam.x));
    const mi = -215 + (H / 2 - haut) / cam.z, ma = HAUT + etages * EH + 30 + (bas - H / 2) / cam.z;
    cam.y = Math.max(mi, Math.min(Math.max(mi, ma), cam.y));
  }
  const versMonde = (x, y) => [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y];
  const versEcran = (x, y) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];
  function vise(y, x = 0) { cam.but = { x: W / cam.z < 760 ? x : 0, y }; cam.vx = cam.vy = 0; }
  const viseSalle = (i, decale = 0) => { const p = posSalle(i); vise(p.y + RH / 2 + decale * H / cam.z, p.x + RW / 2); };

  /* ---------- habitants ---------- */
  function acteur(id, L, i, genre) {
    let a = acteurs.get(id);
    if (!a) { const p = posSalle(i); acteurs.set(id, a = { id, L, v: vignettes(L), i, genre, etage: i >> 1, x: p.x + alea(90, 240), y: solEtage(i >> 1), but: null, attente: alea(0, 3), sens: 1, t: alea(0, 20), cligne: alea(1, 5), joie: 0, travail: 0 }); }
    if (a.L !== L) { a.L = L; a.v = vignettes(L); }
    a.i = i; a.genre = genre; a.vu = t; return a;
  }
  function arriver(id, x = 120) { const a = acteurs.get(id); if (a) { a.etage = -1; a.x = x; a.y = 0; a.but = null; a.attente = 0; a.salut = 0; } }
  function synchro(g) {
    g.salles.forEach((s, i) => {
      if (!s) return;
      acteur(s.p.id, s.p.L, s.p.metier === 'heros' ? g.aide : s.va ? Math.max(0, J.salleDe(g, s.va)) : i, s.p.metier === 'heros' ? 'heros' : 'femme').s = s;
      s.p.famille?.enfants.forEach(e => { if (e.role !== 'explo') { const a = acteur(e.id, e.L, i, e.role ? 'grand' : 'enfant'); a.s = s; a.e = e; } });
    });
    for (const [id, a] of acteurs) if (a.vu !== t) acteurs.delete(id);
  }
  function bouge(a, dt) {
    a.t += dt; a.joie = Math.max(0, a.joie - dt); a.cligne -= dt; if (a.cligne < -.13) a.cligne = alea(2, 5.5);
    const etage = a.i >> 1, p = posSalle(a.i), v = a.genre === 'enfant' ? 74 : 52; a.marche = false;
    if (a.etage !== etage || (a.but === null && (a.x < p.x || a.x > p.x + RW))) {
      if (a.etage === etage) { a.but = p.x + alea(70, 260); return; }
      if (Math.abs(a.x) > 2) { a.sens = a.x > 0 ? -1 : 1; a.x += a.sens * Math.min(Math.abs(a.x), v * 1.7 * dt); a.marche = true; a.y = solEtage(a.etage); return; }
      const cible = solEtage(etage), d = cible - a.y; a.monte = true; a.y += Math.sign(d) * Math.min(Math.abs(d), 260 * dt); cabine = a.y;
      if (Math.abs(d) < 1) { a.etage = etage; a.monte = false; a.but = p.x + alea(70, 260); } return;
    }
    a.y = solEtage(etage) + (a.genre === 'enfant' ? 8 : a.genre === 'grand' ? -3 : a.id % 3 * 3 - 1);
    if (a.but !== null) { const d = a.but - a.x; if (Math.abs(d) < 2) { a.but = null; a.attente = alea(3, 9) * (a.genre === 'enfant' ? .3 : 1); a.travail = a.genre === 'enfant' ? 0 : alea(.4, 1); } else { a.sens = Math.sign(d); a.x += a.sens * Math.min(Math.abs(d), v * dt); a.marche = true; } }
    else if ((a.attente -= dt) <= 0) a.but = p.x + alea(48, RW - 48);
  }
  function dessineActeur(a, sx, extra) {
    const enfant = a.genre === 'enfant', g = jeu(); let k = ECH * (a.L.taille || 1);
    if (enfant) k *= .46 + .5 * Math.max(0, Math.min(1, (J.ageEnfant(g, a.e) - 4) / 14)) * .8;
    c.fillStyle = 'rgba(20,6,40,.3)'; c.beginPath(); c.ellipse(a.x, a.y + 1, 80 * k, 14 * k, 0, 0, 7); c.fill();
    const im = persoP(a.L);
    if (im) { // personnage peint : respiration, pas et balancement
      const h = 640 * k, l = h * im.width / im.height, pas = a.marche ? Math.sin(a.t * 9) : 0, r = 1 + Math.sin(a.t * 2.1) * .006;
      c.save(); c.translate(a.x, a.y - (a.marche ? Math.abs(Math.cos(a.t * 9)) * 2.6 : 0)); c.rotate(pas * .035 + (a.joie > 0 ? Math.sin(a.t * 12) * .05 : !a.marche && a.travail ? Math.sin(a.t * 3) * .014 : 0)); c.scale(a.sens < 0 ? -1 : 1, r); c.drawImage(im, -l / 2, -h, l, h); c.restore(); return;
    }
    c.save(); c.translate(a.x, a.y); c.scale(k, k);
    anime(c, a.L, a.v, { t: a.t, marche: a.marche, travail: !a.marche && a.travail && !a.joie && a.s && !a.s.panne ? a.travail : 0, sens: a.sens, enfant, salut: a.salut || a.joie > 0, etat: a.joie > 0 || a.salut ? 'joie' : a.cligne < 0 ? 'ferme' : 'ouvert', ...extra });
    c.restore();
  }

  /* ---------- décor ---------- */
  let terre, ville, rocheux = false;
  function prepare() {
    const M = matiere('roche'); rocheux = !!M;
    terre = ['#5a4152', '#4a3a5e', '#5c3338', '#274a55', '#3b2a66'].map((k, n) => {
      const T = document.createElement('canvas'); T.width = 512; T.height = 464; const q = T.getContext('2d'); q.fillStyle = k; q.fillRect(0, 0, 512, 464);
      if (M) { q.drawImage(M, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = ['#b4aab8', '#9a96c4', '#c08a88', '#7eb0b8', '#9a84d0'][n]; q.fillRect(0, 0, 512, 464); q.globalCompositeOperation = 'source-over'; }
      else {
        for (let i = 0; i < 5; i++) { q.fillStyle = mix(k, i % 2 ? '#000000' : '#ffffff', .07); q.beginPath(); const y = i * 93; q.moveTo(0, y); for (let x = 0; x <= 512; x += 32) q.lineTo(x, y + Math.sin(x / 512 * 6.283 * (1 + i % 2) + i) * 14); for (let x = 512; x >= 0; x -= 32) q.lineTo(x, y + 44 + Math.sin(x / 512 * 6.283 + i * 2) * 10); q.fill(); }
        for (let i = 0; i < 46; i++) { const x = 20 + graine(i + n * 99) * 470, y = 16 + graine(i * 3 + n) * 430, r = 4 + graine(i * 7) * 13; q.fillStyle = mix(k, i % 3 ? '#1c1030' : '#ffffff', i % 3 ? .28 : .16); q.beginPath(); q.ellipse(x, y, r, r * .7, i, 0, 7); q.fill(); }
      }
      if (n) for (let i = 0; i < 9; i++) { const x = 30 + graine(i * 5 + n * 31) * 440, y = 30 + graine(i * 11 + n) * 400, kk = ['', '#8a7ae0', '#ff8a4a', '#5fe0d0', '#ff8fe0'][n]; q.save(); q.translate(x, y); { const G = q.createRadialGradient(0, 0, 2, 0, 0, 46); G.addColorStop(0, kk + '66'); G.addColorStop(1, kk + '00'); q.fillStyle = G; q.fillRect(-46, -46, 92, 92); } q.rotate(i); for (let j = -1; j < 2; j++) { q.fillStyle = mix(kk, '#ffffff', .15 * (j + 1)); q.beginPath(); q.moveTo(j * 6 - 5, 6); q.lineTo(j * 9, -18 + Math.abs(j) * 8); q.lineTo(j * 6 + 5, 6); q.fill(); } q.restore(); }
      return T;
    });
    ville = [0, 1].map(n => { const T = document.createElement('canvas'); T.width = 1024; T.height = 220; const q = T.getContext('2d'); q.fillStyle = n ? '#2f3247' : '#6a6478'; for (let x = 0; x < 1024;) { const w = 34 + graine(x + n) * 60, h = 40 + graine(x * 2 + n * 7) * (n ? 90 : 160); q.beginPath(); q.moveTo(x, 220); q.lineTo(x, 220 - h); q.lineTo(x + w * .3, 220 - h - graine(x) * 14); q.lineTo(x + w * .55, 220 - h + graine(x * 5) * 26); q.lineTo(x + w, 220 - h * (.75 + graine(x * 9) * .25)); q.lineTo(x + w, 220); q.fill(); q.save(); q.fillStyle = n ? '#ffc56a88' : '#ffffff14'; for (let yy = 226 - h * .7; yy < 205; yy += 15) for (let xx = x + 7; xx < x + w - 8; xx += 13) if (graine(xx * yy) > .7) q.fillRect(xx, yy, 5, 7); q.restore(); x += w + graine(x * 3) * 22; } return T; });
  }
  function ciel(g) {
    const n = Math.max(0, Math.min(1, (g.heure - 88) / 20)) * (1 - Math.max(0, (g.heure - 138) / 12)), tempete = g.evenement?.type === 'tempete' ? .75 : 0;
    const col = (a, b, s) => mix(mix(a, b, n), s, tempete), G = c.createLinearGradient(0, -520, 0, 0);
    G.addColorStop(0, col('#3f6a8c', '#151238', '#a8643a')); G.addColorStop(.6, col('#d9a27c', '#3f2f6e', '#c9803f')); G.addColorStop(1, col('#e88a5c', '#8a4a7a', '#d8964a'));
    const g0 = cam.x - W / cam.z / 2 - 4, lw = W / cam.z + 8, top = cam.y - H / cam.z / 2 - 4;
    c.fillStyle = col('#3f6a8c', '#151238', '#a8643a'); c.fillRect(g0, top, lw, Math.max(0, -500 - top)); c.fillStyle = G; c.fillRect(g0, -520, lw, 524);
    if (n > .05) { c.fillStyle = '#fff'; for (let i = 0; i < 46; i++) { c.globalAlpha = n * (.4 + .6 * Math.abs(Math.sin(t * .8 + i))); const r = i % 6 ? 1.1 : 2; c.fillRect(-700 + graine(i) * 1400, -500 + graine(i * 9) * 360, r * 2, r * 2); } c.globalAlpha = 1; }
    const u = (g.heure % J.JOUR) / J.JOUR, sx = -260 + u * 560; c.fillStyle = n > .5 ? '#f4ecff' : '#fff0b0'; c.globalAlpha = .22; c.beginPath(); c.arc(sx, -300 + Math.abs(u - .35) * 160, 58, 0, 7); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(sx, -300 + Math.abs(u - .35) * 160, 32, 0, 7); c.fill();
    c.globalAlpha = .6; for (let x = -1500 + cam.x * .4; x < 1500; x += 1024) c.drawImage(ville[0], x, -228); c.globalAlpha = 1; for (let x = -1400 + cam.x * .2; x < 1500; x += 1024) c.drawImage(ville[1], x, -196);
    if (n) { c.fillStyle = `rgba(24,14,60,${.36 * n})`; c.fillRect(g0, -230, lw, 234); }
    return n;
  }
  function surface(g, n) {
    c.fillStyle = mix('#6f5648', '#34304c', n); c.beginPath(); c.moveTo(-1600, 6); for (let x = -1600; x <= 1600; x += 60) c.lineTo(x, -3 - Math.abs(Math.sin(x * .013)) * (Math.abs(x) < 170 ? 0 : 16)); c.lineTo(1600, 40); c.lineTo(-1600, 40); c.fill();
    { const M = matiere('roche'); if (M) { c.save(); c.clip(); c.globalAlpha = .55; for (let x = -1600; x < 1600; x += 512) c.drawImage(M, 0, 40, 512, 62, x, -20, 512, 62); c.restore(); } }
    // antenne, arbre mort et panneau
    c.strokeStyle = '#3a2a48'; c.lineWidth = 4; c.beginPath(); c.moveTo(-84, 0); c.lineTo(-84, -170); c.moveTo(-100, 0); c.lineTo(-84, -90); c.lineTo(-68, 0); c.moveTo(-104, -140); c.lineTo(-64, -140); c.moveTo(-98, -156); c.lineTo(-70, -156); c.stroke();
    c.fillStyle = Math.sin(t * 4) > 0 ? '#ff5a5a' : '#7a2a3a'; c.beginPath(); c.arc(-84, -173, 5, 0, 7); c.fill();
    c.strokeStyle = '#4a3340'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(300, 4); c.quadraticCurveTo(292, -60, 306, -110); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(298, -56); c.lineTo(262, -98); c.moveTo(302, -80); c.lineTo(336, -124); c.moveTo(280, -78); c.lineTo(284, -112); c.stroke();
    // entrée
    { const G = c.createLinearGradient(-60, 0, 60, 0); G.addColorStop(0, '#2c3040'); G.addColorStop(.3, '#6a7086'); G.addColorStop(.7, '#4a5064'); G.addColorStop(1, '#232636'); c.fillStyle = G; } c.strokeStyle = '#171722'; c.lineWidth = 3; c.beginPath(); c.moveTo(-60, 6); c.lineTo(-60, -120); c.quadraticCurveTo(-58, -152, -20, -154); c.lineTo(20, -154); c.quadraticCurveTo(58, -152, 60, -120); c.lineTo(60, 6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#ffffff1c'; c.fillRect(-56, -146, 112, 10);
    const ouvert = g.porte?.type === 'arrivee' ? 0 : [...acteurs.values()].some(a => a.etage < 0 && Math.abs(a.x) < 80) ? 1 : 0; coup = lisse(coup, ouvert, .12);
    c.save(); c.beginPath(); c.rect(-42, -128, 84, 132); c.clip(); c.fillStyle = '#ffcf8a'; c.fillRect(-42, -128, 84, 132); c.fillStyle = '#b8763f'; c.fillRect(-42, -10, 84, 14);
    for (const s of [-1, 1]) { const dx = s * coup * 42; { const G = c.createLinearGradient(0, -128, 0, 4); G.addColorStop(0, '#a85a28'); G.addColorStop(.5, '#8a4622'); G.addColorStop(1, '#4e2818'); c.fillStyle = G; } c.fillRect(s < 0 ? -42 + dx : dx, -128, 42, 132); c.fillStyle = '#00000030'; for (const y of [-100, -66]) c.fillRect((s < 0 ? -36 : 6) + dx, y, 30, 24); c.strokeRect(s < 0 ? -42 + dx : dx, -128, 42, 132); c.fillStyle = '#d8a23a'; for (let y = -30; y < 0; y += 16) { c.beginPath(); c.moveTo((s < 0 ? -42 : 0) + dx, y + 10); c.lineTo((s < 0 ? -28 : 14) + dx, y); c.lineTo((s < 0 ? 0 : 42) + dx, y); c.lineTo((s < 0 ? -14 : 28) + dx, y + 10); c.fill(); } }
    c.restore(); c.strokeRect(-42, -128, 84, 132);
    { const L = objet('lampe'); if (L) for (const x of [-76, 76]) { const G = c.createRadialGradient(x, -86, 4, x, -86, 105); G.addColorStop(0, 'rgba(255,190,96,.55)'); G.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = G; c.fillRect(x - 105, -191, 210, 210); c.drawImage(L, x - 34 * L.width / L.height / 2, -104, 34 * L.width / L.height, 34); } }
    const son = g.porte && Math.sin(t * 9) > 0; c.fillStyle = son ? '#ffe04a' : g.porte ? '#c98a2a' : '#58c878'; c.beginPath(); c.arc(0, -141, 6, 0, 7); c.fill(); c.stroke();
    if (g.porte) { const G = c.createRadialGradient(0, -141, 2, 0, -141, 90); G.addColorStop(0, '#ffe04aaa'); G.addColorStop(1, '#ffe04a00'); c.fillStyle = G; c.globalAlpha = son ? 1 : .4; c.fillRect(-90, -231, 180, 180); c.globalAlpha = 1; }
  }

  function bulle(x, y, noms, plein) {
    const f = Math.sin(t * 3 + x) * 3, k = plein ? 1.14 + Math.sin(t * 6) * .04 : 1, l = 46 + (noms.length - 1) * 26;
    c.save(); c.translate(x, y + f); c.scale(k, k); c.fillStyle = plein ? '#ffd34d' : '#fff8ea'; c.strokeStyle = '#2b1d3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 22); c.lineTo(0, 32); c.lineTo(8, 21); c.arc(l / 2 - 23, 0, 24, 1.2, -1.571, true); c.lineTo(-(l / 2 - 23), -24); c.arc(-(l / 2 - 23), 0, 24, -1.571, 1.9, true); c.closePath(); c.fill(); c.stroke();
    noms.forEach((n, j) => { const im = image(n); if (im) c.drawImage(im, -17 + (j - (noms.length - 1) / 2) * 26, -17, 34, 34); }); c.restore();
  }
  const posBulle = i => { const p = posSalle(i); return [p.x + RW - 50, p.y + 42]; };
  const mur = (x, y) => { c.fillStyle = '#3b4050'; c.fillRect(x - 6, y - 6, RW + 12, RH + 12); c.fillStyle = '#626a80'; c.fillRect(x - 6, y - 6, RW + 12, 4); c.fillStyle = '#1d1f2b'; c.fillRect(x - 6, y + RH + 1, RW + 12, 5); };

  function dessineSalle(g, i, n) {
    const { x, y } = posSalle(i), s = g.salles[i]; mur(x, y);
    if (!s) { c.fillStyle = '#2c2340'; c.fillRect(x, y, RW, RH); c.strokeStyle = '#5a4f78'; c.lineWidth = 3; c.setLineDash([12, 9]); c.strokeRect(x + 14, y + 14, RW - 28, RH - 28); c.setLineDash([]); texte('Place libre', x + RW / 2, y + 88, 24, '#e6dcff'); texte('Quelqu’un va sonner…', x + RW / 2, y + 116, 17, '#a99bcc'); return; }
    c.drawImage(salle(s.p.metier, s.niveau, 2, salleP(s.p.metier)), x, y, RW, RH);
    if (n) { c.fillStyle = `rgba(20,10,60,${.2 * n})`; c.fillRect(x, y, RW, RH); }
  }
  function devant(g, i) { // ce qui passe devant les habitants
    const { x, y } = posSalle(i), s = g.salles[i], m = METIERS[s.p.metier];
    c.fillStyle = 'rgba(30,16,50,.82)'; c.beginPath(); c.arc(x + 20, y + 20, 15, 0, 7); c.fill(); texte(String(s.niveau), x + 20, y + 26, 17, '#ffe7a8');
    const eq = J.equipe(g, i).length; if (eq) { c.fillStyle = 'rgba(30,16,50,.82)'; c.beginPath(); c.arc(x + 54, y + 20, 15, 0, 7); c.fill(); texte('+' + eq, x + 54, y + 26, 16, '#a8f0c0'); }
    if (s.va) texte('Elle aide ailleurs : 50 %', x + RW / 2, y + 40, 17, '#ffe7a8');
    if (J.comboDe(g, i) && i % 2 === 0) { c.strokeStyle = '#ffd34d'; c.lineWidth = 5; c.beginPath(); c.moveTo(-PUITS - 6, y + 30); c.lineTo(PUITS + 6, y + 30); c.stroke(); const im = image('etoile'); if (im) c.drawImage(im, -17, y + 13, 34, 34); }
    if (m.sort) { c.fillStyle = 'rgba(30,16,50,.6)'; c.fillRect(x + 10, y + RH - 10, RW - 20, 6); c.fillStyle = s.manque ? '#ff7a5a' : '#7ee0a0'; c.fillRect(x + 10, y + RH - 10, (RW - 20) * Math.min(1, s.avance), 6); }
    if (s.panne) { c.fillStyle = 'rgba(40,10,20,.4)'; c.fillRect(x, y, RW, RH); c.strokeStyle = '#2b1020'; c.lineWidth = 6; c.beginPath(); c.moveTo(x + 90, y); c.lineTo(x + 130, y + 40); c.lineTo(x + 116, y + 70); c.lineTo(x + 165, y + 116); c.moveTo(x + 130, y + 40); c.lineTo(x + 176, y + 54); c.stroke(); c.fillStyle = '#e8b46a'; for (let k = 0; k < 9; k++) { const u = (t * 1.4 + k / 9) % 1; c.fillRect(x + 126 + graine(k) * 26, y + 60 + u * 118, 5, 5); } bulle(x + RW / 2, y + 74 , ['outil'], true); texte(`Touche ${s.panne} fois`, x + RW / 2, y + 138, 22, '#fff'); }
    else if (s.manque && !s.tampon) { c.globalAlpha = .9; const [bx, by] = posBulle(i); c.fillStyle = '#ff7a5a'; c.strokeStyle = '#2b1d3a'; c.lineWidth = 3; c.beginPath(); c.arc(bx, by, 19, 0, 7); c.fill(); c.stroke(); const im = image(s.manque); if (im) c.drawImage(im, bx - 12, by - 12, 24, 24); c.globalAlpha = 1; texte('manque', bx, by + 36, 15, '#fff'); }
    if (deplace >= 0) { c.strokeStyle = i === deplace ? '#fff' : '#ffd34d'; c.lineWidth = 7; c.globalAlpha = .6 + Math.sin(t * 5) * .4; c.strokeRect(x + 3, y + 3, RW - 6, RH - 6); c.globalAlpha = 1; const a = g.salles[deplace], v = g.salles[J.voisine(i)]; if (i !== deplace && a && v && v !== a && COMBOS.some(([p, q, nom]) => g.combos.includes(nom) && ((p === a.p.metier && q === v.p.metier) || (q === a.p.metier && p === v.p.metier)))) texte('Duo !', x + RW / 2, y + 60, 34, '#ffd34d'); }
  }
  const chantiers = new Map(); // salles en train d'être creusées : la roche tombe bloc par bloc
  function roche(i) {
    const d = chantiers.get(i); if (d === undefined) return; const u = (t - d) / 1.7; if (u >= 1) { chantiers.delete(i); return; }
    const { x, y } = posSalle(i), T = terre[Math.min(4, Math.floor((y + 100) / 928))], n = 10, m = 6, l = RW / n, h = RH / m;
    for (let a = 0; a < n; a++) for (let b = 0; b < m; b++) {
      const part = (i % 2 ? a : n - 1 - a) / n * .62 + graine(a * 13 + b * 7 + i) * .3; // on creuse depuis le puits
      if (u < part) c.drawImage(T, a * l, b * h + 40, l, h, x + a * l, y + b * h, l + .6, h + .6);
      else if (u - part < .05 && grains.length < 140) { eclats(x + (a + .5) * l, y + (b + .5) * h, a % 2 ? '#8a6a5a' : '#5a4152', 2); secousse = Math.max(secousse, .16); }
    }
  }
  function texte(s, x, y, px, k, gras = 700, al = 'center') { c.font = `${gras} ${px}px "Baloo 2",system-ui,sans-serif`; c.textAlign = al; c.lineWidth = px * .22; c.strokeStyle = 'rgba(30,14,48,.85)'; c.lineJoin = 'round'; c.strokeText(s, x, y); c.fillStyle = k; c.fillText(s, x, y); }

  /* ---------- événements dessinés ---------- */
  function drone(d) {
    c.save(); c.translate(d.x, d.y); c.rotate(Math.sin(t * 5 + d.n) * .12); c.strokeStyle = '#241630'; c.lineWidth = 3; c.fillStyle = '#7f8699'; c.beginPath(); c.ellipse(0, 0, 25, 17, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#ff4a4a'; c.beginPath(); c.arc(0, 2, 7.5, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-3, -2, 3, 3);
    c.beginPath(); c.moveTo(-22, -8); c.lineTo(-30, -18); c.moveTo(22, -8); c.lineTo(30, -18); c.moveTo(-9, 15); c.lineTo(-13, 26); c.moveTo(9, 15); c.lineTo(13, 26); c.stroke(); const w = 17 * Math.abs(Math.sin(t * 40 + d.n)); c.beginPath(); c.moveTo(-30 - w, -19); c.lineTo(-30 + w, -19); c.moveTo(30 - w, -19); c.lineTo(30 + w, -19); c.stroke(); c.restore();
  }
  function evenements(g, dt) {
    const e = g.evenement;
    while (drones.length < (e?.type === 'raid' ? e.drones : 0)) drones.push({ n: Math.random() * 99, x: alea(-1, 1) > 0 ? 520 : -520, y: alea(-260, -120), bx: alea(-300, 300), by: alea(-185, -60) });
    while (drones.length > (e?.type === 'raid' ? e.drones : 0)) { const d = drones.pop(); eclats(d.x, d.y, '#ffb84a', 12); }
    for (const d of drones) { d.x = lisse(d.x, d.bx + Math.sin(t * 1.3 + d.n) * 40, dt * 1.6); d.y = lisse(d.y, d.by + Math.cos(t * 1.7 + d.n) * 18, dt * 1.6); if (Math.random() < dt * .22) { d.bx = alea(-300, 300); d.by = alea(-185, -60); } drone(d); if (Math.sin(t * 2 + d.n) > .97) { c.strokeStyle = '#ff6a5a'; c.lineWidth = 3; c.beginPath(); c.moveTo(d.x, d.y + 8); c.lineTo(alea(-30, 30), -70); c.stroke(); } }
    if (e?.type === 'meteorite') { const k = .7 + e.coups / 26, w = Math.sin(t * 30) * (e.touche > t ? 4 : 0); c.save(); c.translate(-165 + w, -4); c.scale(k, k); const G = c.createRadialGradient(0, -40, 5, 0, -40, 130); G.addColorStop(0, '#c890ffaa'); G.addColorStop(1, '#c890ff00'); c.fillStyle = G; c.fillRect(-130, -170, 260, 260); c.fillStyle = '#5a4a72'; c.strokeStyle = '#241630'; c.lineWidth = 4; c.beginPath(); c.moveTo(-62, 4); c.lineTo(-70, -40); c.lineTo(-34, -84); c.lineTo(18, -90); c.lineTo(62, -52); c.lineTo(66, 4); c.closePath(); c.fill(); c.stroke(); for (const [x, y] of [[-30, -44], [14, -60], [32, -20], [-14, -14]]) { c.fillStyle = '#d8a8ff'; c.beginPath(); c.moveTo(x, y - 14); c.lineTo(x + 9, y); c.lineTo(x, y + 12); c.lineTo(x - 9, y); c.closePath(); c.fill(); c.stroke(); } c.restore(); texte('Touche !', -165, -110, 24, '#fff'); }
    if (e?.type === 'tempete') { c.fillStyle = '#ffd9a0'; const x0 = cam.x - W / cam.z / 2, l = W / cam.z + 200; c.globalAlpha = .55; for (let k = 0; k < 60; k++) { const u = (t * (.9 + graine(k)) + graine(k * 3)) % 1; c.fillRect(x0 + u * l - 100, -430 + graine(k * 7) * 430, 40 + graine(k) * 60, 2.5); } c.globalAlpha = 1; }
  }
  function eclats(x, y, k, n = 8) { for (let i = 0; i < n && grains.length < 160; i++) { const a = Math.random() * 6.28, v = alea(50, 190); grains.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70, vie: alea(.4, .8), k, r: alea(3, 7) }); } }
  const EFFETS = { boulangere: ['#ffd27a', 72, 60], cuisiniere: ['#ffffff', 52, 78], alchimiste: ['#a8ff9a', 76, 104], electricienne: ['#9fefff', 60, 100], puisatiere: ['#9fe8ff', 82, 100], apicultrice: ['#ffcf3f', 110, 90], musicienne: ['#ff9fd0', 120, 90], patissiere: ['#ffd0e0', 220, 90], mecano: ['#ffd27a', 90, 110], astronome: ['#fff0a8', 120, 70], agricultrice: ['#ffe98a', 120, 90] };

  /* ---------- image ---------- */
  function dessine(dt) {
    const g = jeu(); t += dt; synchro(g); if (!rocheux && matiere('roche')) prepare();
    if (cam.but) { const k = 1 - Math.exp(-dt * 6); cam.x = lisse(cam.x, cam.but.x, k); cam.y = lisse(cam.y, cam.but.y, k); if (Math.abs(cam.x - cam.but.x) + Math.abs(cam.y - cam.but.y) < 1) cam.but = null; const ay = cam.y; borne(); if (cam.but && Math.abs(ay - cam.y) > 1) cam.but = null; }
    else if (!doigts.size) { cam.x += cam.vx * dt; cam.y += cam.vy * dt; const f = Math.exp(-dt * 4.5); cam.vx *= f; cam.vy *= f; borne(); }
    secousse = Math.max(0, secousse - dt * 2.2); if (g.evenement?.type === 'tempete') secousse = Math.max(secousse, .1);
    const sx = Math.sin(t * 71) * secousse * 9, sy = Math.cos(t * 83) * secousse * 9, z = cam.z * dpr;
    c.setTransform(z, 0, 0, z, (W / 2 - cam.x * cam.z + sx) * dpr, (H / 2 - cam.y * cam.z + sy) * dpr);
    const y0 = cam.y - H / cam.z / 2, y1 = cam.y + H / cam.z / 2, x0 = cam.x - W / cam.z / 2 - 10, x1 = cam.x + W / cam.z / 2 + 10; let n = 0;
    if (y0 < 30) { n = ciel(g); } else n = Math.max(0, Math.min(1, (g.heure - 88) / 20)) * (1 - Math.max(0, (g.heure - 138) / 12));
    for (let y = Math.max(0, Math.floor(y0 / 464)); y * 464 < y1; y++) for (let x = Math.floor(x0 / 512); x * 512 < x1; x++) { const T = terre[Math.min(4, y >> 1)]; c.drawImage(T, x * 512, y * 464, 513, 465); }
    if (y0 < 30) surface(g, n);
    const etages = Math.ceil((g.salles.length + (J.libre(g) < 0 ? 1 : 0)) / 2), fond = HAUT + etages * EH - 26;
    // puits et ascenseur
    c.fillStyle = '#14151f'; c.fillRect(-PUITS + 6, 0, PUITS * 2 - 12, fond); c.fillStyle = '#3a3f50'; c.fillRect(-PUITS + 12, 0, 6, fond); c.fillRect(PUITS - 18, 0, 6, fond);
    c.fillStyle = '#2a2d3c'; for (let y = Math.max(8, Math.floor(y0 / 58) * 58); y < Math.min(fond, y1); y += 58) c.fillRect(-PUITS + 6, y, PUITS * 2 - 12, 4);
    for (let e = Math.max(0, Math.floor((y0 - HAUT) / EH)); e < etages && HAUT + e * EH < y1; e++) { c.fillStyle = '#4a5064'; c.fillRect(-PUITS, HAUT + e * EH + SOL, PUITS * 2, 8); }
    const vis = i => { const y = posSalle(i).y; return y < y1 + 10 && y + RH > y0 - 60; };
    for (let i = 0; i < g.salles.length; i++) if (vis(i)) dessineSalle(g, i, n);
    if (J.libre(g) < 0) { // prochaine salle à creuser
      const i = g.salles.length, { x, y } = posSalle(i), cout = J.coutCreuser(g), ok = g.boulons >= cout;
      if (vis(i)) { c.fillStyle = 'rgba(20,10,34,.55)'; c.fillRect(x, y, RW, RH); c.strokeStyle = ok ? '#ffd34d' : '#8a7fa8'; c.lineWidth = 4; c.setLineDash([14, 10]); c.lineDashOffset = ok ? -t * 26 : 0; c.strokeRect(x + 6, y + 6, RW - 12, RH - 12); c.setLineDash([]); texte('Creuser une salle', x + RW / 2, y + 82, 28, ok ? '#fff' : '#c9bfe0'); const im = image('boulon'), s = court(cout); if (im) c.drawImage(im, x + RW / 2 - 26 - s.length * 8, y + 98, 38, 38); texte(s, x + RW / 2 + 18, y + 128, 32, ok ? '#ffd34d' : '#c9bfe0'); }
    }
    if (y0 < cabine && y1 > cabine - 160) { const a = [...acteurs.values()].find(q => q.monte); c.fillStyle = '#ffdf9f33'; c.strokeStyle = '#d8792f'; c.lineWidth = 4; c.fillRect(-32, cabine - 158, 64, 160); if (a) dessineActeur(a); c.strokeRect(-32, cabine - 158, 64, 160); }
    const liste = [...acteurs.values()].sort((a, b) => a.y - b.y || a.id - b.id);
    for (const a of liste) { bouge(a, dt); if (!a.monte && a.y > y0 - 10 && a.y - 220 < y1) dessineActeur(a); }
    if (g.porte && y0 < 0) g.porte.choix.forEach((v, k) => { let a = g.porte.acteurs?.[k]; if (!a) { g.porte.acteurs ||= []; a = g.porte.acteurs[k] = { L: v.L, v: vignettes(v.L), x: 430 + k * 60, y: 0, t: alea(0, 9), cligne: 3, id: v.id, joie: 0 }; Object.defineProperty(g.porte, 'acteurs', { enumerable: false, value: g.porte.acteurs, configurable: true }); } a.t += dt; a.cligne -= dt; if (a.cligne < -.13) a.cligne = 3; const but = 106 + k * 74; a.sens = -1; a.marche = a.x > but + 1; a.x = Math.max(but, a.x - 130 * dt); a.salut = !a.marche && Math.sin(a.t * .9 + k) > .2; dessineActeur(a); });
    for (let i = 0; i < g.salles.length; i++) if (g.salles[i] && vis(i)) {
      devant(g, i); const s = g.salles[i], m = METIERS[s.p.metier], ef = EFFETS[s.p.metier], p = posSalle(i);
      if (ef && !s.panne && Math.random() < dt * 2.5 && grains.length < 120) grains.push({ x: p.x + ef[1] + alea(-14, 14), y: p.y + ef[2], vx: alea(-8, 8), vy: alea(-34, -14), vie: 1.5, k: ef[0], r: alea(2, 4.5), doux: 1 });
      if (m.sort && s.tampon >= 1 && !s.panne) { const [bx, by] = posBulle(i); bulle(bx, by, Object.keys(m.sort), s.tampon >= J.TAMPON * J.force(g, i) * .98); }
    }
    for (const i of chantiers.keys()) roche(i);
    if (y0 < 60) evenements(g, dt); else if (drones.length) drones.length = 0;
    for (let i = grains.length; i--;) { const q = grains[i]; q.vie -= dt; if (q.vie <= 0) { grains.splice(i, 1); continue; } if (!q.doux) q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; c.globalAlpha = Math.min(1, q.vie * 2) * (q.doux ? .7 : 1); c.fillStyle = q.k; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); } c.globalAlpha = 1;
    // paroles
    if (!parole && (prochaineParole -= dt) <= 0) { prochaineParole = alea(7, 14); const cand = liste.filter(a => !a.monte && a.etage >= 0 && a.genre !== 'heros' && a.genre !== 'grand' && a.y > y0 + 90 && a.y < y1 - 60); if (cand.length) { const a = cand[Math.random() * cand.length | 0]; dit(a.id, phrase(a)); } }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (parole) { const a = acteurs.get(parole.id); if (!a || (parole.vie -= dt) <= 0) parole = null; else { const [x, y] = versEcran(a.x, a.y - (a.genre === 'enfant' ? 120 : 176)); paroles(parole.l, x, y); } }
    for (let i = textes.length; i--;) { const q = textes[i]; q.vie -= dt; if (q.vie <= 0) { textes.splice(i, 1); continue; } const [x, y] = versEcran(q.x, q.y); c.globalAlpha = Math.min(1, q.vie * 2); texte(q.s, x, y - (1.1 - q.vie) * 42, 20, q.k); c.globalAlpha = 1; }
    for (let i = envols.length; i--;) { const q = envols[i]; q.u += dt * 1.7; if (q.u >= 1) { envols.splice(i, 1); dire('arrive', q.p); continue; } if (q.u < 0) continue; const e = q.u * q.u * (3 - 2 * q.u), im = image(q.p), r = 34 - e * 10; if (im) c.drawImage(im, lisse(q.x, q.bx, e) + Math.sin(q.u * 3.14) * q.cx - r / 2, lisse(q.y, q.by, e) - r / 2, r, r); }
  }
  const phrase = a => { if (a.genre === 'enfant') return PHRASES_ENFANT[Math.random() * PHRASES_ENFANT.length | 0]; const p = a.s.p; if (a.s.va && Math.random() < .7) return PHRASES_EQUIPE[Math.random() * PHRASES_EQUIPE.length | 0]; if (J.niveauConfiance(p) >= 2 && Math.random() < .25) return MERCIS[Math.random() * MERCIS.length | 0]; const T = [...METIERS[p.metier].phrases, ...ESPECES[p.L.sp].phrases, ...CARACTERES[p.caractere].phrases]; return T[Math.random() * T.length | 0]; };
  function dit(id, s) { c.font = '600 14px "Baloo 2",system-ui,sans-serif'; const l = ['']; for (const m of s.split(' ')) { if (c.measureText(l[l.length - 1] + ' ' + m).width > 168) l.push(m); else l[l.length - 1] += (l[l.length - 1] ? ' ' : '') + m; } parole = { id, l, vie: 2.2 + s.length * .045 }; }
  function paroles(l, x, y) { c.font = '600 14px "Baloo 2",system-ui,sans-serif'; c.textAlign = 'center'; const w = Math.max(...l.map(s => c.measureText(s).width)) + 22, h = l.length * 17 + 13, bx = Math.max(6, Math.min(W - w - 6, x - w / 2)), by = Math.max(haut + 4, y - h); c.fillStyle = '#fffaf0'; c.strokeStyle = '#2b1d3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 12, by); c.arcTo(bx + w, by, bx + w, by + h, 12); c.arcTo(bx + w, by + h, bx, by + h, 12); c.lineTo(Math.min(bx + w - 14, x + 7), by + h); c.lineTo(x, by + h + 9); c.lineTo(Math.max(bx + 14, x - 7), by + h); c.arcTo(bx, by + h, bx, by, 12); c.arcTo(bx, by, bx + w, by, 12); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#2b1d3a'; l.forEach((s, i) => c.fillText(s, bx + w / 2, by + 20 + i * 17)); }

  /* ---------- doigts, souris ---------- */
  const doigts = new Map(); let ramasse = false, bougeTot = 0, debut = 0, ecart = 0;
  const local = e => { const r = toile.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  function bulleSous(x, y, marge) { const g = jeu(), [mx, my] = versMonde(x, y), r = Math.max(30, marge / cam.z); for (let i = 0; i < g.salles.length; i++) { const s = g.salles[i]; if (!s || s.panne || s.tampon < 1 || !METIERS[s.p.metier].sort) continue; const [bx, by] = posBulle(i); if (Math.hypot(mx - bx, my - by) < r) return i; } return -1; }
  function prend(i) { const [bx, by] = posBulle(i), r = J.ramasser(jeu(), i); if (r) { eclats(bx, by, '#ffe08a', 7); dire('ramasse', { i, ...r }); } }
  function envole(i, r) { const [bx, by] = posBulle(i), [x, y] = versEcran(bx, by); let k = 0; for (const p in r.q) { for (let j = 0; j < Math.min(5, Math.ceil(r.q[p] / 3)); j++) envols.push({ p, u: -.07 * k++, x, y, bx: W / 2 + alea(-50, 50), by: haut * .7, cx: alea(-60, 60) }); textes.push({ x: bx, y: by - 26, s: '+' + court(r.q[p]), vie: 1.1, k: '#fff' }); } if (r.vendu >= 1) textes.push({ x: bx, y: by + 4, s: `+${court(r.vendu)} boulons`, vie: 1.1, k: '#ffd34d' }); }
  toile.addEventListener('pointerdown', e => {
    if (e.button > 0) return; const [x, y] = local(e); try { toile.setPointerCapture(e.pointerId); } catch {}
    doigts.set(e.pointerId, [x, y]); cam.but = null; cam.vx = cam.vy = 0; dire('touche');
    if (doigts.size === 1) { bougeTot = 0; debut = performance.now(); const i = deplace < 0 ? bulleSous(x, y, 26) : -1; ramasse = i >= 0; if (ramasse) prend(i); } else { ramasse = false; bougeTot = 99; const [a, b] = [...doigts.values()]; ecart = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  });
  let tPrec = 0;
  toile.addEventListener('pointermove', e => {
    const q = doigts.get(e.pointerId); if (!q) return; const [x, y] = local(e), dx = x - q[0], dy = y - q[1];
    if (doigts.size === 1) {
      bougeTot += Math.hypot(dx, dy);
      if (ramasse) { const n = Math.ceil(Math.hypot(dx, dy) / 20); for (let k = 1; k <= n; k++) { const i = bulleSous(q[0] + dx * k / n, q[1] + dy * k / n, 26); if (i >= 0) prend(i); } }
      else if (bougeTot > 7) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; const now = performance.now(), d = Math.max(.008, (now - tPrec) / 1000); tPrec = now; cam.vx = lisse(cam.vx, -dx / cam.z / d, .35); cam.vy = lisse(cam.vy, -dy / cam.z / d, .35); borne(); }
      doigts.set(e.pointerId, [x, y]);
    } else {
      const [a0, b0] = [...doigts.values()], m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2]; doigts.set(e.pointerId, [x, y]); const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const [wx, wy] = versMonde(...m0); cam.z *= d / (ecart || d); ecart = d; cam.z = Math.max(zMin() * .8, Math.min(zBase() * 3, cam.z)); cam.x = wx - (m[0] - W / 2) / cam.z; cam.y = wy - (m[1] - H / 2) / cam.z; borne();
    }
  });
  const fin = e => { const q = doigts.get(e.pointerId); if (!q) return; doigts.delete(e.pointerId); if (performance.now() - tPrec > 70) cam.vx = cam.vy = 0; if (!doigts.size && !ramasse && bougeTot <= 9 && e.type === 'pointerup' && performance.now() - debut < 700) tape(...q); if (!doigts.size) ramasse = false; };
  toile.addEventListener('pointerup', fin); toile.addEventListener('pointercancel', fin);
  toile.addEventListener('wheel', e => { e.preventDefault(); cam.but = null; if (e.ctrlKey || e.metaKey) { const [x, y] = local(e), [wx, wy] = versMonde(x, y); cam.z *= Math.exp(-e.deltaY * .008); borne(); cam.x = wx - (x - W / 2) / cam.z; cam.y = wy - (y - H / 2) / cam.z; } else { cam.y += e.deltaY / cam.z * .9; cam.x += e.deltaX / cam.z * .9; } borne(); }, { passive: false });
  function tape(x, y) {
    const g = jeu(), [mx, my] = versMonde(x, y), e = g.evenement;
    if (e?.type === 'raid' && my < 40) { let k = -1, m = 62; drones.forEach((d, i) => { const q = Math.hypot(d.x - mx, d.y - my); if (q < m) { m = q; k = i; } }); if (k >= 0) { const d = drones[k]; if (J.abattre(g)) { eclats(d.x, d.y, '#ff8a4a', 16); drones.splice(k, 1); secousse = .4; dire('boum'); } return; } }
    if (e?.type === 'meteorite' && Math.hypot(mx + 165, my + 40) < 95) { if (J.casser(g)) { e.touche = t + .15; eclats(-165, -50, '#d8a8ff', 9); dire('pioche'); } return; }
    if (g.porte && my < 20 && my > -240 && mx > -90 && mx < 330) return dire('porte');
    for (let i = 0; i <= g.salles.length; i++) { const p = posSalle(i); if (mx < p.x || mx > p.x + RW || my < p.y || my > p.y + RH) continue; if (i === g.salles.length) { if (J.libre(g) < 0) dire('creuser', i); return; } const s = g.salles[i]; if (!s) return dire('libre'); if (s.panne) { eclats(mx, my, '#ffd27a', 8); dire('repare', J.reparer(g, i)); return; } return dire('salle', i); }
    dire('vide');
  }

  prepare();
  return { creuse: i => chantiers.set(i, t), dessine, taille, vise, viseSalle, arriver, envole, dit, secoue: k => { secousse = Math.max(secousse, k); }, joie: id => { const a = acteurs.get(id); if (a) { a.joie = 1.6; eclats(a.x, a.y - 130, '#ff7a9a', 8); } }, fete: i => { const p = posSalle(i); for (const k of ['#ffd34d', '#ff8fae', '#8fe0ff', '#a8f08a']) eclats(p.x + RW / 2, p.y + 80, k, 9); }, marges: (h, b) => { haut = h; bas = b; borne(); }, deplacer: i => { deplace = i; }, qualite: q => { dprMax = q; taille(); }, vider: () => acteurs.clear(), cam, versEcran, posSalle, posBulle };
}
export function court(n) { n = Math.floor(n + 1e-6); if (n < 10000) return String(n).replace(/(\d)(\d{3})$/, '$1 $2'); const u = ['', 'k', 'M', 'Md', 'T', 'P', 'E', 'Z', 'Y', 'R', 'Q']; let i = 0; while (n >= 999.5 && i < 10) { n /= 1000; i++; } return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : n.toFixed(0)).replace('.', ',') + u[i]; }
