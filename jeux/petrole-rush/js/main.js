import * as T from '../lib/three.module.min.js';
import * as M from './models.js';
import * as A from './audio.js';
import { zone, value, gain, fmt, seeded, BIOMES } from './zones.js';
import { Goo, Waves } from './goo.js';

// ===== Réglages du jeu =====================================================
const HALF = 7, DEPTH = 14, BW = 17, YAW = 0.47, PITCH = 0.93;
const SHOWN = 150, PAD_MAX = 240, BILL_MAX = 380; // plafonds d'affichage : la foule en plus attend hors écran et remplace ceux qui partent
const PER = 3, BILLS = 5;                       // articles par client, billets par client
const RATE = [0, 3.2, 14, 30], CAPS = [15, 30, 60], SPEEDS = [5.2, 6.6, 8];
const PRICE = { belt1: 25, dam: 35, mach: 60, count2: 60, belt2: 40, up: 50, drone: 80, mach3: 90, link: 100, open: 250 };
let MX, MZ, PX, PZ, BELTS; const CX = [-3.6, 3.8], CZ = -5.6; // la disposition vient de zones.js

// ===== Moteur ==============================================================
const $ = id => document.getElementById(id), canvas = $('c');
const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setClearColor(0x5aa757);
const scene = new T.Scene(); scene.fog = new T.Fog(0x5aa757, 52, 85);
const cam = new T.PerspectiveCamera(30, 1, 5, 110);
M.initMaterials();
{ // petit studio lumineux pour les reflets
  const s = new T.Scene(); s.background = new T.Color(0x9fc4e6);
  const add = (c, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(3), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(0xffffff, 0, 8, 2, 9, 5); add(0xfff0d0, -8, 4, 4, 3, 7); add(0xffffff, 6, 5, 6, 2, 6);
  const fl = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: 0x8a7458 })); fl.rotation.x = -Math.PI / 2; fl.position.y = -6; s.add(fl);
  const p = new T.PMREMGenerator(R); scene.environment = p.fromScene(s, 0.03).texture; p.dispose();
}
scene.add(new T.HemisphereLight(0xeaf4ff, 0xb08c68, 1.5));
const sun = new T.DirectionalLight(0xffeed2, 2.75); sun.castShadow = true; 
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 15, bottom: -15, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04; scene.add(sun, sun.target);

// ===== Graphismes : 7 niveaux ==============================================
const TIERS = [ // px : netteté max, sh : ombres, every : 1 ombre recalculée toutes les n images, ol : contours (0 aucun, 1 objets, 2 tout)
  { n: 'Très bas', px: 0.8, sh: 0, ol: 0 }, { n: 'Bas', px: 1.1, sh: 0, ol: 1 }, { n: 'Moyen', px: 1.4, sh: 1024, every: 2, ol: 1 }, { n: 'Élevé', px: 1.8, sh: 1024, every: 1, ol: 2 },
  { n: 'Très élevé', px: 2.2, sh: 2048, every: 1, ol: 2, crowdSh: 1 }, { n: 'Ultra', px: 2.6, sh: 2048, every: 1, ol: 2, crowdSh: 1, hi: 1 }, { n: 'Maximum', px: 4, sh: 3072, every: 1, ol: 2, crowdSh: 1, hi: 1 }];
const FPS = [24, 30, 40, 60, 90, 120, 0];
const G = { q: -1, fps: 60, show: false, dyn: true }; try { Object.assign(G, JSON.parse(localStorage.getItem('petrole-rush-gfx')) || {}); } catch {}
if (!(G.q >= -1 && G.q < 7)) G.q = -1; if (!FPS.includes(G.fps)) G.fps = 60;
const Q = {}; let tier = 0, dyn = 1; // dyn : facteur de résolution dynamique
function applyTier(i) {
  tier = i; Object.assign(Q, { crowdSh: 0, hi: 0, every: 1 }, TIERS[i]); Q.blob = !Q.crowdSh; Q.px = Math.min(Q.px, devicePixelRatio || 1); dyn = 1;
  sun.castShadow = Q.sh > 0; if (Q.sh && sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); sun.shadow.map?.dispose(); sun.shadow.map = null; }
  M.mats.outline.visible = Q.ol > 1; M.mats.thin.visible = Q.ol > 0;
  people.forEach((b, n) => { const o = b.m.userData.o; b.m.castShadow = false; o.castShadow = !!Q.crowdSh; o.visible = Q.ol > 1; b.m.geometry = bodies[Q.hi ? 1 : 0][n]; o.geometry = bodies[0][n]; /* contour et ombre : version légère */ }); resize();
}
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio((Q.px || 1) * dyn); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);

// ===== Outils ==============================================================
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const back = t => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
const mat = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0, sy = s) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, sy, s));
const tweens = [];
const tween = (dur, fn, done, delay = 0) => tweens.push({ t: -delay, dur, fn, done });
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), c); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const speckle = (base, cols, n, r) => { const t = canvasTex(512, 512, x => { x.fillStyle = base; x.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.globalAlpha = rnd(0.05, 0.22); x.beginPath(); x.ellipse(rnd(512), rnd(512), rnd(1, r), rnd(1, r * 0.6), rnd(3), 0, 7); x.fill(); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

// ===== Décor ===============================================================
const zz = k => -k * DEPTH, WX = -HALF - BW;
const sand = speckle('#c2a67f', ['#b18f64', '#d8bd95', '#a98658'], 420, 42), grass = speckle('#4c9150', ['#3d8045', '#62a55c', '#37753f'], 520, 30), pale = speckle('#b9c2b4', ['#a4b0a0', '#d0d8ca', '#98a494'], 520, 30);
const shared = {}, keep = (id, f) => { if (!shared[id]) { shared[id] = f(); shared[id].userData.shared = 1; } return shared[id]; };
// Le monde est construit par tronçons autour du joueur, puis libéré derrière lui : il peut donc être infini.
const chunks = {}, basins = {}, norths = {};
function ground(g, x, z, w, d, tex, tint) { // coordonnées de texture continues d'un tronçon à l'autre
  const geo = new T.PlaneGeometry(w, d), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + (uv.getX(i) - 0.5) * w) / 14, ((uv.getY(i) - 0.5) * d - (z - g.userData.z)) / 14);
  const m = new T.Mesh(geo, new T.MeshLambertMaterial({ map: tex, color: tint })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z); m.receiveShadow = true; g.add(m);
}
function buildChunk(k) {
  const d = zone(Math.max(0, k)), rn = seeded(k + 5000), rr = (a, b) => a + rn() * (b - a), z = zz(k), g = new T.Group(), ol = { outline: M.mats.outline }; g.userData.z = z; chunks[k] = g; scene.add(g);
  const bio = d.biome, gt = bio === BIOMES[0] ? grass : pale, logs = [], trees = [], stones = [], posts = [];
  const line = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.45); for (let i = 0; i < n; i++) logs.push(mat(lerp(x0, x1, i / n), 0, lerp(z0, z1, i / n), i, 1, 0, 0, rr(0.92, 1.08)).clone()); };
  const put = (x, z, p = 0.72) => { if (rn() < p) trees.push(mat(x + rr(-0.9, 0.9), 0, z + rr(-0.9, 0.9), rr(0, 6), rr(0.75, 1.2)).clone()); };
  if (k < 0) { // forêt au sud du départ
    ground(g, -10, HALF + 21, 112, 42, gt, bio.grass); line(WX, HALF, HALF, HALF); posts.push(mat(-HALF, 0, HALF).clone(), mat(HALF, 0, HALF).clone());
    for (let x = -32; x < 30; x += 2.9) for (let q = 10; q < 26; q += 2.9) put(x, q); for (let i = 0; i < 20; i++) stones.push(mat(rr(-24, 22), 0.1, rr(9, 20), rr(0, 6), rr(0.4, 1.1)).clone());
  } else {
    ground(g, 0, z, 14.4, DEPTH, sand, bio.sand); ground(g, HALF + 21.2, z, 42, DEPTH, gt, bio.grass); ground(g, WX - 15, z, 30, DEPTH, gt, bio.grass);
    line(HALF, z + HALF, HALF, z - HALF); line(WX, z + HALF, WX, z - HALF); line(WX, z - HALF, -HALF, z - HALF); posts.push(mat(-HALF, 0, z - HALF).clone(), mat(HALF, 0, z - HALF).clone());
    for (let q = z + 5.6; q > z - HALF; q -= 2.9) { for (let x = 12; x < 26; x += 2.9) put(x, q); for (let x = -27; x > -36; x -= 2.9) put(x, q); }
    for (let i = 0; i < 6; i++) stones.push(mat(rr(11, 22), 0.1, z + rr(-7, 7), rr(0, 6), rr(0.4, 1.2)).clone());
    const c = M.crates(); c.position.set(5.9, 0, z + 5.9); c.rotation.y = rr(-0.3, 0.3); g.add(c); buildBasin(k, d, g);
  }
  M.scatter(g, keep('log', M.logGeo), logs, ol); M.scatter(g, keep('tree' + BIOMES.indexOf(bio), () => M.treeGeo(bio.tree)), trees, ol); M.scatter(g, keep('stone', () => M.rockGeo('#97a2a5')), stones, ol); M.scatter(g, keep('post', M.postGeo), posts, ol);
  M.mats.outline.needsUpdate = false;
}
function dropChunk(k) {
  const g = chunks[k]; scene.remove(g); const fixed = new Set(Object.values(M.mats));
  g.traverse(o => { if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) if (!fixed.has(m)) { if (m.map && ![sand, grass, pale].includes(m.map)) m.map.dispose(); m.dispose(); } });
  delete chunks[k]; delete basins[k]; delete norths[k];
}
function syncChunks(k) {
  for (const i of Object.keys(chunks)) if (+i < k - 2 || +i > k + 3) dropChunk(i);
  for (let i = Math.max(-1, k - 2); i <= k + 3; i++) if (!chunks[i]) buildChunk(i);
  for (let i = obstacles.length; i--;) if (obstacles[i].z > zz(k - 2)) obstacles.splice(i, 1);
}
function buildBasin(k, d, g) {
  const z = zz(k), x = -HALF - BW / 2, liq = M.makeLiquid(d, BW), dam = M.makeDam();
  const wall = new T.MeshStandardMaterial({ color: k ? 0x8b7355 : 0x4a4a55, roughness: 1, envMapIntensity: 0.2 });
  const fl = new T.Mesh(new T.PlaneGeometry(BW, DEPTH), wall); fl.rotation.x = -Math.PI / 2; fl.position.set(x, -1.6, z); fl.receiveShadow = true;
  const side = new T.Mesh(new T.PlaneGeometry(BW, 1.6), wall); side.position.set(x, -0.8, z - HALF + 0.02);
  const w2 = new T.Mesh(new T.PlaneGeometry(DEPTH, 1.6), wall); w2.rotation.y = Math.PI / 2; w2.position.set(WX + 0.02, -0.8, z);
  liq.position.set(x, 1.3, z); dam.position.set(-HALF, 0.87, z); g.add(fl, side, w2, liq, dam);
  let rocks = null;
  if (d.rock) {
    rocks = M.instanced(M.rockGeo(d.rock), 190, { mat: k > 1 ? M.mats.shiny : M.mats.main, outline: M.mats.outline }); rocks.userData.p = [];
    for (let i = 0; i < 190; i++) { const c = i % 15, r = i / 15 | 0; rocks.userData.p.push([x - BW / 2 + 0.8 + c * 1.12 + (r % 2) * 0.4 - 0.2, rnd(0.55, 1.15), z - HALF + 0.75 + r * 1.06, rnd(6), rnd(0.78, 1)]); }
    g.add(rocks); liq.visible = false; setRocks(rocks, 0); rocks.computeBoundingSphere(); rocks.boundingSphere.radius += 3; rocks.frustumCulled = true; rocks.userData.o.boundingSphere = rocks.boundingSphere; rocks.userData.o.frustumCulled = true;
  }
  basins[k] = { liq, dam, rocks, level: 1, bulge: 0, red: 0, tb: 0, tr: 0 };
  const n = 32, L = M.instanced(keep('log', M.logGeo), n, { outline: M.mats.outline }), o = { L, n }; g.add(L);
  o.set = f => { for (let i = 0; i < n; i++) { const e = clamp(f * 1.8 - i / n * 0.8, 0, 1); L.setMatrixAt(i, mat(lerp(-HALF, HALF, i / (n - 1)), e * (3 - e * 5), z - HALF, i, Math.max(0.001, 1 - e * e), e * 2)); } L.instanceMatrix.needsUpdate = true; L.visible = f < 1; };
  o.set(0); L.computeBoundingSphere(); L.frustumCulled = true; norths[k] = o;
}
function setRocks(r, f) { r.userData.p.forEach(([x, y, z, a, s], i) => r.setMatrixAt(i, mat(x, y - f * 2.6, z, a + f, s, f, 0, s * (1 - f * 0.6)))); r.instanceMatrix.needsUpdate = true; }

// ===== Lots dynamiques =====================================================
const goods = new M.Batch(scene, M.goodsGeo('can', zone(0).col), 560); let goodsOld = null;
const goo = new Goo(scene), waves = new Waves(M.LX, M.LZ), drops = [];
const dropB = new M.Batch(scene, M.merge([M.part(new T.IcosahedronGeometry(0.16, 1), '#ffffff')]), 220, { outline: M.mats.thin, shadow: false, mat: new T.MeshStandardMaterial({ roughness: 0.15, envMapIntensity: 1.3 }) });
const splash = (x, y, z, n, v = 4, vx = 0) => { for (let i = 0; i < n && drops.length < 220; i++) { const a = rnd(6.28), r = rnd(v); drops.push({ x, y, z, vx: vx + Math.cos(a) * r, vz: Math.sin(a) * r, vy: rnd(1, 2 + v), t: 0, d: rnd(0.45, 0.9), s: rnd(0.5, 1.5) }); } };
const billB = new M.Batch(scene, M.billGeo(), 950);
const SKINS = [['#a8694a', '#2b1d1a', '#f3e7da'], ['#e0a27c', '#6b3d22', '#dfe6ee'], ['#7b4a35', '#1a1514', '#f6dcc0'], ['#ffd23c', '#ff9d1c', '#ffe680']];
const bodies = [SKINS.map(c => M.customerGeo(...c, false)), SKINS.map(c => M.customerGeo(...c, true))];
const people = bodies[0].map(g => new M.Batch(scene, g, 90));
const blobTex = canvasTex(64, 64, x => { const g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(60,38,16,.55)'); g.addColorStop(1, 'rgba(60,38,16,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
const blobB = new M.Batch(scene, new T.PlaneGeometry(1.25, 1.1).rotateX(-Math.PI / 2), 170, { outline: null, shadow: false, mat: new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }) });
const puffB = new M.Batch(scene, M.merge([M.part(new T.IcosahedronGeometry(0.4, 1), '#ffffff')]), 160, { outline: null, shadow: false, mat: new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: 0x999999, transparent: true, opacity: 0.85 }) });
const sparkB = new M.Batch(scene, M.merge([M.part(new T.OctahedronGeometry(0.13), '#ffffff')]), 260, { outline: null, shadow: false, mat: new T.MeshBasicMaterial({ color: 0xffe45c }) });
const puffs = [], sparks = [], flying = [], bills = [];
const puff = (x, y, z, n = 3) => { for (let i = 0; i < n && puffs.length < 160; i++) puffs.push({ x: x + rnd(-0.3, 0.3), y: y + rnd(0.5), z: z + rnd(-0.3, 0.3), vy: rnd(0.6, 1.6), s: rnd(0.6, 1.2), t: 0, d: rnd(0.35, 0.6) }); };
const spark = (x, y, z, n, v = 5) => { for (let i = 0; i < n && sparks.length < 260; i++) { const a = rnd(6.28), r = rnd(0.3, 1) * v; sparks.push({ x, y, z, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: rnd(3, 8), t: 0, d: rnd(0.5, 1), s: rnd(0.6, 1.5) }); } };
const glowTex = canvasTex(64, 128, x => { const g = x.createLinearGradient(0, 128, 0, 0); g.addColorStop(0, 'rgba(255,214,70,.95)'); g.addColorStop(1, 'rgba(255,214,70,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); });
function flash(x, z, r) { // colonne de lumière + anneaux + étincelles
  const mt = new T.MeshBasicMaterial({ map: glowTex, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
  const box = new T.Mesh(new T.CylinderGeometry(r, r, 3.4, 4, 1, true).rotateY(Math.PI / 4), mt), ring = new T.Mesh(M.tor(1, 0.05, 6, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe88a, transparent: true }));
  box.position.set(x, 1.7, z); ring.position.set(x, 0.4, z); scene.add(box, ring);
  tween(0.9, t => { mt.opacity = 1 - t; box.scale.set(1 + t * 0.15, 0.4 + t, 1 + t * 0.15); ring.scale.setScalar(r * (0.4 + t * 1.3)); ring.position.y = 0.3 + t * 2; ring.material.opacity = 1 - t; }, () => { scene.remove(box, ring); box.geometry.dispose(); ring.geometry.dispose(); mt.dispose(); ring.material.dispose(); });
  spark(x, 0.6, z, 26);
}
const sprite = (size, draw) => { const s = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, draw), depthTest: false })); s.scale.setScalar(size); s.renderOrder = 9; s.visible = false; scene.add(s); return s; };
const warn = sprite(2.1, x => { x.lineJoin = 'round'; x.beginPath(); x.moveTo(64, 18); x.lineTo(114, 106); x.lineTo(14, 106); x.closePath(); x.lineWidth = 22; x.strokeStyle = '#4a3208'; x.stroke(); x.lineWidth = 12; x.strokeStyle = '#ffc52e'; x.stroke(); x.fillStyle = '#ffc52e'; x.fill(); x.fillStyle = '#33270f'; x.beginPath(); x.roundRect(56, 42, 16, 36, 7); x.fill(); x.beginPath(); x.arc(64, 93, 8.500, 0, 7); x.fill(); });
const happy = sprite(0.95, x => { x.beginPath(); x.arc(64, 64, 50, 0, 7); x.fillStyle = '#ffd23c'; x.fill(); x.lineWidth = 7; x.strokeStyle = '#5a3c0a'; x.stroke(); x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.arc(64 + s * 21, 56, 10, 3.4, 6); x.stroke(); } x.beginPath(); x.arc(64, 72, 25, 0, Math.PI); x.closePath(); x.fillStyle = '#8c2a1c'; x.fill(); x.stroke(); });
// Améliorations permanentes du labo, payées en étoiles, sans niveau maximum (sauf la vitesse).
const LAB = [
  { id: 'dam', n: 'Barrage anti-fuite', t: l => ['', 'fuites 2 fois plus petites, et plus tard', 'fuites 4 fois plus petites, encore plus tard', 'plus jamais de fuite, dans aucune zone'][l], max: 3 },
  { id: 'flow', n: 'Débit des machines', t: l => `+${l * 15} %` }, { id: 'cap', n: 'Sac à dos', t: l => `+${l * 5} objets` }, { id: 'val', n: 'Prix de vente', t: l => `+${l * 20} %` }, { id: 'belt', n: 'Vitesse des tapis', t: l => `+${l * 12} %`, max: 15 },
  { id: 'exp', n: 'Vente des anciennes matières', t: l => `+${l * 25} %` }, { id: 'suck', n: 'Aspirateur à fluide', t: l => `+${l * 15} % de portée`, max: 12 }, { id: 'turbo', n: 'Durée du turbo', t: l => `+${l * 1.5} s`.replace('.', ',') }, { id: 'spd', n: 'Baskets', t: l => `+${l * 5} %`, max: 12 }];
const lab = id => S.lab[id] || 0, labCost = l => 1 + Math.floor(l * 0.75), tb = x => S.turbo > 0 ? x : 1;
const capMax = () => Math.min(150, CAPS[S.cap] + lab('cap') * 5), rate = () => RATE[Z.lvl] * (1 + lab('flow') * 0.15) * (Z.d.trait?.rate || 1) * tb(2), billV = () => Z.d.mult * (1 + lab('val') * 0.2) * (Z.d.trait?.pay || 1);
const joyMark = () => { happy.userData.t = 1.5; };

// ===== État ================================================================
const S = { k: 0, money: 0, cap: 0, spd: 0, time: 0, carry: 0, started: false, stars: 0, drone: 0, links: 0, gauge: 0, turbo: 0, lab: {} };
const SAVE = 'petrole-rush-1';
const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ k: S.k, money: S.money, cap: S.cap, spd: S.spd, time: S.time, stars: S.stars, drone: S.drone, links: S.links, lab: S.lab })); } catch {} };
let Z = null; const obstacles = [];
const P = { ...M.makePlayer(), x: 1.5, z: 0.5, vx: 0, vz: 0, a: 0.5, walk: 0, lx: 0, lz: 0, lvx: 0, lvz: 0 }; scene.add(P.g);
const input = { x: 0, y: 0 };
const block = (x, z, w, d) => obstacles.push({ x, z, w, d });

// ===== Dalles d'achat ======================================================
const icons = {
  belt(x) { x.lineWidth = 7; x.strokeRect(70, 44, 116, 74); for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(70 + i * 23, 44); x.lineTo(70 + i * 23, 118); x.stroke(); } },
  up(x) { x.beginPath(); [[128, 22], [180, 76], [150, 76], [150, 124], [106, 124], [106, 76], [76, 76]].forEach(p => x.lineTo(...p)); x.closePath(); x.fill(); },
  counter(x) { x.fillRect(66, 74, 124, 18); x.fillRect(78, 92, 14, 32); x.fillRect(164, 92, 14, 32); x.fillRect(84, 40, 44, 32); },
  cap(x) { x.beginPath(); x.roundRect(82, 48, 92, 76, 20); x.fill(); x.lineWidth = 11; x.beginPath(); x.arc(128, 48, 22, Math.PI, 0); x.stroke(); x.clearRect(100, 84, 56, 8); },
  spd(x) { for (const o of [0, 46]) { x.beginPath(); [[74 + o, 36], [104 + o, 36], [140 + o, 78], [104 + o, 120], [74 + o, 120], [110 + o, 78]].forEach(p => x.lineTo(...p)); x.closePath(); x.fill(); } },
  open(x) { x.lineWidth = 11; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const X = 128 + a * 46, Y = 76 + b * 44; x.beginPath(); x.moveTo(128 + a * 12, 76 + b * 12); x.lineTo(X, Y); x.moveTo(X - a * 26, Y); x.lineTo(X, Y); x.lineTo(X, Y - b * 26); x.stroke(); } },
  dam(x) { x.beginPath(); x.moveTo(128, 20); x.lineTo(178, 38); x.quadraticCurveTo(178, 100, 128, 128); x.quadraticCurveTo(78, 100, 78, 38); x.closePath(); x.fill(); x.save(); x.strokeStyle = '#8d7052'; x.lineWidth = 11; x.lineJoin = 'round'; x.beginPath(); x.moveTo(104, 72); x.lineTo(122, 90); x.lineTo(154, 54); x.stroke(); x.restore(); },
  link(x) { x.lineWidth = 11; x.beginPath(); x.moveTo(66, 108); x.lineTo(160, 108); x.lineTo(160, 58); x.stroke(); x.beginPath(); x.moveTo(132, 62); x.lineTo(188, 62); x.lineTo(160, 26); x.closePath(); x.fill(); for (const a of [70, 104]) x.fillRect(a, 74, 24, 24); },
  drone(x) { x.beginPath(); x.roundRect(98, 58, 60, 44, 12); x.fill(); x.lineWidth = 9; for (const a of [-1, 1]) { x.beginPath(); x.moveTo(128 + a * 30, 62); x.lineTo(128 + a * 58, 42); x.stroke(); x.fillRect(128 + a * 58 - 26, 30, 52, 9); } x.beginPath(); x.arc(128, 112, 12, 0, Math.PI); x.stroke(); },
  mach(x) { x.beginPath(); x.arc(128, 74, 40, Math.PI, 0); x.lineTo(168, 108); x.lineTo(88, 108); x.fill(); x.fillRect(76, 112, 104, 14); x.fillRect(116, 22, 24, 14); },
};
class Tile {
  constructor(id, x, z, cost, icon, label, done) {
    Object.assign(this, { id, x, z, cost, left: cost, icon, label, done, t: 0, hot: 0 });
    this.c = document.createElement('canvas'); this.c.width = this.c.height = 256; this.tex = new T.CanvasTexture(this.c); this.tex.colorSpace = T.SRGBColorSpace; this.tex.anisotropy = 4;
    this.m = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false })); this.m.rotation.set(-Math.PI / 2, 0, 0.18); this.m.position.set(x, 0.035, z); this.m.scale.setScalar(0.01); scene.add(this.m); this.draw();
  }
  draw() {
    const x = this.c.getContext('2d'); x.clearRect(0, 0, 256, 256);
    x.fillStyle = this.hot > 0 ? '#2ab4e8' : '#8d7052'; x.beginPath(); x.roundRect(22, 22, 212, 212, 12); x.fill();
    if (this.cost) { const f = 1 - this.left / this.cost; x.fillStyle = '#3ecb52'; x.globalAlpha = 0.75; x.fillRect(22, 22 + 212 * (1 - f), 212, 212 * f); x.globalAlpha = 1; }
    x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round';
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { x.save(); x.translate(128, 128); x.scale(a ? 1 : -1, b ? 1 : -1); x.beginPath(); x.moveTo(76, 118); x.arcTo(118, 118, 118, 76, 24); x.lineTo(118, 76); x.stroke(); x.restore(); }
    x.fillStyle = x.strokeStyle = '#fff'; x.save(); if (!this.cost) x.translate(0, 34); icons[this.icon](x); x.restore();
    if (this.cost) {
      const s = fmt(Math.ceil(this.left)); x.font = (s.length > 4 ? '50px' : '62px') + ' "Lilita One","Arial Rounded MT Bold",sans-serif'; x.textBaseline = 'middle'; const w = x.measureText(s).width, X = 128 - (w + 62) / 2;
      x.fillStyle = '#2c7d33'; x.beginPath(); x.roundRect(X, 163, 52, 34, 6); x.fill(); x.fillStyle = '#5fdc62'; x.beginPath(); x.roundRect(X + 4, 167, 44, 26, 4); x.fill(); x.fillStyle = '#d6ffc8'; x.beginPath(); x.arc(X + 26, 180, 8, 0, 7); x.fill();
      x.lineWidth = 12; x.strokeStyle = '#33261a'; x.lineJoin = 'round'; x.strokeText(s, X + 62, 183); x.fillStyle = '#fff'; x.fillText(s, X + 62, 183);
    }
    this.tex.needsUpdate = true;
  }
  update(dt) {
    this.t += dt; const on = !cine && Math.abs(P.x - this.x) < 1.25 && Math.abs(P.z - this.z) < 1.25, was = this.hot > 0;
    this.hot = on ? this.hot + dt : 0; this.m.scale.setScalar(back(clamp(this.t * 3, 0.01, 1)) * (on ? 1.1 : 1 + Math.sin(this.t * 4) * 0.025));
    if (on && this.hot > 0.12 && this.t > 0.4) {
      if (this.left > 0 && S.money > 0) {
        const pay = Math.min(this.left, S.money, this.cost / 1.0 * dt); S.money -= pay; this.left -= pay; this.f = (this.f || 0) + dt;
        if (S.money < 0.001) S.money = 0;
        if (this.f > 0.045) { this.f = 0; fly('bill', stackTop(P.billN, -1), new T.Vector3(this.x, 0.1, this.z), 0.28, 1.2); A.play('pay', (1 - this.left / this.cost) * 24); }
        if ((this.dr = (this.dr || 0) + 1) % 5 === 0) this.draw();
      }
      if (this.left <= 0.01) { S.money = Math.round(S.money); this.kill(); joyMark(); A.play('build'); navigator.vibrate?.(30); this.done(); return; }
    }
    if (was !== this.hot > 0) this.draw();
  }
  kill() { scene.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); this.tex.dispose(); if (Z) Z.tiles = Z.tiles.filter(t => t !== this); }
}
const addTile = (id, x, z, cost, icon, label, done) => Z.tiles.push(new Tile(id, x, z + zz(Z.k), Math.max(cost ? 1 : 0, Math.round(cost * Z.d.mult * (Z.d.trait?.price || 1))), icon, label, done));

// ===== Constructions =======================================================
const popIn = o => tween(0.55, t => o.scale.setScalar(Math.max(0.01, back(t))));
const root = () => chunks[Z.k];
function buildMachine(lvl, quiet) {
  if (Z.mach) root().remove(Z.mach);
  Z.lvl = lvl; Z.mach = M.makeMachine(Math.min(2, lvl), Z.d); Z.mach.position.set(MX, 0, MZ + zz(Z.k)); if (lvl > 2) { Z.mach.children.forEach(o => o.position.y += 0.35); Z.mach.add(M.solid([M.part(M.cyl(1.75, 1.85, 0.35, 22), '#ffd23c', [0, 0.17, 0])])); } root().add(Z.mach);
  if (lvl === 1) block(MX, MZ + zz(Z.k), 1.3, 1.2);
  if (!quiet) { popIn(Z.mach); flash(MX, MZ + zz(Z.k), 1.8); shake = 0.25; }
}
function buildCounter(i, quiet) {
  const c = Z.counters[i]; if (c.g) root().remove(c.g);
  c.built = true; c.g = M.makeCounter(false); c.g.position.set(c.x, 0, CZ + zz(Z.k)); root().add(c.g); if (!c.blk) { c.blk = 1; block(c.x, CZ + zz(Z.k), 1.45, 0.65); }
  if (!quiet) { popIn(c.g); flash(c.x, CZ + zz(Z.k), 1.9); }
}
function buildBelt(i, quiet) {
  const b = M.makeBelt(BELTS[i]); b.g.position.z = zz(Z.k); b.on = quiet; b.q = []; root().add(b.g); Z.counters[i].belt = b; b.reveal(quiet ? 1 : 0);
  if (!quiet) { const v = new T.Vector3(); tween(1.1, t => { b.reveal(t); b.at(b.len * t, v); if (rnd() < 0.7) spark(v.x, 0.3, v.z + zz(b.k), 2, 2); }, () => { b.on = true; }); b.k = Z.k; }
}
const skin = d => d.k && Math.random() < (d.trait?.vip || 0.05) ? 3 : Math.random() * 3 | 0;
const css = c => c, fogTo = new T.Color(0x5aa757);
function newZone(k) {
  const d = zone(k), z = zz(k); syncChunks(k); ({ MX, MZ, PX, PZ, belts: BELTS } = d.L); S.gauge = Math.min(S.gauge, 0.99); goo.reset(z, d.liquid); waves.reset(); dropB.m.material.color.set(d.liquid[1]); $('gz').style.background = `linear-gradient(${css(d.liquid[2])}, ${css(d.liquid[1])} 45%, ${css(d.liquid[0])})`;
  goodsOld?.dispose(); goodsOld = goods.m.geometry; goods.geo(M.goodsGeo(d.kind, d.col)); goods.m.material = d.kind === 'can' ? M.mats.main : M.mats.shiny; fogTo.set(d.biome.fog);
  Z = { leak: 0, leakT: 22 + lab('dam') * 20, safe: 0, sucked: 0, k, d, lvl: 0, produced: 0, total: d.crowd * PER, acc: 0, pad: 0, tiles: [], counters: CX.map(x => ({ x, stock: 0, t: 0, belt: null, built: false })), crowd: [], left: d.crowd, flags: {}, clear: false };
  if (S.links) buildExport(false);
  const pad = new T.Group(), a = new T.Mesh(new T.BoxGeometry(2.7, 0.05, 2.3), new T.MeshStandardMaterial({ color: 0xf3f6f8, roughness: 0.8 })), b = new T.Mesh(new T.BoxGeometry(2.45, 0.06, 2.05), new T.MeshStandardMaterial({ color: 0x7c8794, roughness: 0.9 }));
  b.position.y = 0.01; a.receiveShadow = b.receiveShadow = true; pad.add(a, b); pad.position.set(PX, 0.03, PZ + z); root().add(pad); Z.padM = pad;
  const cols = 12, shown = Math.min(SHOWN, d.crowd), rows = Math.ceil(shown / cols); Z.wait = d.crowd - shown;
  for (let i = 0; i < shown; i++) { const c = i % cols, r = i / cols | 0; Z.crowd.push({ x: -6.1 + c * 1.1 + (r % 2) * 0.35 + rnd(-0.14, 0.14), z: z - HALF - 1.05 - r * (12.2 / rows) + rnd(-0.12, 0.12), a: rnd(-0.5, 0.5), p: rnd(6.28), s: rnd(0.95, 1.1), born: -(r * 0.07 + c * 0.015) - 0.2, st: 0, g: skin(d) }); }
}
function stageStatic(k) { // zone déjà terminée, au rechargement
  newZone(k); buildMachine(2, true); for (const i of [0, 1]) { buildCounter(i, true); buildBelt(i, true); } finishBasin(k); norths[k].set(1);
}
const finishBasin = k => { const b = basins[k]; b.level = 0; if (b.rocks) b.rocks.visible = false; b.liq.visible = true; };
function openFirst() {
  newZone(0); buildCounter(0, true); basins[0].tb = basins[0].bulge = 2.1; basins[0].tr = 1; P.x = 1.6; P.z = zz(0) - 0.4;
  addTile('m1', MX, MZ, 0, 'mach', 'Installe la pompe', () => { buildMachine(1); basins[0].tb = 0.12; basins[0].tr = 0; });
}
function openZone(k, quiet) {
  newZone(k); const b = basins[k];
  if (quiet) { buildMachine(1, true); buildCounter(0, true); if (b.rocks) b.rocks.visible = false; b.liq.visible = true; return; }
  A.play('open'); shake = 0.5; cine = { t: 0, d: 3.4, x: -2.5, z: zz(k) - 1 };
  tween(0.9, t => norths[k - 1].set(t), null);
  tween(0.01, () => {}, () => { buildMachine(1); A.play('build'); }, 0.7); tween(0.01, () => {}, () => buildCounter(0), 1.1);
  b.liq.visible = true; b.liq.position.y = -1.4; b.melt = 0; b.tb = 2.1; b.tr = 1; b.liq.userData.u.uHot.value = 1;
  tween(2, t => { b.melt = t; setRocks(b.rocks, t); if (rnd() < 0.5) { const u = rnd(0.1, 0.95), w = rnd(0.1, 0.9); waves.hit(u, w, 4, -7); splash(WX + u * BW, 0.6, zz(k) - HALF + w * DEPTH, 5, 4); if (rnd() < 0.5) puff(WX + u * BW, 1, zz(k) - HALF + w * DEPTH, 1); } }, () => { b.rocks.visible = false; b.melt = undefined; }, 1.0);
  tween(2, t => { b.liq.userData.u.uHot.value = 1 - t; }, () => { b.tb = 0.12; b.tr = 0; }, 3);
  const d = zone(k); toast(`${d.name} : se vend x${gain(k).toFixed(1).replace('.', ',')}`); toastT = 2.6; if (d.trait) tween(0.01, () => {}, () => { toast(`Bonus : ${d.trait.n}`); toastT = 2.6; }, 2.6); save();
}
function progress() { // fait apparaître les dalles au bon moment
  const f = Z.flags, m = Z.d.mult, z = Z, sold = Z.d.crowd - Z.left, n = Z.k;
  const upCap = n % 2 === 0, canUp = upCap ? S.cap < 2 : S.spd < 2;
  if (!f.b1 && sold >= 3) { f.b1 = 1; addTile('belt1', -2.9, -1.1, PRICE.belt1, 'belt', 'Achète le tapis', () => { buildBelt(0); f.b1d = 1; }); }
  if (lab('dam') >= 3 && Z.lvl && !Z.safe && !cine) { f.dm = 1; Z.tiles.find(t => t.id === 'dam')?.kill(); goo.n = 0; secure(); }
  if (!f.dm && Z.lvl && (sold >= 3 || n) && Z.left && !cine) { f.dm = 1; addTile('dam', -5.1, 5.55, PRICE.dam, 'dam', 'Renforce le réservoir', secure); }
  if (f.b1d && !f.m2 && Z.left) { f.m2 = 1; addTile('mach', 0.6, 5.6, PRICE.mach, 'up', 'Améliore la machine', () => { buildMachine(2); f.m2d = 1; });
    const c = Z.counters[1]; c.g = M.makeCounter(true); c.g.position.set(c.x, 0, CZ + zz(n)); root().add(c.g); popIn(c.g); c.blk = 1; block(c.x, CZ + zz(n), 1.45, 0.65);
    addTile('count2', 3.9, -3.1, PRICE.count2, 'counter', 'Ouvre le 2e comptoir', () => { buildCounter(1); f.c2d = 1; }); }
  if (f.c2d && !f.b2 && Z.left) { f.b2 = 1; addTile('belt2', 3.0, -0.6, PRICE.belt2, 'belt', 'Achète le 2e tapis', () => { buildBelt(1); f.b2d = 1; }); }
  if (f.m2d && !f.up && canUp) { f.up = 1; addTile('up', 3.4, 5.4, PRICE.up, upCap ? 'cap' : 'spd', upCap ? 'Porte plus de choses' : 'Cours plus vite', () => { S[upCap ? 'cap' : 'spd']++; flash(P.x, P.z, 1); toast(upCap ? `Tu portes ${capMax()} objets !` : 'Tu cours plus vite !'); }); }
  if (n && f.m2d && !f.dr && !S.drone && Z.left) { f.dr = 1; addTile('drone', 0.1, -1.6, PRICE.drone, 'drone', 'Achète le drone à billets', () => { S.drone = 1; toast('Le drone ramasse les billets partout !'); }); }
  if (n && f.b1d && !f.ln && S.links < n && Z.left) { f.ln = 1; addTile('link', -0.4, -4.4, PRICE.link, 'link', `Relie ${zone(n - 1).name} au tapis`, () => { S.links = n; buildExport(true); save(); toast(`${zone(n - 1).name} se vend tout seul !`); toastT = 3; }); }
  if (n > 1 && f.b2d && !f.m3 && Z.left && Z.produced < Z.total) { f.m3 = 1; addTile('mach', 0.6, 5.6, PRICE.mach3, 'up', 'Machine géante', () => { buildMachine(3); f.m3d = 1; }); }
  if (!Z.left && !Z.clear) {
    const st = 1 + (Z.safe || Z.sucked >= 120) + !!(f.b2d && f.m2d); S.stars += st; toast(`Zone vidée ! +${st} étoile${st > 1 ? 's' : ''}`); toastT = 3; labBtn();
    Z.clear = true; [...Z.tiles].filter(t => !['up', 'drone', 'link'].includes(t.id)).forEach(t => t.kill()); spark(0, 1, zz(n) - 6, 60, 8); A.play('build');
    addTile('open', 0.1, -3.6, (n ? 340 : PRICE.open) * Math.max(1, Z.d.crowd / 140), 'open', 'Ouvre la zone suivante', () => { S.k = n + 1; openZone(n + 1); });
  }
  if (Z.clear) {
    const o = Z.tiles.find(t => t.id === 'open'); // filet de sécurité : jamais bloqué par manque de billets
    if (o && !bills.length && !flying.length && S.money < o.left) { o.left = Math.max(0, S.money); o.draw(); }
  }
}
// ===== Anciennes matières : un tapis le long de la clôture continue de les vendre ==
const EX = { g: null, b: null, q: [], t: 0, income: 0, kinds: [] }, exB = [0, 1, 2].map(() => new M.Batch(scene, M.goodsGeo('can', zone(0).col), 40, { mat: M.mats.main }));
const income = () => { let v = 0; for (let j = 0; j < S.links; j++) v += value(j); return v * (1 + lab('exp') * 0.25) * (1 + lab('val') * 0.2); };
function buildExport(fx) {
  if (EX.g) { scene.remove(EX.g); EX.g.traverse(o => { o.geometry?.dispose(); if (o.material && !Object.values(M.mats).includes(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); EX.g = null; }
  EX.q = []; if (!S.links) return; const k = Z.k, z = zz(k), z0 = z + DEPTH + 3, g = EX.g = new T.Group(), b = EX.b = M.makeBelt([[6.7, z0], [8.6, z0], [8.6, z - 8.6]]), ki = M.makeKiosk(); g.add(b.g, ki); ki.position.set(8.6, 0, z - 9.6); scene.add(g);
  EX.kinds.forEach(x => x.dispose()); EX.kinds = []; for (let i = 0; i < Math.min(3, S.links); i++) { const d = zone(S.links - 1 - i), x = M.goodsGeo(d.kind, d.col); EX.kinds.push(x); exB[i].geo(x); basins[d.k] && (basins[d.k].tl = 0.45, basins[d.k].liq.visible = true); }
  if (fx) { tween(1.4, t => b.reveal(t)); flash(8.6, z - 9.6, 2); popIn(ki); EX.t = -1.2; } else for (let d = b.len - 1; d > 0; d -= 1.7) EX.q.push({ d, i: EX.q.length % EX.kinds.length, v: Math.max(1, Math.round(income() * 0.55)) });
}
function exportStep(dt) {
  if (!EX.g) return; const sp = 3.1 * dt; EX.t += dt; EX.b.tex.offset.y -= sp * 2.6 % 1; for (const q of EX.q) q.d += sp;
  if (EX.q.length && EX.q[0].d >= EX.b.len) { const q = EX.q.shift(), z = zz(Z.k) - 9; fly('bill', _t.set(8.6, 1.6, z), () => stackTop(P.billN, -1), 0.6, 2.5, () => { S.money += q.v; bump = 0.6; }); }
  if (EX.t > 0.55) { EX.t -= 0.55; EX.n = (EX.n || 0) + 1; EX.q.push({ d: 0, i: EX.n % EX.kinds.length, v: Math.max(1, Math.round(income() * 0.55)) }); }
}

// ===== Fuites, aspirateur et turbo ==========================================
function secure() { // réservoir renforcé : plus aucune fuite dans cette zone
  const b = basins[Z.k]; Z.safe = 1; if (Z.leak === 1) Z.leak = 0; if (Z.leak === 2) Z.pour = 0; b.tb = 0; b.tr = 0;
  const g = M.makeBraces(); g.position.set(-HALF + 0.2, 0, zz(Z.k)); root().add(g); tween(0.6, t => g.scale.set(1, Math.max(0.01, back(t)), 1)); for (let i = -2; i < 3; i++) spark(-6.7, 1, zz(Z.k) + i * 2.6, 8, 3);
  toast('Réservoir renforcé : plus de fuite !'); toastT = 2.8;
}
const charge = v => { if (S.turbo <= 0) S.gauge = Math.min(1, S.gauge + v); };
function fluids(dt) {
  const k = Z.k, z = zz(k), b = basins[k], live = Z.lvl && Z.produced < Z.total && !cine;
  // lac : tourbillon de pompage et bulles
  const u = b.liq.userData.u.uV.value; u.z += ((live ? tb(1.5) * (Z.lvl > 1 ? 1 : 0.6) : 0) - u.z) * Math.min(1, dt * 2);
  if (live) waves.hit(0.985, (MZ + HALF) / DEPTH, 4.5, -dt * (Z.lvl > 1 ? 30 : 16)); if (rnd() < dt * 1.6) waves.hit(rnd(), rnd(), rnd(2, 4), rnd(-2.6, 2.6)); waves.step(dt);
  // fuites
  if (live && !Z.safe && (Z.flags.b1d || k)) Z.leakT -= dt * (Z.d.trait?.leak ? 1.6 : 1);
  if (Z.leakT < 4 && !Z.leak && live && !Z.safe) { Z.leak = 1; Z.leakZ = rnd(-3.4, 0.4); b.tb = 1.3; b.tr = 1; A.play('crack'); toast('Renforce vite le réservoir !'); toastT = 2.5; }
  if (Z.leak && Z.leakT < 0) {
    if (Z.leak === 1) { Z.leak = 2; Z.pour = 150 >> lab('dam'); shake = 0.35; A.play('burst'); waves.hit(1, (Z.leakZ + HALF) / DEPTH, 7, -9); }
    if (Z.pour > 0) { Z.pf = (Z.pf || 0) + dt * 78; while (Z.pf > 1 && Z.pour > 0) { Z.pf--; Z.pour--; goo.add(-6.3, Z.leakZ + rnd(-0.5, 0.5), rnd(6, 13), rnd(-3.4, 3.4)); if (rnd() < 0.45) splash(-6.9, 0.9, z + Z.leakZ + rnd(-0.4, 0.4), 1, 2.4, rnd(3, 7)); } }
    else { Z.leak = 0; Z.leakT = rnd(60, 80); b.tb = Z.safe ? 0 : 0.12; b.tr = 0; }
  }
  // aspiration
  const bl = obstacles.filter(o => o.w && Math.abs(o.z - z) < HALF + 1).map(o => ({ ...o, lz: o.z - z }));
  goo.step(dt, P.x, P.z - z, 2.3 * (1 + lab('suck') * 0.15), bl, (x, gz) => {
    Z.sucked++; A.play('slurp', Z.sucked, 0.03); charge(1 / 130); if (rnd() < 0.3) splash(P.x, 0.5, P.z, 1, 2.5);
    if (Z.sucked % 5 === 0) fly('bill', _t.set(x, 0.2, gz + z), () => stackTop(P.billN, -1), 0.35, 1.5, () => { S.money += Math.max(1, Math.round(billV())); bump = 1; A.play('cash', Z.sucked); });
  });
  if (S.gauge >= 1 && S.turbo <= 0) { S.turbo = S.turboMax = 9 + lab('turbo') * 1.5; toast('TURBO !'); toastT = 2; A.play('open'); joyMark(); flash(P.x, P.z, 1.6); navigator.vibrate?.(60); }
  if (S.turbo > 0) { S.turbo -= dt; S.gauge = Math.max(0, S.turbo / S.turboMax); if (rnd() < 0.5) spark(P.x, 0.3, P.z, 1, 2); }
}

// ===== Objets volants, piles ===============================================
function fly(type, from, to, dur, arc, done) { flying.push({ type, from: from.clone(), to, dur, arc, done, t: 0, r: rnd(-4, 4) }); }
const IH = 0.32, BH = 0.135;
function stackTop(n, side, out = new T.Vector3()) { // side 1 : marchandise devant, -1 : billets derrière
  const h = n * (side > 0 ? IH : BH), l = Math.pow(h, 1.5) * 0.05, f = side > 0 ? 0.72 : -0.5;
  return out.set(P.x + Math.sin(P.a) * f + P.lx * l, 0.72 + h, P.z + Math.cos(P.a) * f + P.lz * l);
}
const _t = new T.Vector3();
function padPos(i, z, out) { const l = i >> 2, c = i & 3, h = l * 0.32, sw = Math.pow(Math.max(0, h - 3), 1.4) * 0.012; return out.set(PX + (c & 1 ? 0.55 : -0.55) + Math.sin(time * 1.7) * sw, 0.24 + h, PZ + z + (c & 2 ? 0.45 : -0.45) + Math.cos(time * 1.3) * sw); }

// ===== Boucle de jeu =======================================================
let time = 0, cine = null, shake = 0, slowT = 0, pickT = 0, dropT = 0, magT = 0, toastT = 0;
const camT = new T.Vector3(1, 0, 0);
const hud = { t: 0 };
function setGoal(s) { if (hud.g === s) return; hud.g = s; $('goal').textContent = s; $('goal').style.display = s ? '' : 'none'; }
function toast(s) { setGoal(s); toastT = 2.2; }

function move(dt) {
  let ix = input.x, iy = input.y; if (cine) ix = iy = 0;
  const l = Math.hypot(ix, iy), sp = SPEEDS[S.spd] * (1 + lab('spd') * 0.05) * tb(1.3) * Math.min(1, l); if (l > 0.01) { ix /= l; iy /= l; }
  const wx = ix * Math.cos(YAW) + iy * Math.sin(YAW), wz = -ix * Math.sin(YAW) + iy * Math.cos(YAW), e = 1 - Math.exp(-dt * 13);
  const ox = P.vx, oz = P.vz; P.vx += (wx * sp - P.vx) * e; P.vz += (wz * sp - P.vz) * e;
  P.x += P.vx * dt; P.z += P.vz * dt;
  for (const o of obstacles) if (o.w) { const dx = P.x - o.x, dz = P.z - o.z, px = o.w + 0.32 - Math.abs(dx), pz = o.d + 0.32 - Math.abs(dz); if (px > 0 && pz > 0) px < pz ? P.x += Math.sign(dx || 1) * px : P.z += Math.sign(dz || 1) * pz; }
  P.x = clamp(P.x, -HALF + 0.65, HALF - 0.6); let top = zz(Z.k) - HALF + 0.65; P.z = clamp(P.z, top, zz(Math.max(0, Z.k - 1)) + HALF - 0.65);
  const v = Math.hypot(P.vx, P.vz); if (v > 0.4) { let d = Math.atan2(P.vx, P.vz) - P.a; d = Math.atan2(Math.sin(d), Math.cos(d)); P.a += d * (1 - Math.exp(-dt * 14)); }
  const w0 = P.walk; P.walk += v * dt * 2.3; if ((w0 / Math.PI | 0) !== (P.walk / Math.PI | 0) && v > 1) A.play('step');
  // les piles penchent avec un peu de retard
  const ax = -(P.vx - ox) / dt * 0.05 - P.vx * 0.07, az = -(P.vz - oz) / dt * 0.05 - P.vz * 0.07;
  P.lvx += ((ax - P.lx) * 90 - P.lvx * 8) * dt; P.lvz += ((az - P.lz) * 90 - P.lvz * 8) * dt; P.lx = clamp(P.lx + P.lvx * dt, -1.6, 1.6); P.lz = clamp(P.lz + P.lvz * dt, -1.6, 1.6);
  const k = clamp(v / 5, 0, 1), sn = Math.sin(P.walk); P.g.position.set(P.x, Math.abs(sn) * 0.07 * k, P.z); P.g.rotation.y = P.a;
  P.legs[0].rotation.x = sn * 0.85 * k; P.legs[1].rotation.x = -sn * 0.85 * k; const hold = S.carry > 0 ? -1.25 : 0;
  P.arms[0].rotation.x = lerp(P.arms[0].rotation.x, hold || -sn * 0.8 * k, 0.3); P.arms[1].rotation.x = lerp(P.arms[1].rotation.x, hold || sn * 0.8 * k, 0.3);
  P.body.rotation.x = k * 0.12; P.body.scale.y = 1 + Math.sin(time * 3) * 0.012 * (1 - k); P.arms[0].rotation.z = -0.18; P.arms[1].rotation.z = 0.18;
}

function economy(dt) {
  const z = zz(Z.k), k = Z.k, bv = 3.1 * (1 + lab('belt') * 0.12) * tb(1.6);
  // machine
  if (Z.lvl && Z.produced < Z.total && Z.pad + (Z.coming || 0) < PAD_MAX && !(cine && cine.t < 2.8)) {
    Z.acc += rate() * dt;
    while (Z.acc >= 1 && Z.produced < Z.total) { Z.acc--; Z.produced++; Z.coming = (Z.coming || 0) + 1; const i = Z.pad + Z.coming - 1; fly(k, _t.set(MX + 1, 1.2, MZ + z - 0.3), padPos(i, z, new T.Vector3()), 0.32, 1.1, () => { Z.pad++; Z.coming--; A.play('drop', 0, 0.09); }); }
  }
  const b = basins[k]; b.level += ((1 - Z.produced / Z.total) - b.level) * Math.min(1, dt * 3);
  // ramasser
  pickT -= dt; dropT -= dt;
  const dp = Math.max(Math.abs(P.x - PX) - 1.35, Math.abs(P.z - PZ - z) - 1.15), auto = Z.counters.some(c => c.belt?.on);
  if (dp < 0.85 && Z.pad > 0 && S.carry + (S.inc || 0) < capMax() && pickT <= 0) { pickT = 0.042; Z.pad--; S.inc = (S.inc || 0) + 1; const n = S.carry + S.inc; const g = Z; fly(k, padPos(Z.pad, z, _t), () => stackTop(n - 1, 1), 0.24, 0.9, () => { S.inc--; S.carry++; A.play('pick', S.carry); }); }
  // comptoirs
  for (const c of Z.counters) {
    if (!c.built) continue;
    const near = Math.abs(P.x - c.x) < 2.1 && P.z - (z + CZ) < 2.4 && P.z - (z + CZ) > 0;
    if (near && S.carry > 0 && dropT <= 0) { dropT = 0.036; S.carry--; const n = c.stock + (c.inc = (c.inc || 0) + 1); fly(k, stackTop(S.carry, 1, _t), new T.Vector3(c.x + 0.55, 1.15 + n * 0.12, z + CZ), 0.24, 0.8, () => { c.inc--; c.stock++; A.play('drop'); }); }
    const B = c.belt;
    if (B) {
      B.q.sort((a, b) => b.d - a.d); let lim = B.len + 0.01; const last = B.q[B.q.length - 1];
      for (const q of B.q) { q.d = Math.min(q.d + bv * dt, lim); lim = q.d - 1.15; }
      if (B.q.length && B.q[0].d >= B.len - 0.05 && c.stock < 40) { c.stock += B.q.shift().n; A.play('drop'); }
      if (B.on && Z.pad > 0 && (!last || last.d > 1.15)) { const n = Math.min(4, Z.pad); Z.pad -= n; B.q.push({ d: 0, n }); }
      if (B.q.length ? B.q[0].d < B.len - 0.05 || c.stock < 40 : 0) B.tex.offset.y -= bv * dt * 2.6 % 1;
    }
    c.t -= dt;
    if (c.stock >= PER && c.t <= 0) {
      let best = null, bd = 1e9; for (const p of Z.crowd) if (!p.st && p.born > 0.4) { const d = (p.x - c.x) ** 2 + (p.z - z - CZ) ** 2; if (d < bd) { bd = d; best = p; } }
      if (best) {
        c.t = 0.17 / tb(1.6) / (Z.d.trait?.serve || 1); c.stock -= PER; best.st = 1;
        for (let i = 0; i < PER; i++) fly(k, _t.set(c.x + 0.55, 1.3 + i * 0.3, z + CZ), new T.Vector3(best.x, 1.5 + i * 0.3, best.z), 0.38 + i * 0.05, 2.2, i < PER - 1 ? null : () => { best.st = 2; Z.left--; charge(Z.safe ? 1 / 70 : 1 / 160); pay(best, c); if (Z.wait > 0) { Z.wait--; best.st = 0; best.born = -rnd(0.8, 1.8); best.g = skin(Z.d); } });
      }
    }
  }
  // fin de zone : regroupe les derniers articles s'ils sont partagés entre deux comptoirs
  const [ca, cb] = Z.counters; if (Z.produced >= Z.total && !Z.pad && !S.carry && !flying.some(f => f.type !== 'bill') && ca.stock < PER && cb.stock && cb.stock < PER && !Z.counters.some(c => c.belt?.q.length)) { ca.stock += cb.stock; cb.stock = 0; }
  // billets au sol
  const mag = P.z < z - HALF + 4 || Z.clear || S.drone; magT += dt * (Z.clear ? 90 : P.z < z - HALF + 4 ? 48 : 22);
  while (magT > 1) {
    magT--; if (!mag || !bills.length) { magT = 0; break; }
    let bi = -1, bd = 1e9; for (let i = 0; i < bills.length; i++) { const q = bills[i]; if (q.t < 0.55) continue; const d = (q.x - P.x) ** 2 + (q.z - P.z) ** 2; if (d < bd) { bd = d; bi = i; } }
    if (bi < 0) break; const q = bills[bi]; bills[bi] = bills[bills.length - 1]; bills.pop(); if (q.cell !== undefined) heap[q.cell]--;
    fly('bill', _t.set(q.x, q.y, q.z), () => stackTop(P.billN, -1), 0.34 + Math.min(0.25, bd * 0.002), 1.8, () => { S.money += q.v; bump = 1; A.play('cash', S.money / q.v | 0); });
  }
}
let bump = 0; const heap = {};
function pay(p, c) {
  puff(p.x, 0.6, p.z, 4); A.play('poof', 0, 0.05);
  const nb = bills.length < BILL_MAX ? BILLS : 1; // trop de billets au sol : un seul, qui vaut les cinq
  for (let i = 0; i < nb; i++) bills.push({ x: p.x, y: 1.1, z: p.z, vx: rnd(-2, 2) + (c.x - p.x) * 0.25, vz: rnd(-1, 1.6), vy: rnd(3.5, 7), a: rnd(6), rx: rnd(6), rv: rnd(-9, 9), t: 0, v: Math.max(1, Math.round(billV() * (p.g === 3 ? 5 : 1))) * BILLS / nb }); if (p.g === 3) { spark(p.x, 1, p.z, 14, 4); A.play('cash', 9); }
}
function physics(dt) {
  for (const q of bills) {
    q.t += dt; if (q.cell !== undefined) continue;
    q.vy -= 19 * dt; q.x = clamp(q.x + q.vx * dt, -6.4, 6.4); q.z = Math.min(q.z + q.vz * dt, zz(Z.k) - HALF - 0.6); q.y += q.vy * dt; q.rx += q.rv * dt; q.a += q.rv * 0.4 * dt;
    if (q.vy < 0 && q.y < 1) { const cell = (q.x * 1.7 | 0) + ':' + (q.z * 2.2 | 0), h = 0.08 + Math.min(heap[cell] || 0, 7) * 0.11; if (q.y <= h) { q.y = h; q.cell = cell; heap[cell] = (heap[cell] || 0) + 1; q.rx = rnd(-0.2, 0.2); } }
  }
  for (let i = flying.length; i--;) { const f = flying[i]; f.t += dt / f.dur; if (f.t >= 1) { flying.splice(i, 1); f.done?.(); } }
  for (let i = tweens.length; i--;) { const w = tweens[i]; w.t += dt; if (w.t < 0) continue; const t = Math.min(1, w.t / w.dur); w.fn(t); if (t >= 1) { tweens.splice(tweens.indexOf(w), 1); w.done?.(); } }
  for (const L of [puffs, sparks, drops]) for (let i = L.length; i--;) { const p = L[i]; p.t += dt; if (p.t > p.d) { L.splice(i, 1); continue; } if (p.vx !== undefined) { p.vy -= 14 * dt; p.x += p.vx * dt; p.z += p.vz * dt; } p.y += p.vy * dt; }
}

function objective() { // où aller maintenant : sert à la flèche et au texte
  const z = zz(Z.k), c0 = Z.counters.find(c => c.built && !c.belt) || Z.counters[0], shop = [c0.x + 0.2, z + CZ + 1.5];
  const m1 = Z.tiles.find(t => t.id === 'm1'); if (m1) return [m1.x, m1.z, m1.label];
  const open = Z.tiles.find(t => t.id === 'open'); if (Z.clear) return open ? [open.x, open.z, bills.length > 40 ? 'Ramasse tous les billets' : open.label] : null;
  const buy = Z.tiles.filter(t => S.money >= t.left).sort((a, b) => a.left - b.left)[0]; if (buy && !(S.carry && !Z.flags.b1d)) return [buy.x, buy.z, buy.label];
  if (goo.n > 14 && S.turbo <= 0) { let b = 0, bd = 1e9; for (let i = 0; i < goo.n; i++) { const d = (goo.p[i * 5] - P.x) ** 2 + (goo.p[i * 5 + 1] + z - P.z) ** 2; if (d < bd) { bd = d; b = i; } } return [goo.p[b * 5], goo.p[b * 5 + 1] + z, 'Aspire la fuite !']; }
  if (S.carry > 0 && (S.carry >= capMax() || Z.pad === 0 || Math.hypot(P.x - PX, P.z - PZ - z) > 3.2)) return [...shop, 'Vends au comptoir'];
  if (bills.length >= 5 && !S.drone) return [c0.x + 0.2, z - 4, 'Ramasse les billets'];
  if (Z.counters.every(c => c.belt)) return [0, z - 4.2, S.drone ? 'Tout tourne tout seul !' : 'Les billets viennent à toi ici'];
  return [PX - 0.2, PZ + z - 1.75, Z.pad ? `Ramasse les ${Z.d.item}` : 'La machine travaille…'];
}

const arrow = M.solid([M.part(new T.ConeGeometry(0.42, 0.62, 4), '#ffd23c', [0, 0.31, 0], [Math.PI, 0.78, 0]), M.part(M.rbox(0.3, 0.5, 0.3, 0.04, 1), '#ffd23c', [0, 0.85, 0])], { shadow: false }); scene.add(arrow);
const look = new T.Vector3(), drone = M.makeDrone(); scene.add(drone);
function draw(dt) {
  // marchandises
  goods.begin(); billB.begin(); const G = goods, z = zz(Z.k);
  for (let i = 0; i < Z.pad; i++) { padPos(i, z, _t); G.add(mat(_t.x, _t.y, _t.z, (i * 7 % 5 - 2) * 0.02)); }
  for (let i = 0; i < S.carry; i++) { stackTop(i, 1, _t); G.add(mat(_t.x, _t.y + 0.1, _t.z, P.a, 0.92)); }
  P.billN = Math.min(75, Math.ceil(S.money / Math.max(1, billV()))); for (let i = 0; i < P.billN; i++) { stackTop(i, -1, _t); billB.add(mat(_t.x, _t.y, _t.z, P.a + (i * 13 % 7 - 3) * 0.02, 1.15)); }
  for (const c of Z.counters) {
    for (let i = 0; i < Math.min(c.stock, 40); i++) G.add(mat(c.x + 0.3 + (i & 1) * 0.68, 1.13 + (i >> 1) * 0.21, z + CZ, Math.PI / 2, 0.66));
    if (c.belt) for (const q of c.belt.q) { const a = c.belt.at(q.d, look); for (let i = 0; i < q.n; i++) G.add(mat(look.x, 0.34 + i * 0.23, look.z + z, a, 0.74)); }
  }
  for (const f of flying) { const to = typeof f.to === 'function' ? f.to() : f.to, t = f.t, y = lerp(f.from.y, to.y, t) + Math.sin(t * Math.PI) * f.arc; (f.type === 'bill' ? billB : goods).add(mat(lerp(f.from.x, to.x, t), y, lerp(f.from.z, to.z, t), f.r * (1 - t) + P.a * t, f.type === 'bill' ? 1.15 : 0.9, f.r * (1 - t) * 0.6)); }
  for (const q of bills) billB.add(mat(q.x, q.y, q.z, q.a, 1.15, q.rx));
  goods.end(); billB.end();
  exB.forEach(b => b.begin()); if (EX.g) for (const q of EX.q) { const a = EX.b.at(q.d, look); for (let i = 0; i < 2; i++) exB[q.i].add(mat(look.x, 0.36 + i * 0.25, look.z, a, 0.8)); } exB.forEach(b => b.end());
  // foule
  people.forEach(b => b.begin()); blobB.begin(); if (Q.blob) blobB.add(mat(P.x, 0.03, P.z)); for (const p of Z.crowd) { p.born += dt; if (p.st === 2 || p.born < 0) continue; const b = Math.min(1, p.born * 2.5), h = p.st ? 0.3 + Math.sin(time * 18) * 0.12 : Math.max(0, Math.sin(time * 4.5 + p.p)) * 0.13; if (Q.blob) blobB.add(mat(p.x, 0.03, p.z, 0, b)); people[p.g].add(mat(p.x, h + (1 - b) * 3, p.z, p.a + Math.sin(time * 1.3 + p.p) * 0.12, p.s * 1.08 * b, 0, Math.sin(time * 4.5 + p.p) * 0.04)); } people.forEach(b => b.end()); blobB.end();
  puffB.begin(); for (const p of puffs) { const t = p.t / p.d; puffB.add(mat(p.x, p.y, p.z, p.s * 9, p.s * Math.sin(Math.min(1, t + 0.25) * Math.PI) * 1.2 + 0.01)); } puffB.end();
  sparkB.begin(); for (const p of sparks) sparkB.add(mat(p.x, p.y, p.z, p.t * 9, p.s * (1 - p.t / p.d) + 0.01, p.t * 7)); sparkB.end();
  dropB.begin(); for (const p of drops) dropB.add(mat(p.x, p.y, p.z, 0, p.s * (1 - (p.t / p.d) ** 3) + 0.01)); dropB.end();
  goo.draw(time); waves.write(basins[Z.k].liq.userData.wv); scene.fog.color.lerp(fogTo, 1 - Math.exp(-dt * 1.5)); R.setClearColor(scene.fog.color);
  if (drone.visible = !!S.drone) { const a = P.a + 2.4; drone.position.lerp(_t.set(P.x + Math.sin(a) * 1.3, 2.5 + Math.sin(time * 3) * 0.15, P.z + Math.cos(a) * 1.3), 1 - Math.exp(-dt * 5)); drone.rotation.y = P.a; drone.userData.rot.forEach((r, i) => { r.rotation.y = time * (i % 2 ? 40 : -40); }); }
  $('gz').style.transform = `scaleX(${S.gauge.toFixed(3)})`; if (hud.tb !== S.turbo > 0) { hud.tb = S.turbo > 0; $('gauge').classList.toggle('on', hud.tb); }
  // bassins
  Object.entries(basins).forEach(([k, b]) => {
    if (b.tl !== undefined) b.level += (b.tl - b.level) * Math.min(1, dt * 0.6);
    const e = 1 - Math.exp(-dt * 3); b.bulge += (b.tb - b.bulge) * e; b.red += (b.tr - b.red) * e; const u = b.liq.userData.u, wob = b.bulge * (1 + Math.sin(time * 5) * 0.05 * b.red);
    u.uT.value = time; b.dam.userData.u.uB.value = wob; b.dam.userData.u.uR.value = b.red * (0.75 + 0.25 * Math.sin(time * 7)); const y = lerp(-1.65, 1.35, b.level * (b.melt ?? 1)); b.liq.position.y = y; if (b.melt === undefined && b.level < 0.03) b.liq.visible = false; u.uB.value = y > 0 ? wob : 0;
  });
  if (Z.mach) { const l = Z.mach.userData.liq, on = Z.produced < Z.total; if (!Z.mach.userData.fixed) l.scale.setScalar(1), l.scale.y = on ? 0.86 + Math.sin(time * 6) * 0.1 : Math.max(0.03, l.scale.y - dt * 0.5) ; else l.rotation.y = time; if (on && Z.mach.scale.x > 0.98 && !tweens.length) { const s = 1 + Math.sin(time * (Z.lvl === 2 ? 16 : 9)) * 0.013; Z.mach.scale.set(s, 2 - s, s); } }
  // repères
  const big = Z.pad > 90; warn.visible = big; if (big) { const h = Math.min(4.5, Z.pad / 4 * 0.32 * 0.5); warn.position.set(PX + Math.sin(YAW) * 1.6, h + 0.6, PZ + z + 1.6); warn.scale.setScalar(2.1 + Math.sin(time * 8) * 0.18); }
  if (happy.userData.t > 0) { happy.userData.t -= dt; happy.visible = true; happy.position.set(P.x, 2.55 + Math.sin(time * 6) * 0.08, P.z); } else happy.visible = false;
  const o = cine ? null : objective(); arrow.visible = !!o && Math.hypot(P.x - o[0], P.z - o[1]) > 1.5; if (o) { arrow.position.set(o[0], 1.5 + Math.sin(time * 5) * 0.22, o[1]); arrow.rotation.y = time * 2; }
  if (toastT > 0) toastT -= dt; else { const s = o ? o[2] : ''; setGoal(s); }
  // caméra
  let tx = P.x, tz = P.z - 1.2; if (cine) { cine.t += dt; const a = Math.sin(clamp(cine.t / cine.d, 0, 1) * Math.PI), w = clamp(a * 2.2, 0, 1); tx = lerp(tx, cine.x, w); tz = lerp(tz, cine.z, w); if (cine.t > cine.d) cine = null; }
  camT.x += (tx - camT.x) * (1 - Math.exp(-dt * 6)); camT.z += (tz - camT.z) * (1 - Math.exp(-dt * 6)); shake = Math.max(0, shake - dt);
  const H = cam.aspect < 1 ? 20.5 : 15.5, D = H / 2 / Math.tan(cam.fov * Math.PI / 360), cx = clamp(camT.x, -4.2, 4.2), sx = Math.sin(time * 71) * shake * 0.4;
  cam.position.set(cx + Math.sin(YAW) * Math.cos(PITCH) * D + sx, Math.sin(PITCH) * D + 0.8, camT.z + Math.cos(YAW) * Math.cos(PITCH) * D + sx); cam.lookAt(cx + sx, 0.8, camT.z);
  const gx = Math.round(cx * 2) / 2 - 1, gz = Math.round(camT.z * 2) / 2 - 2; sun.position.set(gx - 11, 24, gz + 9); sun.target.position.set(gx, 0, gz);
  // interface
  const mo = fmt(S.money); if (mo !== hud.mo && time - hud.t > 0.08) { hud.t = time; hud.mo = mo; $('money').textContent = mo; } if (bump > 0) { bump = Math.max(0, bump - dt * 6); $('cash').style.transform = `scale(${1 + bump * 0.09})`; }
  const pt = Z.left ? `${Z.left} client${Z.left > 1 ? 's' : ''}` : 'Zone vidée !'; if (hud.pt !== pt) { hud.pt = pt; $('ptxt').textContent = pt; $('pz').textContent = `Zone ${Z.k + 1} · ${Z.d.name}`; $('bar').style.width = (1 - Z.left / Z.d.crowd) * 100 + '%'; }
}
function step(dt) { time += dt; if (S.started) S.time += dt; move(dt); economy(dt); fluids(dt); exportStep(dt); physics(dt); for (const t of [...Z.tiles]) t.update(dt); progress(); }

// ===== Commandes ===========================================================
let ptr = null; const joy = $('joy'), keys = {};
const start = () => { if (!S.started) { S.started = true; $('title').classList.add('hide'); setTimeout(() => { $('title').style.display = 'none'; }, 400); } };
canvas.addEventListener('pointerdown', e => { e.preventDefault(); A.unlock(); if (ptr) return; start(); ptr = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch {} joy.style.display = 'block'; joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; joy.firstElementChild.style.transform = ''; });
canvas.addEventListener('pointermove', e => {
  if (!ptr || e.pointerId !== ptr.id) return; let dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; const l = Math.hypot(dx, dy), m = 52;
  if (l > m) { ptr.x += dx * (1 - m / l); ptr.y += dy * (1 - m / l); dx *= m / l; dy *= m / l; joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; }
  joy.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; const f = l < 6 ? 0 : 1 / 38; input.x = clamp(dx * f, -1.4, 1.4); input.y = clamp(dy * f, -1.4, 1.4);
});
const release = e => { if (ptr && (!e || e.pointerId === ptr.id)) { ptr = null; input.x = input.y = 0; joy.style.display = 'none'; } };
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, release);
for (const t of ['pointerup', 'touchend']) addEventListener(t, A.unlock, { passive: true });
for (const t of ['touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, e => { if (t !== 'touchmove' || !e.target.closest?.('.card')) e.preventDefault(); }, { passive: false });
const DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const kb = () => { let x = 0, y = 0; for (const k in keys) if (keys[k]) { x += DIR[k][0]; y += DIR[k][1]; } input.x = x; input.y = y; };
addEventListener('keydown', e => { if (DIR[e.code]) { e.preventDefault(); A.unlock(); start(); keys[e.code] = 1; kb(); } });
addEventListener('keyup', e => { if (DIR[e.code]) { keys[e.code] = 0; kb(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; release(); input.x = input.y = 0; });
let muted = false; try { muted = localStorage.getItem('petrole-rush-mute') === '1'; } catch {}
const setMute = () => { A.setMuted(muted); $('mute').textContent = muted ? 'Son coupé' : 'Son activé'; $('mute').setAttribute('aria-pressed', !muted); }; setMute();
$('mute').onclick = () => { muted = !muted; A.unlock(); setMute(); try { localStorage.setItem('petrole-rush-mute', muted ? '1' : '0'); } catch {} };
let sure = 0; $('reset').onclick = () => { if (!sure) { sure = 1; $('reset').textContent = 'Appuie encore pour tout effacer'; return; } try { localStorage.removeItem(SAVE); } catch {} location.reload(); };
document.addEventListener('visibilitychange', () => { A.suspend(document.hidden); lastT = 0; });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); setTimeout(() => location.reload(), 300); });

// ===== Démarrage ===========================================================
let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch {}
if (sv) { S.stars = Math.max(0, sv.stars | 0); S.drone = sv.drone ? 1 : 0; S.links = clamp(sv.links | 0, 0, sv.k | 0); if (sv.lab && typeof sv.lab === 'object') for (const u of LAB) S.lab[u.id] = clamp(sv.lab[u.id] | 0, 0, u.max || 999); }
if (sv && Number.isInteger(sv.k) && sv.k > 0 && sv.k < 1500) {
  syncChunks(sv.k); for (let k = Math.max(0, sv.k - 2); k < sv.k; k++) stageStatic(k);
  Object.assign(S, { k: sv.k, money: +sv.money || 0, cap: clamp(sv.cap | 0, 0, 2), spd: clamp(sv.spd | 0, 0, 2), time: +sv.time || 0 }); openZone(sv.k, true); P.x = 1.5; P.z = zz(sv.k) - 1;
} else openFirst();
camT.set(P.x, 0, P.z);
document.fonts?.load('62px "Lilita One"').then(() => Z.tiles.forEach(t => t.draw())).catch(() => {});

// Qualité automatique : on part d'un bon niveau et on descend si l'appareil ne tient pas la cadence.
const old = /iPhone OS 1[0-6]_/.test(navigator.userAgent); // iPhone X et modèles du même âge
applyTier(G.q >= 0 ? G.q : old ? 1 : 3);
let best = 60, good = 0, lastT = 0, next = 0, frames = 0, winT = 0, warned = 0, nT = 0;
function adapt(ms) {
  if (ms > 250) { frames = winT = 0; return; } frames++; winT += ms; if (winT < 1500) return;
  const fps = frames * 1000 / winT; best = Math.max(best, Math.min(fps, 120)); const goal = Math.min(best > 75 ? 120 : 60, G.fps || 120); frames = winT = 0; $('fps').textContent = `${Math.round(fps)} i/s`;
  if (document.hidden) return;
  if (G.dyn) { // d'abord la netteté, invisible en mouvement, avant de toucher au reste
    if (fps < goal * 0.93 && dyn > 0.6) { good = 0; dyn = Math.max(0.6, dyn * clamp(Math.sqrt(fps / goal), 0.8, 0.94)); resize(); return; }
    if (fps > goal * 0.975 && dyn < 1) { if (++good >= 8) { good = 0; dyn = Math.min(1, dyn * 1.06); resize(); } return; }
  }
  if (G.q >= 0) return;
  if (fps < goal * 0.88) { if (tier > 0) applyTier(tier - 1); else if (!warned && Math.abs(fps - 30) < 1.5) { warned = 1; applyTier(old ? 1 : 3); G.lock = 1; toast('30 i/s : mode économie d’énergie ?'); } }
}
let paused = false;
function frame(t) {
  requestAnimationFrame(frame);
  if (G.fps) { const gap = 1000 / G.fps; if (t < next - 1.5) return; next = Math.max(next + gap, t - gap); } // limite d'images par seconde
  const ms = lastT ? t - lastT : 16; lastT = t; if (paused) return; if (!G.lock) adapt(ms); else if ((winT += ms, ++frames, winT > 1500)) { $('fps').textContent = `${Math.round(frames * 1000 / winT)} i/s`; frames = winT = 0; }
  const all = Math.min(0.1, ms / 1000), n = Math.ceil(all / 0.021); for (let i = 0; i < n; i++) step(all / n);
  draw(all); R.shadowMap.autoUpdate = ++nT % Q.every === 0; R.render(scene, cam);
}
// ===== Fenêtre de réglages =================================================
const saveG = () => { try { localStorage.setItem('petrole-rush-gfx', JSON.stringify({ q: G.q, fps: G.fps, show: G.show, dyn: G.dyn })); } catch {} };
function drawSet() {
  const row = (id, L, cur) => { $(id).replaceChildren(...L.map(([v, t]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', v === cur); b.dataset.v = v; return b; })); };
  row('gq', [[-1, 'Auto'], ...TIERS.map((t, i) => [i, t.n])], G.q); row('gf', FPS.map(f => [f, f || 'Illimité']), G.fps);
  $('gdyn').setAttribute('aria-pressed', !!G.dyn); $('gdyn').textContent = G.dyn ? 'Résolution dynamique activée' : 'Résolution dynamique coupée';
  $('gshow').setAttribute('aria-pressed', !!G.show); $('gshow').textContent = G.show ? 'Compteur affiché' : 'Compteur masqué'; $('fps').style.display = G.show ? 'block' : 'none';
}
$('gq').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; G.q = +v; G.lock = 0; frames = winT = 0; applyTier(G.q < 0 ? (old ? 1 : 3) : G.q); saveG(); drawSet(); draw(0); R.shadowMap.autoUpdate = true; R.render(scene, cam); };
$('gf').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; G.fps = +v; G.lock = 0; next = 0; frames = winT = 0; saveG(); drawSet(); };
$('gdyn').onclick = () => { G.dyn = !G.dyn; dyn = 1; resize(); saveG(); drawSet(); if (paused) { draw(0); R.render(scene, cam); } };
$('gshow').onclick = () => { G.show = !G.show; saveG(); drawSet(); };
const openSet = o => { paused = o; release(); $('set').classList.toggle('show', o); }; $('gear').onclick = () => { A.unlock(); openSet(true); }; $('setx').onclick = () => openSet(false); $('set').onclick = e => { if (e.target === $('set')) openSet(false); };
document.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => document.querySelectorAll('[data-tab]').forEach(o => { o.setAttribute('aria-selected', o === b); $(o.dataset.tab).hidden = o !== b; }); });
drawSet();
// ===== Labo ================================================================
function labBtn() { $('stars').textContent = S.stars; $('labo').classList.toggle('hot', LAB.some(u => S.stars >= labCost(lab(u.id)) && !(lab(u.id) >= u.max))); }
function drawLab() {
  $('labn').textContent = `Tu as ${S.stars} étoile${S.stars > 1 ? 's' : ''}`;
  $('labl').replaceChildren(...LAB.map(u => {
    const l = lab(u.id), c = labCost(l), full = l >= u.max, li = document.createElement('li'), d = document.createElement('div'), b = document.createElement('button'), sm = document.createElement('small');
    d.textContent = u.n; sm.textContent = full ? `Niveau maximum : ${u.t(l)}` : `Niveau ${l + 1} : ${u.t(l + 1)}`; d.append(sm); b.textContent = full ? 'Max' : `${c} ★`; b.disabled = full || S.stars < c;
    b.onclick = () => { S.stars -= c; S.lab[u.id] = l + 1; A.play('build'); save(); drawLab(); labBtn(); }; li.append(d, b); return li;
  }));
}
const openLab = o => { paused = o; release(); $('lab').classList.toggle('show', o); if (o) drawLab(); };
$('labo').onclick = () => { A.unlock(); openLab(true); }; $('labx').onclick = () => openLab(false); $('lab').onclick = e => { if (e.target === $('lab')) openLab(false); }; labBtn();
if (location.hash === '#test') window.game = { S, P, input, step, draw, objective, get Z() { return Z; }, bills, start, YAW, render() { R.render(scene, cam); }, info: R.info, scene, goo, waves, zone, openZone, chunks, applyTier, Q, get cine() { return cine; } };
else requestAnimationFrame(frame);
