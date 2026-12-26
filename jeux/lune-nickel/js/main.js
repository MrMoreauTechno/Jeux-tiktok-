import * as T from '../lib/three.module.min.js';
import * as M from './models.js';
import * as A from './audio.js';
import * as E from './eco.js';
import { Ground, sky, PAD, sectorOf, curve, bend } from './world.js';
import { lootGeo, light, makeStation, puck, drone } from './choses.js';
import { makeFleet } from './flotte.js';
import { makeAutos } from './autos.js';
import { makeGiant, harvester, turbine, satellite } from './geants.js';
import { Post } from './rendu.js';

// ===== Moteur ===============================================================
const $ = id => document.getElementById(id), canvas = $('c');
const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.setClearColor(0x05060d);
const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.25, 1200), stars = sky(scene), ground = new Ground(R, scene);
scene.add(new T.HemisphereLight(0xc3caff, 0x77778c, 1.2));
const sun = new T.DirectionalLight(0xfff6e8, 3.9), sunDir = new T.Vector3(); sun.castShadow = true; sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.035; scene.add(sun, sun.target);

const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + clamp(d, -m, m); };
const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _a = new T.Vector3(), _b = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
const mat = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(s, s, s));

// ===== Sauvegarde ===========================================================
const KEY = 'lune-nickel-1', SOL = 'lune-nickel-sol-1', GFX = 'lune-nickel-gfx';
let S = E.newGame(), wiped = false, moved = 0;
try { const o = JSON.parse(localStorage.getItem(KEY)), d = JSON.parse(localStorage.getItem(SOL));
  if (o?.v === 3) S = { ...S, ...o }; else if (o) { S = E.upgradeSave(o); moved = 1; }
  if (o?.v > 1 && d?.v >= 2) ground.unpack(d);
  if (o?.v === 1) { // très ancienne partie en zones séparées : la même surface devient des secteurs déjà propres autour de la base
    let m2 = 0; for (let k = 0; k < o.k; k++) m2 += Math.PI * Math.min(56, 20 + 6 * k) ** 2; let n = Math.round(m2 / E.SEC ** 2);
    for (let d2 = 0; n > 0; d2++) for (const [x, z] of E.ringOf(d2)) if (n-- > 0) ground.finish(x, z);
  }
} catch (e) { console.warn('sauvegarde illisible', e); }
S.best = clamp(S.best | 0, 0, E.OBJ.length - 1); S.tool = clamp(S.tool | 0, 0, S.best); if (!E.OBJ[S.tool].w) S.tool = 0; ground.best = S.best; S.done = ground.done.size; S.crowns = 0; while (ground.ringDone(S.crowns + 1)) S.crowns++;
function save(soil = true) {
  if (wiped) return; try {
    S.seen = Date.now(); if (state === 'play') { S.px = P.x; S.pz = P.z; } localStorage.setItem(KEY, JSON.stringify({ ...S, docks: fleet.save(), belt: S.belt + items.reduce((a, i) => a + i.v, 0), money: S.money + ships.reduce((a, s) => a + s.n * E.value(S), 0) }));
    if (soil) localStorage.setItem(SOL, JSON.stringify(ground.pack()));
  } catch (e) { console.warn('sauvegarde impossible', e); }
}

// ===== Décor fixe ===========================================================
const beltTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#2b2f47'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#4a5072'; x.lineWidth = 9; x.beginPath(); x.moveTo(14, -6); x.lineTo(44, 32); x.lineTo(14, 70); x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.x = 22; return t; })();
const base = new T.Group(), collector = M.makeCollector(), wall = M.makeWall(), belt = M.makeBelt(beltTex); scene.add(base); base.add(M.makePad(), collector.g, wall, belt); const station = makeStation(M.solid); station.g.position.set(-4.6, 0.1, 2.3); station.g.rotation.y = 0.75; base.add(station.g);
wall.position.set(3.7, 0, -2.7); wall.rotation.y = -0.75;
if ([11, 0].includes(new Date().getMonth())) { const t = M.makeTree(); t.position.set(-3.9, 0.1, -2.6); base.add(t); }
const machines = E.MACHINES.map((_, i) => null);
function placeMachines(pop) { E.MACHINES.forEach((m, i) => { if (S.mach[m.id] && !machines[i]) { machines[i] = M.makeMachine(i); base.add(machines[i].g); machines[i].pop = pop ? 0.01 : 1; } }); belt.visible = E.MACHINES.some(m => S.mach[m.id]); }
const rockMat = new T.MeshLambertMaterial(), rocks = new M.Batch(scene, M.rockGeo(3, 1), 130, true, rockMat), clodMat = new T.MeshLambertMaterial(), clodB = new M.Batch(scene, M.rockGeo(1), 600, true, clodMat);
const relayB = new M.Batch(scene, M.relayGeo(), 90), relayG = new M.Batch(scene, M.relayGlow(), 90, false, M.mats.glow), wreckB = M.wreckGeos().map(g => new M.Batch(scene, g, 24)), bodyB = new M.Batch(scene, M.spiderBody(), 12), eyeB = new M.Batch(scene, M.spiderEyes(), 12, false, M.mats.glow), segB = new M.Batch(scene, M.spiderSeg(), 420), footB = new M.Batch(scene, M.spiderFoot(), 60), shipB = new M.Batch(scene, M.capsuleGeo(), 40), goodsB = M.goods().map(g => new M.Batch(scene, g, 14));

// ===== Joueur ===============================================================
const astro = M.makeAstro(), P = { x: 0, z: 4.2, y: 0, vy: 0, a: 0, v: 0, air: false, ph: 0, lean: 0 }, view = { yaw: 0, pitch: innerWidth > innerHeight ? 0.25 : 0.36, dist: 7, near: 0, zoom: 1 }, input = { x: 0, y: 0, touch: false };
const rig = new T.Group(); rig.rotation.order = 'YXZ'; scene.add(rig); rig.add(astro.g); let tool = null, toolW = 0, fp = false, gz = 0; // gz : largeur du véhicule géant en secteurs, 0 sinon
const makeAny = (m, w, pal) => (m > 12 ? makeGiant : M.makeTool)(m, w, pal), rad = () => (E.OBJ[S.tool].r || 0.45) * (gz ? toolW : 1);
function equip() {
  const o = E.OBJ[S.tool], w = (o.size || o.pal ? o.w / M.NATIVE[o.m] : 1) * E.wide(S, o); if (tool && tool.i === S.tool && toolW === w) return; if (tool) { rig.remove(tool.g); tool.g.traverse(o => o.geometry?.dispose()); }
  const was = gz; tool = makeAny(o.m, w, o.pal); tool.i = S.tool; toolW = w; gz = o.size ? w : 0; tip.set = 0; if (was !== gz && cur) { opened.clear(); look(true); } rig.add(tool.g); S.bag = Math.min(S.bag, E.bagCap(S)); setView();
}
const big = () => (toolIs(7) || toolIs(8) || gz ? toolW : 1), toolIs = m => E.OBJ[S.tool].m === m; // un camion ou un Titan agrandi pousse son rouleau plus loin
function setView() { const t = E.OBJ[S.tool]; fp = G.fp && !t.ride; astro.g.visible = t.m !== 7 && t.m !== 8; astro.g.traverse(o => { if (o.isMesh) { o.userData.m ??= o.material; o.material = fp ? M.mats.ghost : o.userData.m; } }); }

// ===== Effets ===============================================================
const clods = []; let maxClods = 220; const mouth = () => P.y + (E.OBJ[S.tool].fly ? (P.fly || 0) * (toolIs(11) || gz ? toolW : 1) * 0.85 : 0.35 + gz * 2);
function clod(x, y, z, vx, vy, vz, s, to = 0, life = rnd(0.35, 0.8)) { if (clods.length < maxClods) clods.push({ x, y, z, vx, vy, vz, s, to, t: life, a: rnd(6), r: rnd(-9, 9) }); }
function stepClods(dt) {
  for (let i = clods.length; i--;) { const c = clods[i]; c.t -= dt; c.a += c.r * dt;
    if (c.t < 0 && c.to >= 0) { // aspirée vers l'outil (0) ou le collecteur (1)
      const tx = c.to ? shopAt.x : tip.x, ty = c.to ? shopAt.y : mouth(), tz = c.to ? shopAt.z : tip.z, dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz), v = (c.to ? 9 : (6 + P.v) * (1 + gz)) - c.t * 14 * (1 + gz * 2); if (d < v * dt + 0.15) { clods[i] = clods[clods.length - 1]; clods.pop(); continue; }
      c.vx = dx / d * v; c.vy = dy / d * v + (c.to ? d * 0.7 : 0); c.vz = dz / d * v; if (!c.to) c.s = Math.max(0.03, c.s - dt * 0.05);
    } else { if (c.t < 0) { clods[i] = clods[clods.length - 1]; clods.pop(); continue; } c.vy -= 5.5 * dt; const g = ground.height(c.x, c.z) + c.s * 0.5; if (c.y < g && c.vy < 0) { c.y = g; c.vy *= -0.35; c.vx *= 0.7; c.vz *= 0.7; } }
    c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
  }
}
// Nuages de poussière et confettis : un seul lot de points
const PN = 160, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 4), pz = new Float32Array(PN), pv = Array.from({ length: PN }, () => ({ t: 0 })); let pi = 0;
const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); pg.setAttribute('col', new T.BufferAttribute(pc, 4)); pg.setAttribute('sz', new T.BufferAttribute(pz, 1));
const puffs = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 col;attribute float sz;uniform float h;varying vec4 c;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=sz*h/-p.z;}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c.rgb,c.a*smoothstep(1.,c.a>.95?.9:.1,d));\n#include <colorspace_fragment>\n}' })); puffs.frustumCulled = false; scene.add(puffs);
function puff(x, y, z, vx, vy, vz, size, life, color, alpha = 0.3) { const i = pi++ % PN; Object.assign(pv[i], { vx, vy, vz, t: life, l: life, s: size, al: alpha }); pp.set([x, y, z], i * 3); pc.set([color.r, color.g, color.b, alpha], i * 4); }
function stepPuffs(dt) { for (let i = 0; i < PN; i++) { const p = pv[i]; if (p.t <= 0) { pz[i] = 0; continue; } p.t -= dt; const k = Math.max(0, p.t / p.l), solid = p.al > 0.95; if (solid) p.vy -= 3 * dt; pp[i * 3] += p.vx * dt; pp[i * 3 + 1] += p.vy * dt; pp[i * 3 + 2] += p.vz * dt; pc[i * 4 + 3] = solid ? 1 : p.al * k; pz[i] = solid ? p.s * Math.min(1, k * 3) : p.s * (1.7 - k); } for (const k of ['position', 'col', 'sz']) pg.attributes[k].needsUpdate = true; }
const CONF = ['#ff5a48', '#2fd9b0', '#ffd34d', '#ffffff', '#7fb2ff'].map(c => new T.Color(c));
const beamM = (() => { const g = new T.CylinderGeometry(1.5, 1.5, 60, 8, 1, true), p = g.attributes.position, a = []; for (let i = 0; i < p.count; i++) a.push(0.2, 0.42, 1, p.getY(i) > 0 ? 0 : 0.42); g.setAttribute('color', new T.Float32BufferAttribute(a, 4)); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; })();
const beamCap = new T.Mesh(M.capsuleGeo(), M.mats.main); beamCap.visible = false; beamCap.scale.setScalar(2); scene.add(beamCap); const beam = { t: 0, cd: 0, x: 0, z: 0 };
const waveMs = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, 0.02, 6, 60).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x7ffbe0 })); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
// colonnes de lumière qui signalent les épaves, visibles de loin
const pillars = (() => { const g = new T.CylinderGeometry(0.5, 0.5, 70, 6, 1, true).translate(0, 35, 0), p = g.attributes.position, a = []; for (let i = 0; i < p.count; i++) a.push(1, 0.83, 0.3, p.getY(i) > 1 ? 0 : 0.6); g.setAttribute('color', new T.Float32BufferAttribute(a, 4)); return new M.Batch(scene, g, 40, false, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); })();
const arrow = new T.Mesh(M.merge([M.part(new T.ConeGeometry(0.34, 0.6, 4), M.PAL.mi, [0, 0, 0.55], [Math.PI / 2, 0, 0], [1, 1, 0.35]), M.part(M.bx(0.2, 0.08, 0.5), M.PAL.mi)]), new T.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); arrow.renderOrder = 5; arrow.visible = false; scene.add(arrow);
const pops = Array.from({ length: 9 }, () => { const e = document.createElement('div'); e.className = 'pop'; $('pops').append(e); return { e, t: 0 }; }); let popI = 0;
function pop(text, x, y, z, color = '') { const p = pops[popI++ % pops.length]; p.e.textContent = text; p.e.style.color = color; Object.assign(p, { x, y, z, t: 1.1 }); }
function drawPops(dt) { for (const p of pops) { if (p.t <= 0) continue; p.t -= dt; _p.set(p.x, p.y + (1.1 - p.t) * 1.2, p.z).project(cam); const vis = p.t > 0 && _p.z < 1; p.e.style.opacity = vis ? Math.min(1, p.t * 3) : 0; if (vis) p.e.style.transform = `translate(${((_p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _p.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%) scale(${(1 + Math.max(0, p.t - 0.95) * 3).toFixed(2)})`; } }

// ===== Argent et usine ======================================================
const items = [], ships = []; let itemT = 0;
function earn(v) { S.money += v; S.earned += v; dirty = true; }
// g : grammes
function sell(g) { const v = g * E.value(S); earn(v); S.belt += v * E.factory(S); return v; }
function stepBelt(dt) {
  itemT -= dt; const B = M.BELT;
  if (S.belt > 0 && itemT <= 0 && belt.visible) { const v = Math.max(S.belt * 0.28, Math.min(S.belt, E.value(S) * E.dustG(S) * 3)); S.belt = Math.max(0, S.belt - v); if (S.belt < 1e-6) S.belt = 0; items.push({ x: B.x0 + 0.5, y: 0, v, s: 0, w: 0 }); itemT = 0.5; }
  for (let i = items.length; i--;) { const o = items[i]; if (o.y > 0) { o.y += dt * (3 + o.y * 7); if (o.y > 45) items.splice(i, 1); continue; }
    o.x += 3 * dt; o.w = Math.max(0, o.w - dt * 4); B.at.forEach((x, k) => { if (machines[k] && o.s < k + 1 && o.x > x) { o.s = k + 1; o.w = 1; const c = CONF[1]; for (let n = 0; n < 3; n++) puff(x + 0.8, 1.4, B.z + rnd(-0.3, 0.3), rnd(0.3, 1), rnd(0.6), rnd(-0.5, 0.5), 0.5, 0.5, c, 0.35); } });
    if (o.x > B.x1 + 0.4) { o.y = 0.01; earn(o.v); if (Math.hypot(P.x, P.z) < 30) { pop('+' + E.fmt(o.v), B.x1 + 0.4, 4.6, B.z, '#7ff5dc'); A.play('cash', Math.random() * 6 | 0, 0.15); } o.v = 0; }
  }
}

// ===== Robots araignées ======================================================
const bots = []; const LEGS = 5;
function addBots() { const H = nearestShop(P.x, P.z); while (bots.length < E.lv(S, 'robot')) { const a = rnd(6.28), b = { x: H.x + Math.sin(a) * 5, z: H.z + Math.cos(a) * 5, s: null, a, t: null, bag: 0, wait: rnd(1), stuck: 0, ph: rnd(6), f: [] }; for (let i = 0; i < LEGS; i++) b.f.push({ x: b.x, z: b.z, k: 1, px: b.x, pz: b.z }); bots.push(b); } }
// Chaque robot prend un secteur sale près de la base, au plus 3 par secteur
function assign(b) {
  let best = null, bd = 1e9; for (let d = 0, found = 0; d < 60 && found < 2; d++) { let any = 0; for (const [x, z] of E.ringOf(d)) { if (ground.isDone(x, z) || waves.some(w => w.s.sx === x && w.s.sz === z)) continue; any = 1; const n = bots.filter(o => o !== b && o.s && o.s[0] === x && o.s[1] === z).length, c = d * 34 + Math.hypot(x * E.SEC - b.x, z * E.SEC - b.z) * 0.6 + (n > 2 ? 900 : n * 22); if (c < bd) { bd = c; best = [x, z]; } } found += any; }
  b.s = best; b.t = null;
}
function stepBots(dt) {
  const hw = E.botW(S) / 2, sp = E.botV(S);
  for (const b of bots) {
    b.wait -= dt; b.ph += dt * 9; if (!b.s || ground.isDone(...b.s)) { assign(b); if (!b.s) continue; }
    if (!b.t || (b.wait <= 0 && ground.dust(b.t.x, b.t.z) < 0.3)) { if (b.wait > 0) continue; b.t = ground.nearest(b.s[0], b.s[1], b.x, b.z, 0.2, bots.filter(o => o !== b && o.t).map(o => o.t)); b.wait = 0.4; b.stuck = 0; if (!b.t) { b.s = null; continue; } }
    const dx = b.t.x - b.x, dz = b.t.z - b.z, d = Math.hypot(dx, dz); b.stuck += dt; if (d < 0.35 || b.stuck > 14 + d) { b.t = null; continue; }
    b.a = turn(b.a, Math.atan2(dx, dz), 2.6 * dt); const al = Math.cos(b.a - Math.atan2(dx, dz)), v = sp * clamp(al, 0.12, 1) * (d > 12 ? 2 : 1), fx = Math.sin(b.a), fz = Math.cos(b.a); b.x += fx * v * dt; b.z += fz * v * dt;
    const sx = sectorOf(b.x), sz = sectorOf(b.z); for (const o of ground.things(sx, sz).rocks) { const ex = b.x - o.x, ez = b.z - o.z, q = Math.hypot(ex, ez), m = o.r + 0.75; if (q < m && q > 0.01) { b.x += (ex / q * (m - q)) + ez / q * dt; b.z += (ez / q * (m - q)) - ex / q * dt; } }
    const got = ground.sweep(b.x + fx * 0.4, b.z + fz * 0.4, fx, fz, hw, 0.42, (s, n) => { const w = n * s.rich * E.dustG(S); b.bag += w; S.mass += w; hit.add(s); }); if (got) { S.area += got; dirty = true; b.n = (b.n || 0) + got; if (Math.random() < got * 6 && Math.hypot(b.x - P.x, b.z - P.z) < 40) clod(b.x + rnd(-hw, hw) * fz, ground.height(b.x, b.z), b.z - rnd(-hw, hw) * fx, fx + rnd(-1, 1), rnd(1, 2), fz + rnd(-1, 1), rnd(0.05, 0.1), -1); }
    if (b.n > hw * sp * 9 && ships.length < 36) { const o = nearestShop(b.x, b.z); ships.push({ x: b.x, z: b.z, y: ground.height(b.x, b.z) + 1.4, t: 0, n: b.bag, o, d: Math.hypot(o.x - b.x, o.z - b.z) }); b.bag = b.n = 0; }
  }
  for (let i = ships.length; i--;) { const s = ships[i]; s.t += dt / 1.8; if (s.t >= 1) { ships.splice(i, 1); const v = sell(s.n); if (Math.hypot(P.x - s.o.x, P.z - s.o.z) < 24) pop('+' + E.fmt(v), s.o.x, s.o.y + 1.2, s.o.z, '#cfe0ff'); } }
}
function drawBots(dt) {
  bodyB.begin(); eyeB.begin(); segB.begin(); footB.begin(); const k = E.botW(S) / 1.7;
  for (const b of bots) {
    const far = Math.hypot(b.x - P.x, b.z - P.z); if (far > 95) continue; const y0 = ground.height(b.x, b.z) - curve(far), y = y0 + 0.95 + Math.sin(b.ph * 0.7) * 0.05; mat(b.x, y, b.z, b.a, 1, 0, Math.sin(b.ph * 0.5) * 0.03); bodyB.add(_m); eyeB.add(_m);
    b.f.forEach((f, i) => { const a = b.a + (i + 0.5) / LEGS * 6.283, rx = b.x + Math.sin(a) * 1.45 * k + Math.sin(b.a) * 0.35, rz = b.z + Math.cos(a) * 1.45 * k + Math.cos(b.a) * 0.35;
      if (f.k >= 1) { const d = Math.hypot(f.x - rx, f.z - rz); if (d > 6) { f.x = rx; f.z = rz; } else if (d > 0.62) { f.k = 0; f.px = f.x; f.pz = f.z; } } let up = 0, x = f.x, z = f.z;
      if (f.k < 1) { f.k = Math.min(1, f.k + dt * 4.5); f.x = rx + Math.sin(b.a) * 0.4; f.z = rz + Math.cos(b.a) * 0.4; x = lerp(f.px, f.x, f.k); z = lerp(f.pz, f.z, f.k); up = Math.sin(f.k * Math.PI) * 0.45; if (f.k >= 1) { f.x = x; f.z = z; } }
      const w = f.k >= 1 ? 0.07 : 0; x += Math.cos(b.ph * 1.6 + i) * w; z += Math.sin(b.ph * 1.6 + i) * w; const fy = ground.floor(x, z) - curve(far) + up; mat(x, fy, z, b.a, k); footB.add(_m);
      const hx = b.x + Math.sin(a) * 0.6, hz = b.z + Math.cos(a) * 0.6, cx = lerp(hx, x, 0.62), cz = lerp(hz, z, 0.62), cy = y0 + 2.7 + up * 0.5; _a.set(hx, y, hz);
      for (let s = 1; s <= 7; s++) { const t = s / 7, u = 1 - t, A2 = u * u, B2 = 2 * u * t, C2 = t * t; _b.set(hx * A2 + cx * B2 + x * C2, y * A2 + cy * B2 + (fy + 0.36) * C2, hz * A2 + cz * B2 + z * C2); _s.copy(_b).sub(_a); const L = _s.length(); _q.setFromUnitVectors(UP, _s.multiplyScalar(1 / L)); _m.compose(_p.copy(_a).add(_b).multiplyScalar(0.5), _q, _s.set(1, L * 1.12, 1)); segB.add(_m); _a.copy(_b); }
    });
  }
  for (const b of [bodyB, eyeB, segB, footB]) b.end();
}

// ===== Monde ouvert =========================================================
let state = 'title', dirty = true, nearT = 0, target = null, cur = null, around = { rocks: [], loot: [], wrecks: [], relays: [] }; const dustC = new T.Color(), tip = { x: 0, z: 0, a: 0 }, hit = new Set(), waves = [], shopAt = { x: 0, y: 2, z: 0 }, col3 = [0, 0, 0];
sunDir.set(Math.sin(2.5) * 0.84, 0.54, Math.cos(2.5) * 0.84).normalize(); ground.u.uSun.value.copy(sunDir);
// Ce qui entoure le joueur, refait quand il change de secteur
function look(force, drop) {
  const sx = sectorOf(P.x), sz = sectorOf(P.z); if (!force && cur && cur[0] === sx && cur[1] === sz) return; cur = [sx, sz]; dirty = true; const was = around.loot; around = { rocks: [], loot: [], wrecks: [], relays: [] }; rocks.begin();
  for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
    const x = sx + i, z = sz + j, t = ground.things(x, z), m = Math.max(Math.abs(i), Math.abs(j)), g = ground.got(x, z);
    if (t.wreck && !(g >> 15 & 1) && !ground.empty(x, z)) around.wrecks.push({ ...t.wreck, sx: x, sz: z, d: t.d, y: ground.height(t.wreck.x, t.wreck.z) });
    if (gz < 3 && m <= 4 && (x || z) && ground.isDone(x, z)) around.relays.push({ x: x * E.SEC, z: z * E.SEC, y: ground.height(x * E.SEC, z * E.SEC), k: 1 });
    if (m > 2 || gz > 2.2) continue;
    for (const o of t.rocks) { rocks.add(mat(o.x, ground.height(o.x, o.z) + o.r * 0.25 - 0.15, o.z, o.a, o.r)); if (m < 2) around.rocks.push(o); }
    if (!gz && m <= (Q.lr || 2)) loadLoot(x, z, g, t, drop);
  }
  if (gz) loadBig(sx, sz, drop);
  for (const o of was) if (o.res) { const q = around.loot.find(l => l.sx === o.sx && l.sz === o.sz && l.n === o.n); if (q) q.res = 0; } lootDirty = 1;
  rocks.end(); E.look(P.x, P.z, col3); dustC.setRGB(col3[0] ** 2, col3[1] ** 2, col3[2] ** 2, T.LinearSRGBColorSpace); clodMat.color.copy(dustC).multiplyScalar(1.15); rockMat.color.copy(dustC).multiplyScalar(0.92);
}
// ----- butin : des objets de plus en plus lourds -----
const lootB = {}, suck = [], HEAVY = new T.Color(0.3, 0.3, 0.42), LIGHT = new T.Color(1, 1, 1); const lootAt = { x: 1e9, z: 0 }; let lootDirty = 1, comboN = 0, comboT = 0, bumpT = 0;
const lootSize = w => (0.72 + 0.08 * Math.min(S.best, 22)) * clamp((w / E.cap(S)) ** 0.26, 0.42, 1.45);
// Vu d'un véhicule géant : moins d'objets, mais bien plus gros. Chacun compte pour tout le butin de son bloc de secteurs.
const bigGot = new Set(), blockOf = () => (gz < 5 ? 1 : gz < 10 ? 2 : 4);
function loadBig(sx, sz, drop) {
  const b = blockOf(), R = Math.ceil((gz * 1.7 + 2) / b), n = clamp(Math.round((Q.lr > 1 ? 290 : 150) / (2 * R + 1) ** 2), 1, 6), c = E.cap(S), X = Math.floor(sx / b), Z = Math.floor(sz / b);
  for (let j = Z - R; j <= Z + R; j++) for (let i = X - R; i <= X + R; i++) {
    if (gz >= 3) { const x = i * b, z = j * b; if ((x || z) && ground.isDone(x, z)) around.relays.push({ x: x * E.SEC, z: z * E.SEC, y: ground.height(x * E.SEC, z * E.SEC), k: 1, s: b * 1.6 }); }
    for (let q = 0; q < n; q++) {
      const h = s => E.hash(i * 7 + q, j, 400 + S.best * 4 + s), x = (i * b - 0.5 + h(0) * b) * E.SEC, z = (j * b - 0.5 + h(1) * b) * E.SEC, id = `${S.best},${b},${n},${i},${j},${q}`; if (bigGot.has(id) || ground.isDone(sectorOf(x), sectorOf(z)) || Math.hypot(x, z) < 14) continue;
      const w = c * (0.25 + 0.75 * h(2)); around.loot.push({ x, z, y: ground.height(x, z), w, W: 7.8 * w * b * b / n, i: E.lootAt(w), a: h(3) * 6.28, n: id, sx: sectorOf(x), sz: sectorOf(z), s: lootSize(w) * (0.9 + gz * 0.8), k: drop ? -Math.random() * 0.8 : 1, big: id });
    }
  }
}
function loadLoot(sx, sz, got, t, drop) {
  if (ground.empty(sx, sz)) return;
  const L = ground.level(sx, sz), fresh = drop && L === S.best; E.lootOf(sx, sz, L).forEach(([x, z, w, i, a], n) => {
    if (got >> (16 + n) & 1 || Math.hypot(x, z) < 9 || t.rocks.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 0.5) || Math.hypot(x - sx * E.SEC, z - sz * E.SEC) < 2.4) return;
    around.loot.push({ x, z, y: ground.height(x, z), w, i, a, n, sx, sz, s: lootSize(w), k: fresh ? -Math.random() * 0.8 : 1 }); });
}
function grab(o, to) { // ramasse un objet : il s'envole vers l'outil ou le drone
  if (o.got || !around.loot.includes(o)) return; o.got = 1; if (o.big) bigGot.add(o.big); else ground.take(o.sx, o.sz, 16 + o.n); S.mass += o.W || o.w; S.loot++; const v = sell(o.W || o.w), c = E.LOOT[o.i]; comboN = comboT > 0 ? comboN + 1 : 0; comboT = 1.4; S.tuto |= 64;
  suck.push({ o, t: 0, to }); if (suck.length > 60) suck.shift(); if (Math.hypot(o.x - P.x, o.z - P.z) < 40 + gz * 40) { pop(`${c.n} +${E.fmt(v)}`, o.x, o.y + 1 + o.s, o.z, o.w > E.cap(S) * 0.5 ? '#ffd34d' : '#7ff5dc'); A.play('gem', comboN); for (let i = 0; i < 5; i++) puff(o.x, o.y + 0.4, o.z, rnd(-2, 2), rnd(1, 4), rnd(-2, 2), 0.12, rnd(0.4, 0.8), CONF[i % 5], 1); } around.loot.splice(around.loot.indexOf(o), 1); lootDirty = 1;
}
function stepLoot(dt) { comboT -= dt; bumpT -= dt; for (const o of around.loot) if (o.k < 1) { o.k = Math.min(1, o.k + dt * 1.5); lootDirty = 1; if (o.k === 1 && Math.hypot(o.x - P.x, o.z - P.z) < 30) puff(o.x, o.y + 0.2, o.z, 0, 0.5, 0, 1.4, 0.5, dustC, 0.25); } for (let i = suck.length; i--;) if ((suck[i].t += dt * 2.8) >= 1) suck.splice(i, 1); }
const hypSuck = o => Math.min(4 + gz * 8, Math.hypot(o.x - tip.x, o.z - tip.z) * 0.3); // l'objet tourne en montant vers la soucoupe
function drawLoot() {
  if (!lootDirty && !suck.length && Math.hypot(P.x - lootAt.x, P.z - lootAt.z) < 6) return; lootDirty = 0; lootAt.x = P.x; lootAt.z = P.z; for (const k in lootB) for (const b of lootB[k]) b?.begin(); const c0 = E.cap(S);
  const put = (i, m, c, near) => { // seuls les objets proches ont une ombre
     const k = E.LOOT[i].g; if (!lootB[k]) { const [a, b] = lootGeo(k); lootB[k] = [a && new M.Batch(scene, a, 200, true, M.mats.main, true), a && new M.Batch(scene, light(a), 380, false, M.mats.main, true), b && new M.Batch(scene, b, 200, false, M.mats.glow, true), b && new M.Batch(scene, light(b), 380, false, M.mats.glow, true)]; for (const q of lootB[k]) q?.begin(); } lootB[k][near ? 0 : 1]?.add(m, c); lootB[k][near ? 2 : 3]?.add(m, c); };
  for (const o of around.loot) { const k = Math.max(0, o.k); if (o.k < 0) continue; const d = Math.hypot(o.x - P.x, o.z - P.z); put(o.i, mat(o.x, o.y - curve(d) - o.s * 0.04 + (1 - k * k) * 26, o.z, o.a + (1 - k) * 6, o.s), o.w > c0 ? HEAVY : LIGHT, d < 26 + o.s * 3); }
  for (const { o, t, to } of suck) { const e = t * t, x = to ? to.x : tip.x, z = to ? to.z : tip.z, y = to ? to.y - 0.6 : mouth(), sp = to || !E.OBJ[S.tool].fly ? 0 : Math.sin(t * Math.PI) * hypSuck(o); put(o.i, mat(lerp(o.x, x, e) + Math.cos(t * 9) * sp, lerp(o.y, y, e) + Math.sin(t * Math.PI) * (0.6 + o.s * 0.6), lerp(o.z, z, e) + Math.sin(t * 9) * sp, o.a + t * 9, o.s * (1 - e * 0.85), t * 5), LIGHT, true); }
  for (const k in lootB) for (const b of lootB[k]) b?.end(); lootDirty = suck.length;
}
function levelUp() { // nouvel objet : tout le butin des secteurs intacts est remplacé par du plus lourd, qui tombe du ciel
  ground.best = S.best; const o = E.OBJ[S.best]; equip(); addBots(); look(true, true); for (const l of around.loot) if (!l.big) l.s = lootSize(l.w); if (o.size) S.giant = 1; banner(o.n, `Tu soulèves maintenant ${E.kg(E.cap(S))}`); if (o.kind === 'robot') hint('Éloigne-toi de la base et appuie sur « Poser un robot »', 6);
}
// Point de vente le plus proche : la base, ou le relais d'un secteur propre
function nearestShop(x, z) { let b = { x: 0, z: 0, y: 2 }, bd = Math.hypot(x, z); const sx = sectorOf(x), sz = sectorOf(z); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if ((sx + i || sz + j) && ground.isDone(sx + i, sz + j)) { const a = (sx + i) * E.SEC, c = (sz + j) * E.SEC, d = Math.hypot(a - x, c - z); if (d < bd) { bd = d; b = { x: a, z: c, y: ground.height(a, c) + 1.4 }; } } return b; }
function place(x, z) { // pose le joueur quelque part et charge le sol autour
  Object.assign(P, { x, z, vy: 0, v: 0, air: false }); ground.follow(x, z, true); P.y = Math.hypot(x, z) < 5.9 ? 0.11 : ground.floor(x, z); clods.length = 0; target = null; tip.set = 0; look(true);
}
function teleport(x, z) { if (state !== 'play') return; panel('atlas', false); state = 'jump'; A.play('beam'); beamAt(P.x, P.y, P.z); setTimeout(() => $('fade').classList.add('on'), 250); setTimeout(() => { place(x, z + 4.2); state = 'play'; view.yaw = P.a = Math.PI; beamAt(P.x, P.y, P.z); $('fade').classList.remove('on'); save(false); }, 700); }
function beamAt(x, y, z) { beam.t = 1.3; beam.x = x; beam.y = y; beam.z = z; beamM.position.set(x, y + 30, z); }
// Secteur propre à 96 % : une onde de choc finit le travail, sans arrêter la partie
function checkSectors() { for (const s of hit) if (!s.end && 1 - s.left / s.total >= 0.96) { s.end = 1; const mine = sectorOf(P.x) === s.sx && sectorOf(P.z) === s.sz, near = Math.hypot(P.x - s.sx * E.SEC, P.z - s.sz * E.SEC) < 60; waves.push({ s, x: mine ? P.x : s.sx * E.SEC, z: mine ? P.z : s.sz * E.SEC, r: 0.5, near }); if (near) A.play('wave'); } hit.clear(); }
function stepWaves(dt) {
  for (let i = waves.length; i--;) {
    const w = waves[i], m = waveMs[i]; w.r += dt * (12 + w.r * 1.2); ground.ring(w.x, w.z, w.r, (s, n) => { S.area += n; const g = n * s.rich * E.dustG(S); S.mass += g; sell(g); }, w.s);
    if (m && w.near) { m.visible = true; m.position.set(w.x, ground.height(w.x, w.z) + 0.3, w.z); m.scale.set(w.r, 10, w.r); for (let k = 0; k < 5; k++) { const a = rnd(6.28), x = w.x + Math.sin(a) * w.r, z = w.z + Math.cos(a) * w.r; if (sectorOf(x) !== w.s.sx || sectorOf(z) !== w.s.sz) continue; const y = ground.height(x, z); clod(x, y, z, Math.sin(a) * 5, rnd(3, 7), Math.cos(a) * 5, rnd(0.08, 0.2), -1, 1); puff(x, y + 1, z, Math.sin(a) * 2, rnd(1, 3), Math.cos(a) * 2, 2.4, 0.8, dustC, 0.3); } }
    if (w.r > 50) { waves.splice(i, 1); waveMs.forEach(o => { o.visible = false; }); finish(w); }
  }
}
function finish({ s, near }) {
  if (ground.isDone(s.sx, s.sz)) return; // un véhicule géant est passé entre-temps
  const d = Math.max(Math.abs(s.sx), Math.abs(s.sz)), b = E.sectorBonus(S, d); ground.finish(s.sx, s.sz); S.done++; earn(b); let t = 'Secteur nickel !', u = `+${E.fmt(b)}${d ? '. Tu peux maintenant vendre ici' : ''}`, crown = 0;
  while (ground.ringDone(S.crowns + 1)) { S.crowns++; const c = E.crownBonus(S, S.crowns); earn(c); crown = 1; t = `Couronne ${S.crowns} terminée !`; u = `+${E.fmt(c)}, et tout rapporte ${Math.round(E.crownGain(S.crowns - 1) * 100)}\u00a0% de plus pour toujours`; }
  if (near || crown) { banner(t, u); A.play('buy'); const y = P.y + 2; for (let i = 0; i < (crown ? 150 : 60); i++) puff(P.x + rnd(-3, 3), y, P.z + rnd(-3, 3), rnd(-3, 3), rnd(3, 8), rnd(-3, 3), 0.16, rnd(1.4, 2.6), CONF[i % 5], 1); }
  look(true); const r = around.relays.find(o => o.x === s.sx * E.SEC && o.z === s.sz * E.SEC); if (r) r.k = 0.01; save();
}
// Un véhicule géant finit plusieurs secteurs par seconde : on les valide par paquets, sans onde ni sauvegarde à chaque fois
const opened = new Set(); let openT = 0, packN = 0, packV = 0, packT = 0;
function checkBig(dt) {
  if ((packT -= dt) < 0) { packT = 0.8; if (packN) { pop(`${packN} secteur${packN > 1 ? 's' : ''} nickel +${E.fmt(packV)}`, P.x + Math.sin(P.a) * 8 * gz, P.y + 6 + 9 * gz, P.z + Math.cos(P.a) * 8 * gz, '#ffffff'); A.play('wave', 0, 2.2); packN = packV = 0; } }
  if (!opened.size || (openT -= dt) > 0) return; openT = 0.15; const L = [], fx = Math.sin(P.a), fz = Math.cos(P.a);
  for (const s of opened) { const p = 1 - s.left / s.total, b = (s.sx * E.SEC - tip.x) * fx + (s.sz * E.SEC - tip.z) * fz; if (p >= 0.96 || (p >= 0.5 && (b < -22 || Math.hypot(s.sx * E.SEC - P.x, s.sz * E.SEC - P.z) > (gz + 2) * 32))) L.push(s); else if (Math.hypot(s.sx * E.SEC - P.x, s.sz * E.SEC - P.z) > (gz + 3) * 40) opened.delete(s); }
  const b = blockOf(); for (const s of L) {
    opened.delete(s); if (s.end || ground.isDone(s.sx, s.sz)) continue; s.end = 1; const d = Math.max(Math.abs(s.sx), Math.abs(s.sz)), rest = s.left / 16320, g = rest * s.rich * E.dustG(S), w = ground.things(s.sx, s.sz).wreck; S.area += rest; S.mass += g; let v = sell(g) + E.sectorBonus(S, d); earn(E.sectorBonus(S, d));
    if (w && !(ground.got(s.sx, s.sz) >> 15 & 1)) { S.wrecks++; const q = E.wreckBonus(S, d); earn(q); v += q; around.wrecks = around.wrecks.filter(o => o.sx !== s.sx || o.sz !== s.sz); }
    ground.finish(s.sx, s.sz); ground.wipe(s.sx, s.sz); S.done++; packN++; packV += v; if (gz < 3 || (s.sx % b === 0 && s.sz % b === 0)) around.relays.push({ x: s.sx * E.SEC, z: s.sz * E.SEC, y: ground.height(s.sx * E.SEC, s.sz * E.SEC), k: 0.01, s: gz < 3 ? 1 : b * 1.6 });
  }
  if (L.length) { A.play('gem', Math.min(14, packN), 0.09); dirty = true; crowned(); }
}
function crowned() { let c = 0, n = 0; const k0 = E.crownMul(S); while (ground.ringDone(S.crowns + 1)) { S.crowns++; const v = E.crownBonus(S, S.crowns); earn(v); c += v; n++; } if (n) { banner(`Couronne ${S.crowns} terminée !`, `+${E.fmt(c)}, et tout rapporte ${Math.max(1, Math.round((E.crownMul(S) / k0 - 1) * 100))}\u00a0% de plus pour toujours`); A.play('buy'); } }
let banT = 0; function banner(t, u) { $('b1').textContent = t; $('b2').textContent = u; $('ban').classList.add('on'); banT = 3.6; }
const boxes = [{ x: (M.BELT.x0 + M.BELT.x1) / 2 + 0.3, z: M.BELT.z, w: (M.BELT.x1 - M.BELT.x0) / 2 + 0.9, d: 0.95, belt: 1 }], posts = [{ x: 0, z: 0, r: 1.6 }, { x: 3.7, z: -2.7, r: 0.7 }, { x: 2.7, z: -3.6, r: 0.6 }, { x: 4.6, z: -1.8, r: 0.6 }, { x: -3.9, z: -2.6, r: 0.9 }, { x: -4.6, z: 2.3, r: 1.2 }];
function collide(r) {
  if (E.OBJ[S.tool].fly || gz) return; // les engins volants et les géants passent au-dessus de tout
  const solids = [...posts, ...around.rocks]; for (const o of around.relays) if (Math.abs(o.x - P.x) < 9 && Math.abs(o.z - P.z) < 9) solids.push({ x: o.x, z: o.z, r: 0.95 });
  for (const o of solids) { const dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && P.y - ground.height(o.x, o.z) < 2) { P.x = o.x + dx / (d || 1) * m; P.z = o.z + dz / (d || 1) * m; } }
  for (const b of boxes) { if (b.belt && !belt.visible) continue; const dx = P.x - b.x, dz = P.z - b.z, w = b.w + r - Math.abs(dx), h = b.d + r - Math.abs(dz); if (w > 0 && h > 0) { if (w < h) P.x += Math.sign(dx || 1) * w; else P.z += Math.sign(dz || 1) * h; } }
}
const room = () => E.bagCap(S) - S.bag;
function jump() { if (state !== 'play' || P.air) return; P.air = true; P.fuel = 0.7 * E.lv(S, 'jet'); P.vy = 5.4; A.play('jump'); S.tuto |= 4; }
function step(dt) {
  if (state === 'play') { S.time += dt; movePlayer(dt); ground.follow(P.x, P.z); look(); }
  if (state !== 'title') { stepLoot(dt); fleet.step(dt); autos.step(dt); if (gz) checkBig(dt); stepBots(dt); stepBelt(dt); checkSectors(); stepWaves(dt); }
  stepClods(dt); stepPuffs(dt);
  beam.cd = Math.max(0, beam.cd - dt); if (beam.t > 0) { beam.t -= dt; const k = clamp(beam.t / 1.3, 0, 1); beamM.visible = beamCap.visible = beam.t > 0; beamM.scale.set(0.2 + Math.sin(k * Math.PI) * 0.8, 1, 0.2 + Math.sin(k * Math.PI) * 0.8); beamCap.position.set(beam.x, beam.y + 1.8 + (1 - k) ** 3 * 34, beam.z); beamCap.rotation.y += dt * 6; }
}
let depN = 0, gemN = 0, sweepAmt = 0, hot = 0;
function movePlayer(dt) {
  const t = E.OBJ[S.tool], top = E.speed(S), r = rad(); let mag = Math.min(1, Math.hypot(input.x, input.y)); if (mag < 0.08) mag = 0;
  if (input.touch && !locked && mag && input.y > -0.5) view.yaw -= input.x * (fp ? 1.7 : 1.25) * dt;
  const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw), mx = input.x * -fz + input.y * fx, mz = input.x * fx + input.y * fz, want = mag ? Math.atan2(mx, mz) : P.a;
  P.v = lerp(P.v, mag * top * (P.air && !t.ride ? 1.15 : 1), 1 - Math.exp(-dt * (t.ride ? 2.6 : 9)));
  const old = P.a; let dir;
  if (t.ride) { P.a = turn(P.a, want, t.turn * dt * (0.35 + 0.65 * Math.min(1, P.v / top * 1.6))); dir = P.a; } else if (fp) { P.a = view.yaw; dir = want; } else { P.a = turn(P.a, want, 11 * dt); dir = want; }
  P.lean = lerp(P.lean, clamp((P.a - old) / dt * -0.09, -0.4, 0.4) * (t.m === 6 || t.fly ? 1.4 : 0.3), 1 - Math.exp(-dt * 7));
  if (P.v > 0.02) { P.x += Math.sin(dir) * P.v * dt; P.z += Math.cos(dir) * P.v * dt; } P.ph += P.v * dt; collide(r);
  if (P.air && input.jump && P.fuel > 0 && P.vy < 2.5) { // jetpack
    P.fuel -= dt; P.vy = Math.min(P.vy + 13 * dt, 3.4); P.v = lerp(P.v, mag * Math.max(top * 1.5, 9), 1 - Math.exp(-dt * 4)); A.play('jet', 0, 0.09); for (const s of [-0.2, 0.2]) puff(P.x - Math.sin(P.a) * 0.4 + Math.cos(P.a) * s, P.y + 0.8, P.z - Math.cos(P.a) * 0.4 - Math.sin(P.a) * s, rnd(-0.4, 0.4), -4, rnd(-0.4, 0.4), 0.45, 0.4, CONF[Math.random() < 0.5 ? 0 : 2], 0.5);
  }
  if (gz) follow(dt); const gy = gz ? P.ty : Math.hypot(P.x, P.z) < 5.9 ? 0.11 : ground.floor(P.x, P.z);
  if (P.air) { P.vy -= 5.6 * dt; P.y += P.vy * dt; if (P.y <= gy && P.vy < 0) { P.y = gy; P.air = false; land(); } } else P.y = lerp(P.y, gy, 1 - Math.exp(-dt * (gz ? 3 : 18)));
  // la brosse
  const reach = t.reach * big(), bx = P.x + Math.sin(P.a) * reach, bz = P.z + Math.cos(P.a) * reach, hw = E.width(S) / 2, hd = gz ? (t.fly ? hw * 0.3 : 1.2 + gz * 0.6) : t.m === 11 ? 2.6 : t.m === 8 ? 0.7 : 0.36, work = !P.air || t.fly; sweepAmt *= Math.exp(-dt * 9);
  if (!tip.set) { tip.x = bx; tip.z = bz; tip.a = P.a; tip.set = 1; }
  if (vac.cd > 0) vac.cd -= dt; if (vac.t > 0) stepVac(dt, hw);
  if (work && room() > 0) {
    const dA = Math.atan2(Math.sin(P.a - tip.a), Math.cos(P.a - tip.a)), dist = Math.hypot(bx - tip.x, bz - tip.z), n = Math.min(24, Math.ceil(Math.max(dist, Math.abs(dA) * hw * 0.8) / hd)) || 1; let got = 0;
    for (let i = 1; i <= n && got < room(); i++) { const k = i / n, a = tip.a + dA * k; got += hw > 5 ? ground.mow(lerp(tip.x, bx, k), lerp(tip.z, bz, k), Math.sin(a), Math.cos(a), hw, hd, take) : ground.sweep(lerp(tip.x, bx, k), lerp(tip.z, bz, k), Math.sin(a), Math.cos(a), hw, hd, take, room() - got); }
    if (got) {
      S.bag = Math.min(E.bagCap(S), S.bag + got); S.area += got; dirty = true; sweepAmt = Math.min(1, sweepAmt + got / (hw * 2 * top * dt + 0.001) * 0.4); S.tuto |= 1; const sx = Math.sin(P.a), sz = Math.cos(P.a), back = reach < 0 ? -1 : 1, nC = Math.min(9, got * (hw < 1 ? 26 : 9) + Math.random()), hv = 1 + gz * 0.5;
      for (let i = 1; i < nC; i++) { const u = rnd(-hw, hw), x = bx + sz * u + sx * hd * back, z = bz - sx * u + sz * hd * back, v = P.v * rnd(0.7, 1.5) * back + rnd(0.6); clod(x, ground.height(x, z) + 0.06, z, sx * v + rnd(-0.7, 0.7) * hv, rnd(0.7, 2.1 + Math.min(hw, 40) * 0.25) * (gz ? 1.4 : 1), sz * v + rnd(-0.7, 0.7) * hv, rnd(0.05, 0.11) * (fp ? 0.6 : 1 + hw * 0.16), 0, rnd(0.35, 0.8) * (gz ? 1.6 : 1)); }
      if (Math.random() < 0.35 + hw * 0.1) { const u = rnd(-hw, hw), x = bx + sz * u, z = bz - sx * u; puff(x, ground.height(x, z) + 0.2, z, sx * P.v * 0.4, rnd(0.3, 0.8) * hv, sz * P.v * 0.4, 0.7 + Math.min(hw * 0.35, 4 + hw * 0.16), rnd(0.5, 0.9), dustC, 0.2); }
      hot += got; if (hot > hw * 1.6) { hot = 0; A.play('tick', Math.floor(S.bag / E.bagCap(S) * 14), 0.05); }
      if (room() <= 0.001) { S.bag = E.bagCap(S); A.play('full'); }
    }
  }
  tip.x = bx; tip.z = bz; tip.a = P.a; A.sweep(!work ? 0 : clamp(P.v / top, 0, 1) * (0.25 + sweepAmt), clamp(S.tool / 10, 0, 1), P.ph * 5);
  const mg = E.magnet(E.lv(S, 'aimant')) + r, cap = E.cap(S), wide = hw + 0.35 + gz * 2, deep = hd + 0.5 + P.v * dt + gz * 2, disc = t.m === 11 || t.m === 14 ? hw * 1.12 : 0; for (let i = around.loot.length; i--;) { const o = around.loot[i]; if (o.k < 1) continue; const dx = o.x - bx, dz = o.z - bz, px = o.x - P.x, pz = o.z - P.z; if (Math.abs(dx) + Math.abs(dz) > wide + deep + 6 && Math.abs(px) + Math.abs(pz) > mg * 1.5) continue;
    const u = Math.abs(dx * Math.cos(P.a) - dz * Math.sin(P.a)), v = Math.abs(dx * Math.sin(P.a) + dz * Math.cos(P.a)), q = Math.hypot(px, pz), on = (u < wide && v < deep && work) || q < disc || (!gz && q < r + 0.3 + o.s * 0.4); if (o.w <= cap) { if (on || Math.hypot(px, pz) < mg) grab(o); } else if (on && bumpT <= 0) { bumpT = 1.6; if (!gz) pop(`${E.LOOT[o.i].n} : ${E.kg(o.w)}, trop lourd`, o.x, o.y + 1 + o.s, o.z, '#ff9c90'); A.play('no'); } }
  for (const w of around.wrecks) if (!w.got && Math.hypot(w.x - P.x, w.z - P.z) < 2.3 + r) { w.got = 1; ground.take(w.sx, w.sz, 15); S.wrecks++; const b = E.wreckBonus(S, w.d); earn(b); if (gz) pop(`Épave +${E.fmt(b)}`, w.x, w.y + 4 + gz * 6, w.z, '#ffd34d'); else banner(['Vieux satellite récupéré', 'Rover perdu retrouvé', 'Capsule abandonnée ouverte'][w.kind], `+${E.fmt(b)}`); A.play('buy'); for (let i = 0; i < 40; i++) puff(w.x, w.y + 1, w.z, rnd(-3, 3), rnd(2, 6), rnd(-3, 3), 0.15, rnd(0.8, 1.8), CONF[2], 1); }
  // vendre : au collecteur, ou avec le rayon
  const home = Math.hypot(P.x, P.z) < 3.4 + r, rel = home ? null : around.relays.find(o => Math.hypot(o.x - P.x, o.z - P.z) < 2.9 + r), near = home || !!rel; if (home) Object.assign(shopAt, { x: 0, y: 2, z: 0 }); else if (rel) Object.assign(shopAt, { x: rel.x, y: rel.y + 1.3, z: rel.z });
  if (near && S.bag > 0) { const n = Math.min(S.bag, E.bagCap(S) * dt * 1.1 + 2 * dt), q = S.bagV * n / S.bag; S.bag -= n; S.bagV -= q; if (S.bag < 0.01) S.bag = S.bagV = 0; depV += sell(q); S.tuto |= 2; for (let i = 0; i < 2; i++) clod(P.x + rnd(-0.4, 0.4), P.y + 1.1, P.z + rnd(-0.4, 0.4), rnd(-1, 1), rnd(2, 4), rnd(-1, 1), rnd(0.07, 0.15), 1, 0.12); A.play('cash', depN++, 0.07); if ((depT -= dt) <= 0 || !S.bag) { pop('+' + E.fmt(depV), shopAt.x, shopAt.y + 1.1, shopAt.z); depV = 0; depT = 0.35; } if (home) collector.fan.userData.v = 16; } else if (!near) depN = 0;
  const bl = E.lv(S, 'rayon'); if (bl && S.bag >= E.bagCap(S) * 0.995 && !beam.cd && !near) { const v = sell(S.bagV); S.bag = S.bagV = 0; beam.cd = E.beamCd(bl); beamAt(P.x, P.y, P.z); pop('+' + E.fmt(v), P.x, P.y + 2.6, P.z); A.play('beam'); }
}
let depV = 0, depT = 0; const take = (s, n) => { const g = n * s.rich * E.dustG(S); S.bagV += g; S.mass += g; (gz ? opened : hit).add(s); };
// Un géant suit la pente moyenne sous lui, assez haut pour que les bosses ne le traversent pas
let slopeT = 0; function follow(dt) {
  if ((slopeT -= dt) > 0 && P.ty !== undefined && P.tg === gz) return; slopeT = 0.05; const w = toolW * 14, s = Math.sin(P.a), c = Math.cos(P.a), h = (u, v) => ground.height(P.x + c * u + s * v, P.z - s * u + c * v), A = [[-w, w * 0.7], [0, w * 0.8], [w, w * 0.7], [-w, -w * 0.6], [0, -w * 0.7], [w, -w * 0.6], [-w * 0.5, 0], [w * 0.5, 0], [0, 0]], H = A.map(([u, v]) => h(u, v));
  const px = clamp((H[0] + H[1] + H[2] - H[3] - H[4] - H[5]) / 3 / (w * 1.37), -0.35, 0.35), rz = clamp((H[2] + H[5] + H[7] - H[0] - H[3] - H[6]) / (w * 5), -0.35, 0.35), k = E.OBJ[S.tool].fly ? 0 : 1, m = H.reduce((a, b) => a + b, 0) / 9; let up = 0; A.forEach(([u, v], i) => { up = Math.max(up, H[i] - m - (rz * u + px * v) * k); });
  const jump = P.tg !== gz; P.tg = gz; P.ty = m + up * 0.75 + (Math.hypot(P.x, P.z) < w + 6 ? 3 : 0); if (jump) P.y = P.ty; P.px = lerp(P.px || 0, -Math.atan(px) * k, 0.12); P.pz = lerp(P.pz || 0, Math.atan(rz) * k, 0.12);
}
// Grand coup d'aspiration de la soucoupe et du vaisseau-mère
const vac = { t: 0, cd: 0, r: 0, n: 0 }, canVac = () => toolIs(11) || toolIs(14);
function vacuum() { if (vac.cd > 0 || vac.t > 0) { A.play('no'); return; } if (room() <= 0.01) { A.play('full'); hint('Bac plein : vends avant d’aspirer', 3); return; } vac.t = 2.6; vac.cd = 8; A.play('vac'); view.bump = 0.3; }
function stepVac(dt, hw) {
  vac.t -= dt; const k = clamp(1 - vac.t / 2.6, 0, 1); vac.r = hw * (0.9 + 1.1 * k * k * (3 - 2 * k)) + 3 * k; if (++vac.n % 2 && room() > 0) { const got = ground.ring(P.x, P.z, vac.r, take); if (got) { S.bag = Math.min(E.bagCap(S), S.bag + got); S.area += got; dirty = true; } }
  const c = E.cap(S); let n = 0; for (const o of [...around.loot]) if (o.k >= 1 && o.w <= c && Math.hypot(o.x - P.x, o.z - P.z) < vac.r + o.s * 0.4) { grab(o); if (++n > 3) break; }
  for (let i = 0; i < 6; i++) { const a = rnd(6.28), d = vac.r * rnd(0.6, 1), x = P.x + Math.sin(a) * d, z = P.z + Math.cos(a) * d, v = 6 + d * 0.5; clod(x, ground.height(x, z) + 0.2, z, Math.cos(a) * v, rnd(2, 6), -Math.sin(a) * v, rnd(0.08, 0.2) * (1 + hw * 0.12), 0, rnd(0.1, 0.4)); if (i < 2) puff(x, ground.height(x, z) + 0.5, z, Math.cos(a) * v * 0.6, 2 + gz * 3, -Math.sin(a) * v * 0.6, 1.4 + hw * 0.2, 0.9, dustC, 0.25); }
}
const vortex = () => { if (!canVac() || state !== 'play') return null; const h = (P.fly || 0) * toolW, a = vac.t > 0 ? 1 : 0; if (!a && sweepAmt < 0.08) return null; return { x: P.x, y: P.y - (a ? 1.5 * toolW : 0), z: P.z, r: a ? vac.r : E.width(S) * 0.4, h: h + (a ? 1.5 * toolW : 0) }; };
function land() {
  const q = E.stomp(E.lv(S, 'semelles')) * (E.OBJ[S.tool].ride ? 1.4 : 1); A.play('land'); view.bump = 0.25; const out = Math.hypot(P.x, P.z) > PAD;
  if (out) for (let i = 0; i < 9; i++) { const a = i * 0.7; puff(P.x + Math.sin(a) * 0.4, P.y + 0.15, P.z + Math.cos(a) * 0.4, Math.sin(a) * 2.6, 0.5, Math.cos(a) * 2.6, 0.9 + q * 0.2, 0.6, dustC, 0.28); }
  if (q && room() > 0 && out) { const got = ground.ring(P.x, P.z, q, take); if (got) { S.bag = Math.min(E.bagCap(S), S.bag + got); S.area += got; dirty = true; for (let i = 0; i < 40; i++) { const a = rnd(6.28), d = rnd(q); clod(P.x + Math.sin(a) * d, P.y + 0.1, P.z + Math.cos(a) * d, Math.sin(a) * 3.5, rnd(1.5, 4), Math.cos(a) * 3.5, rnd(0.07, 0.17)); } if (room() <= 0.01) A.play('full'); } }
}

// ===== Affichage 3D =========================================================
let time = 0;
function draw(dt) {
  time += dt; const t = E.OBJ[S.tool], m = t.m, run = clamp(P.v / 4, 0, 1), ph = P.ph * 2.6;
  rig.position.set(P.x, P.y, P.z); rig.rotation.set(0, P.a, 0); { const e = 0.9; if (t.ride && !P.air) { const f = ground.height(P.x + Math.sin(P.a) * e, P.z + Math.cos(P.a) * e) - ground.height(P.x - Math.sin(P.a) * e, P.z - Math.cos(P.a) * e); rig.rotation.x = -Math.atan2(f, 2 * e) * 0.7; } rig.rotation.z = P.lean; } P.fly = lerp(P.fly || 0, t.fly ? (gz ? 5.6 + Math.sin(time * 1.2) * 0.25 : 1.15 + Math.sin(time * 2.2) * 0.12) * (1 + (vac.t > 0 ? 0.35 : 0)) : 0, 1 - Math.exp(-dt * 5)); rig.position.y += P.fly * (m === 11 || gz ? toolW : 1); if (gz) rig.rotation.set(P.px || 0, P.a, (P.pz || 0) + P.lean * 0.4);
  const ride = m === 6, surf = m === 12, a = astro; a.g.position.set(0, ride ? 0.48 : surf ? 0.56 * toolW : m === 11 ? 0.72 * toolW : Math.abs(Math.sin(ph)) * 0.1 * run, ride ? -0.42 : surf ? -0.45 * toolW : 0); a.g.rotation.y = surf ? 0.9 : 0; a.g.scale.setScalar(m === 11 ? Math.min(1, toolW) * 0.92 : 1); if (gz) { a.g.position.set(...tool.seat); a.g.scale.setScalar(1.25 * toolW ** 0.8); } a.body.rotation.x = ride ? 0.32 : (P.air ? 0.1 : run * 0.16 + (m < 2 ? 0.14 : 0)); a.head.rotation.x = -a.body.rotation.x * 0.7;
  a.legs.forEach((l, i) => { l.rotation.x = ride ? -1.35 : t.fly || gz ? 0 : P.air ? (i ? -0.7 : 0.35) : Math.sin(ph + i * Math.PI) * 0.75 * run; l.rotation.z = ride || surf ? (i ? 0.25 : -0.25) : 0; });
  const osc = m < 4 ? Math.sin(time * (m < 2 ? 17 : 9)) * run * (P.air ? 0 : 1) : 0; tool.head.position.x = m < 2 ? osc * 0.17 : 0; tool.head.position.z = m === 2 || m === 3 ? osc * 0.12 : 0; tool.head.position.y = P.air && !t.ride ? 0.25 : 0;
  if (tool.hands) a.arms.forEach((m, i) => { const h = tool.hands, x = h[i ? 0 : 3] + tool.head.position.x * 0.5, y = h[i ? 1 : 4] - a.g.position.y + tool.head.position.y, z = h[i ? 2 : 5] - a.g.position.z + tool.head.position.z; a.body.updateMatrix(); _a.set(x, y, z).applyMatrix4(_m.copy(a.body.matrix).invert()).sub(m.position); const L = _a.length(); m.quaternion.setFromUnitVectors(_b.set(0, -1, 0), _a.multiplyScalar(1 / L)); m.scale.y = clamp(L / 0.54, 0.75, 1.3); }); else if (t.fly || gz) a.arms.forEach((q, i) => { q.quaternion.setFromEuler(_e.set(0, 0, (i ? 1 : -1) * (surf ? 1.1 + Math.sin(time * 3 + i) * 0.12 : 0.25))); q.scale.y = 1; }); station.ring.material.color.setScalar(0.8 + Math.sin(time * 4) * 0.2);
  for (const s of tool.spin) s.rotation[s.userData.ax] += s.userData.v * dt * (s.userData.v > 0 && s.userData.v < 14 ? 0.15 + run : run * 1.2);
  // base et machines
  const f = collector.fan; f.userData.v = lerp(f.userData.v || 1.5, 1.5, dt * 1.5); f.rotation.y += f.userData.v * dt; const busy = items.length ? 1 : 0.15;
  if (belt.visible) beltTex.offset.x -= 3 * 22 / 17.5 * dt * (items.length ? 1 : 0.25);
  machines.forEach((m, i) => { if (!m) return; if (m.pop < 1) { m.pop = Math.min(1, m.pop + dt * 1.8); const k = m.pop - 1; m.g.scale.setScalar(Math.max(0.01, 1 + 2.7 * k * k * k + 1.7 * k * k)); } for (const c of m.m.children) { const u = c.userData; if (u.v) c.rotation.z += u.v * dt * busy; if (u.v2) { c.rotation.y += u.v2 * dt * (0.3 + busy); } if (u.press) c.position.y = 1.72 + Math.abs(Math.sin(time * 4)) * 0.55 * busy; if (u.sway) c.rotation.y = Math.sin(time * 2.2) * 0.7 * busy; } if (i === 1 && G.t > 1 && Math.random() < dt * 3) puff(m.g.position.x + 0.2, 4, M.BELT.z, 0.1, 0.8, 0, 0.7, 1.4, CONF[3], 0.16); });
  goodsB.forEach(b => b.begin()); for (const o of items) { if (o.y > 45) continue; const pin = o.y > 0; goodsB[o.s].add(mat(pin ? M.BELT.x1 + 0.4 : o.x, M.BELT.y + 0.26 + o.y, M.BELT.z, pin ? o.y : 0.4, 1 + o.w * 0.5)); } goodsB.forEach(b => b.end());
  clodB.begin(); for (const c of clods) clodB.add(mat(c.x, c.y, c.z, c.a, c.s, c.a * 0.7)); clodB.end();
  drawLoot(); fleet.draw(dt); autos.draw();
  relayB.begin(); relayG.begin(); for (const o of around.relays) { o.k = Math.min(1, o.k + dt * 1.6); const q = o.k - 1, m = mat(o.x, o.y - 0.17 - curve(Math.hypot(o.x - P.x, o.z - P.z)), o.z, 0, (o.s || 1) * Math.max(0.01, 1 + 2.7 * q * q * q + 1.7 * q * q)); relayB.add(m); relayG.add(m); } relayB.end(); relayG.end();
  wreckB.forEach(b => b.begin()); pillars.begin(); for (const w of around.wrecks) if (!w.got) { const y = w.y - curve(Math.hypot(w.x - P.x, w.z - P.z)); wreckB[w.kind].add(mat(w.x, y - 0.12, w.z, w.a)); pillars.add(mat(w.x, y, w.z, 0, 1 + Math.sin(time * 3 + w.a) * 0.15)); } wreckB.forEach(b => b.end()); pillars.end(); { const d = Math.hypot(P.x, P.z); base.position.y = -curve(d); base.visible = d < 330; }
  shipB.begin(); for (const s of ships) { const k = s.t; shipB.add(mat(lerp(s.x, s.o.x, k), lerp(s.y, s.o.y, k) + Math.sin(k * Math.PI) * (4 + s.d * 0.12), lerp(s.z, s.o.z, k), k * 9, 1.3, k * 7)); } shipB.end(); drawBots(dt);
  // flèche : vers le collecteur, ou vers la dernière poussière
  if ((nearT -= dt) < 0) { nearT = 0.4; const s = ground.isDone(...cur) ? null : ground.sector(...cur); target = state !== 'play' ? null : room() <= 0.01 && beamWait() ? nearestShop(P.x, P.z) : s && 1 - s.left / s.total > 0.8 && ground.dust(tip.x, tip.z) < 0.4 ? ground.nearest(cur[0], cur[1], P.x, P.z, 0.12) : null; ground.u.uSec.value.set(cur[0] * E.SEC, cur[1] * E.SEC, E.SEC / 2, s && !gz ? 1 : 0); }
  arrow.visible = !!target && !gz && state === 'play' && Math.hypot(P.x - target.x, P.z - target.z) > 4; if (arrow.visible) { const an = Math.atan2(target.x - P.x, target.z - P.z), q = 1.7 + (t.r || 0) * 1.6 + Math.sin(time * 6) * 0.12; arrow.position.set(P.x + Math.sin(an) * q, P.y + 0.5, P.z + Math.cos(an) * q); arrow.rotation.y = an; arrow.scale.setScalar(1 + (t.r || 0) * 0.6); }
  drawCam(dt); ground.u.uTime.value = time; if (++frameN % 5 === 0) ground.flush();
}
const beamWait = () => !E.lv(S, 'rayon') || beam.cd > 1.5; let frameN = 0;
function drawCam(dt) {
  const t = E.OBJ[S.tool], port = cam.aspect < 1; view.bump = lerp(view.bump || 0, 0, 1 - Math.exp(-dt * 8)); const title = state === 'title';
  if (fp && !title) { const y = P.y + 1.72 + Math.abs(Math.sin(P.ph * 2.6)) * 0.05 - view.bump, pt = clamp(view.pitch - 0.02, -0.3, 1.1); cam.position.set(P.x + Math.sin(P.a) * 0.12, y, P.z + Math.cos(P.a) * 0.12); _a.set(P.x + Math.sin(view.yaw) * Math.cos(pt) * 5, y - Math.sin(pt) * 5, P.z + Math.cos(view.yaw) * Math.cos(pt) * 5); setFov(port ? 78 : 64); }
  else {
    view.near = lerp(view.near, Math.hypot(P.x, P.z) < 11 ? 1 : 0, 1 - Math.exp(-dt * 2)); // vue plus haute près de la base, pour voir par-dessus les machines
    view.dist = lerp(view.dist, title ? 5.2 : t.cam * view.zoom * (port ? 1 : 0.86), 1 - Math.exp(-dt * 2.5)); const d = view.dist, far = !title && gz ? clamp(gz * 32 * 3.6 + 120, 372, 1500) : 372, bk = !title && gz ? 1 + Math.max(0, gz - 1) * 0.32 : 1; view.far = lerp(view.far || 372, far, 1 - Math.exp(-dt * 2.5)); if (Math.abs(view.far - far) < 1) view.far = far; ground.view(view.far, lerp(bend.k, bk, 1 - Math.exp(-dt * 2.5))); { const n = clamp(d * 0.012, 0.25, 12), f = Math.max(1200, d + view.far * 1.6); if (Math.abs(cam.near - n) > n * 0.05 || Math.abs(cam.far - f) > 40) { cam.near = n; cam.far = f; cam.updateProjectionMatrix(); } } const pt = title ? 0.05 : clamp(view.pitch + view.near * (gz ? 0 : 0.24) + (gz ? (t.fly ? 0.2 : 0.36) : 0), 0.08, 1.25), yaw = title ? 2.75 + Math.sin(time * 0.2) * 0.12 : view.yaw, x = P.x - Math.sin(yaw) * Math.cos(pt) * d, z = P.z - Math.cos(yaw) * Math.cos(pt) * d;
    const y = Math.max(P.y + 1.3 + Math.sin(pt) * d, ground.height(x, z) + 0.7); cam.position.set(x, y - view.bump, z); const ah = title ? 0 : d * (gz ? 0.26 : 0.16); _a.set(P.x + Math.sin(yaw) * ah, P.y + (title ? 1.75 : 1.3 + d * 0.06), P.z + Math.cos(yaw) * ah); setFov(port ? 62 : 50);
  }
  cam.lookAt(_a); { const wx = wall.position.x, wz = wall.position.z, ax = cam.position.x - P.x, az = cam.position.z - P.z, u = clamp(((wx - P.x) * ax + (wz - P.z) * az) / (ax * ax + az * az || 1), 0, 1); wall.visible = fp || u === 0 || Math.hypot(P.x + ax * u - wx, P.z + az * u - wz) > 2; } // le mur s'efface s'il cache l'astronaute
  stars.position.copy(cam.position); const q = Math.max(11, t.cam * 1.25) * (Q.post ? 1.35 : 1), ax = P.x + Math.sin(view.yaw) * q * 0.35, az = P.z + Math.cos(view.yaw) * q * 0.35, sc = sun.shadow.camera, tx = q * 2 / (Q.sh || 1024) * 4, sx = Math.round(ax / tx) * tx, sz = Math.round(az / tx) * tx;
  if (sc.right !== q) { Object.assign(sc, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 130 + (gz ? q * 3 : 0) }); sun.shadow.normalBias = gz ? 0.035 * q / 30 : 0.035; sc.updateProjectionMatrix(); } sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(sunDir, 60 + (gz ? q * 1.5 : 0));
}
function setFov(f) { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }

// ===== Tableau de bord ======================================================
let shown = 0, hudT = 0, mapT = 0, tip2 = '', tipT = 0; const mapX = $('map').getContext('2d'), mapI = mapX.createImageData(112, 112), text = {};
const put = (id, v) => { if (text[id] !== v) { text[id] = v; $(id).textContent = v; } };
function hint(t, s) { tip2 = t; tipT = s; }
function goal() {
  if (tipT > 0) return [tip2]; if (state !== 'play' || banT > 0) return ['']; const full = room() <= 0.01, s = ground.isDone(...cur) ? null : ground.sector(...cur);
  if (full && beamWait()) return ['Bac plein ! Suis la flèche pour vendre', 1]; if (!(S.tuto & 1)) return ['Avance dans la poussière, ça frotte tout seul']; if (!(S.tuto & 2) && S.bag > E.bagCap(S) * 0.5) return ['Remplis ton bac, puis vends au collecteur'];
  if (S.best === 0 && S.money >= E.OBJ[1].cost) return ['Ouvre « Objets » : ta première vraie brosse !']; if (S.best >= 1 && !(S.tuto & 4)) return ['Essaie de sauter : ici tu pèses 6 fois moins']; if (fleet.tow) return ['Marche jusqu’à la base, le tapis se déroule derrière toi']; if (S.best >= 1 && !(S.tuto & 128) && upsReady() > 0) return ['Va à la station de la base : tu peux payer une amélioration']; if (S.best >= 1 && !(S.tuto & 64)) return ['Passe sur les petits objets : tu les ramasses s’ils sont assez légers'];
  if (fleet.left() > 0 && !fleet.docks.length) return [Math.hypot(P.x, P.z) > 14 ? 'Appuie sur « Poser un robot » : il nettoiera ce secteur tout seul' : 'Éloigne-toi de la base, puis « Poser un robot »']; if (fleet.docks.length && !(S.tuto & 32) && fleet.docks.some(d => d.m > 60)) return ['Relie la station de ton robot : « Tirer le tapis », puis marche jusqu’à la base'];
  if (S.done && !(S.tuto & 8)) return ['Va où tu veux : plus c’est loin, plus la poussière est riche']; if (S.done > 1 && !(S.tuto & 16)) return ['Touche la petite carte pour te téléporter']; if (canVac() && !(S.tuto & 256)) return ['Appuie sur « Aspirer » : la soucoupe avale tout autour d’elle']; if (!gz && s && 1 - s.left / s.total > 0.8) return ['Presque nickel : finis ce secteur']; return [''];
}
function hud(dt) {
  tipT -= dt; if (banT > 0 && (banT -= dt) <= 0) $('ban').classList.remove('on'); const d = S.money - shown; if (Math.abs(d) > 0.5) shown += d * Math.min(1, dt * 9); else shown = S.money; if ((hudT -= dt) > 0) return; hudT = 0.08; put('money', E.fmt(shown + 0.01));
  const cap = E.bagCap(S), full = S.bag >= cap - 0.01, k = S.bag / cap; $('fill').style.transform = `scaleY(${k.toFixed(3)})`; $('bag').classList.toggle('full', full); put('kg', E.kg(S.bagV)); put('tk', E.kg(S.mass)); { const q = E.progress(S); put('tp2', pct2(q)); $('tbar').style.transform = `scaleX(${Math.max(0.004, q).toFixed(4)})`; if (q >= 1 && !S.won) { S.won = 1; banner('100 % !', 'Tu as ramassé tout ce qui existe, et même le reste. Tu peux continuer'); } } if (S.done && Math.max(Math.abs(cur[0]), Math.abs(cur[1])) > 1) S.tuto |= 8; const cd = E.lv(S, 'rayon') ? (beam.cd > 0 ? `Rayon dans ${Math.ceil(beam.cd)} s` : 'Rayon prêt') : ''; put('beam', cd); put('cap', `Soulève ${E.kg(E.cap(S))}`); put('tn', E.OBJ[S.tool].n);
  const p = clamp(ground.pct(...cur) / 0.96, 0, 1); put('zn', E.region(P.x, P.z)); put('zs', p >= 1 ? 'Secteur nickel' : `Poussière x${dec(E.rich(Math.max(Math.abs(cur[0]), Math.abs(cur[1]))))}`); $('zbar').style.transform = `scaleX(${p.toFixed(3)})`; put('zp', `${Math.min(100, Math.floor(p * 100))} %`); const [g, w] = goal(); if (text.goal !== g) { text.goal = g; if (g) $('goal').textContent = g; $('goal').style.opacity = g ? 1 : 0; } $('goal').classList.toggle('warn', !!w);
  if (dirty) { dirty = false; const n = affordable(); put('badge', n ? String(n) : ''); }
  drawActs(); if ((mapT -= 0.08) < 0) { mapT = 0.24; drawMini(); }
}
const pct2 = q => (q >= 1 ? '100 %' : `${(Math.floor(q * 10000) / 100).toFixed(2).replace('.', ',')} %`);
// Boutons qui dépendent de l'endroit : station, robot à poser, tapis à tirer
let acts = [], actKey = ''; const atStation = () => Math.hypot(P.x, P.z) < 7.5 + rad() || around.relays.some(o => Math.hypot(o.x - P.x, o.z - P.z) < 3.4 + rad());
function drawActs() { acts = state !== 'play' || paused ? [] : [...(canVac() ? [['Aspirer', () => { S.tuto |= 256; vacuum(); }, Math.max(0, Math.ceil(vac.cd))]] : []), ...(atStation() && !fleet.tow ? [['Améliorations', () => { if (tab === 'objets') tab = 'combi'; panel('store', true); }, upsReady()]] : []), ...fleet.actions()].slice(0, 3); const k = acts.map(a => a[0] + (a[2] || '')).join('|'); if (k === actKey) return; actKey = k; $('ctx').replaceChildren(...acts.map(([t, f, n], i) => { const b = document.createElement('button'); b.textContent = t; if (n) b.append(Object.assign(document.createElement('i'), { textContent: n })); const h = document.createElement('kbd'); h.textContent = 'EFG'[i]; b.prepend(h); b.onclick = () => { A.unlock(); f(); actKey = ''; }; return b; })); }
function drawMini() { // les 112 m autour du joueur
  const px = mapI.data, d = ground.ctex.image.data, f = ground.far.tex.image.data, mk = gz ? Math.min(6, Math.ceil(gz) + 1) : 1, X = Math.round(P.x) - 56 * mk, Z = Math.round(P.z) - 56 * mk;
  for (let j = 0; j < 112; j++) for (let i = 0; i < 112; i++) { const x = X + i * mk, z = Z + j * mk, o = (j * 112 + i) * 4, c = (((z >> 2) & 255) * 256 + ((x >> 2) & 255)) * 4, q = (gz ? f[c + 3] : d[(z & 127) * 128 + (x & 127)]) / 255, e = ((x + 16) & 31) < mk || ((z + 16) & 31) < mk ? 0.82 : 1; for (let k = 0; k < 3; k++) px[o + k] = (250 * (1 - q) + (40 + f[c + k] * 0.62) * q) * e; px[o + 3] = 255; }
  mapX.putImageData(mapI, 0, 0); const dot = (x, z, r, c, stick) => { let a = (x - P.x) / mk, b = (z - P.z) / mk; const m = Math.hypot(a, b); if (m > 50) { if (!stick) return; a *= 49 / m; b *= 49 / m; } mapX.fillStyle = c; mapX.beginPath(); mapX.arc(56 + a, 56 + b, r, 0, 7); mapX.fill(); };
  for (const o of around.relays) dot(o.x, o.z, 3, '#17a583'); for (const w of around.wrecks) if (!w.got) dot(w.x, w.z, 4.5, '#ffb300'); mapX.lineWidth = 2.5; mapX.strokeStyle = '#ff5a48'; for (const d of fleet.docks) { if (d.p.length) { mapX.beginPath(); mapX.moveTo(56 + (d.x - P.x) / mk, 56 + (d.z - P.z) / mk); for (const [a, b] of d.p) mapX.lineTo(56 + (a - P.x) / mk, 56 + (b - P.z) / mk); mapX.stroke(); } dot(d.x, d.z, 3.6, '#171929'); dot(d.bot.x, d.bot.z, 2.8, '#2f6bff'); } for (const b of bots) dot(b.x, b.z, 2.6, '#0d7f64'); for (const u of autos.list) dot(u.x, u.z, 3, '#8a3ffc'); dot(0, 0, 6, '#ff5a48', 1); marker(mapX, 56, 56, 1);
}
function marker(x, a, b, k) { x.save(); x.translate(a, b); x.rotate(-P.a + Math.PI); for (const [c, t, w, h] of [['#171929', 11, 8, 8], ['#ffd34d', 7, 5, 5.5]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, -t * k); x.lineTo(w * k, h * k); x.lineTo(-w * k, h * k); x.fill(); } x.restore(); }
$('kg').after(Object.assign(document.createElement('div'), { id: 'cap', style: 'font-size:14px' }));

// ===== Boutique =============================================================
const lvl = u => E.lv(S, u.id), price = u => E.cost(u, lvl(u)), open = u => (!u.max || lvl(u) < u.max) && (!u.need || S.best >= u.need);
const upsReady = () => E.UPS.reduce((a, u) => a + (open(u) && price(u) <= S.money), 0) + E.MACHINES.reduce((a, m, i) => a + ((i === 0 || !!S.mach[E.MACHINES[i - 1].id]) && (S.mach[m.id] || 0) < E.MLV && E.machCost(m, S.mach[m.id] || 0) <= S.money), 0);
const affordable = () => (E.OBJ[S.best + 1]?.cost <= S.money ? 1 : 0);
const thumbs = {}; let studio;
function thumb(id, make) { // photo d'un modèle 3D pour la boutique
  if (thumbs[id]) return thumbs[id]; const n = 176;
  if (!studio) { const s = new T.Scene(); s.add(new T.HemisphereLight(0xdfe6ff, 0x5a5f80, 1.6)); const l = new T.DirectionalLight(0xffffff, 2.8); l.position.set(3, 5, 4); s.add(l); studio = { s, c: new T.PerspectiveCamera(26, 1, 0.1, 200), rt: new T.WebGLRenderTarget(n, n, { samples: 4 }), px: new Uint8Array(n * n * 4) }; }
  const o = make(), { s, c, rt, px } = studio; s.add(o); o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), ce = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2; c.position.copy(ce).add(new T.Vector3(0.75, 0.6, 1).normalize().multiplyScalar(r / Math.sin(0.227) * 0.86)); c.lookAt(ce);
  const cc = new T.Color(); R.getClearColor(cc); const sa = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0x3a4066, 1); R.clear(); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, n, n, px); R.setRenderTarget(null); R.setClearColor(cc, 1); R.shadowMap.autoUpdate = sa; s.remove(o); o.traverse(m => m.geometry?.dispose());
  const e = document.createElement('canvas'); e.width = e.height = n; const x = e.getContext('2d'), im = x.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n * 4; i++) im.data[(n - 1 - j) * n * 4 + i] = i % 4 === 3 ? 255 : 255 * (px[j * n * 4 + i] / 255) ** (1 / 2.2); x.putImageData(im, 0, 0); return (thumbs[id] = e.toDataURL('image/jpeg', 0.86));
}
const spiderModel = () => { const g = new T.Group(); g.add(new T.Mesh(M.spiderBody(), M.mats.main), new T.Mesh(M.spiderEyes(), M.mats.glow)); g.children.forEach(c => { c.position.y = 0.95; }); const seg = M.spiderSeg(), foot = M.spiderFoot(); for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * 6.283, h = [Math.sin(a), Math.cos(a)]; let p = new T.Vector3(h[0] * 0.6, 0.95, h[1] * 0.6); for (let s = 1; s <= 7; s++) { const t = s / 7, u = 1 - t, q = 0.6 * u * u + 1.1 * 2 * u * t + 1.45 * t * t, y = 0.95 * u * u + 2.6 * 2 * u * t + 0.36 * t * t, n = new T.Vector3(h[0] * q, y, h[1] * q), d = n.clone().sub(p), m = new T.Mesh(seg, M.mats.main); m.position.copy(p).add(n).multiplyScalar(0.5); m.scale.y = d.length() * 1.12; m.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(m); p = n; } const f = new T.Mesh(foot, M.mats.main); f.position.set(h[0] * 1.45, 0, h[1] * 1.45); g.add(f); } return g; };
const ICON = { aimant: '<path d="M12 8v18a12 12 0 0 0 24 0V8M12 16h8M28 16h8M20 8v18a4 4 0 0 0 8 0V8"/>', rbac: '<path d="M10 14h28v26H10zM10 24h28M18 14V8h12v6"/>', dvit: '<path d="M24 24L10 10M24 24l14-14M24 24L10 38M24 24l14 14M4 10h12M32 10h12M4 38h12M32 38h12"/>', drone: '<path d="M17 19h14v10H17zM17 19l-7-7M31 19l7-7M17 29l-7 7M31 29l7 7M4 12h12M32 12h12M4 36h12M32 36h12"/>', jet: '<path d="M16 8h16v22H16zM16 14h-6v14h6M32 14h6v14h-6M19 34l-3 8M29 34l3 8M24 34v9"/>', radar: '<path d="M24 40V24M24 24L36 12M8 24a16 16 0 0 1 16-16M15 24a9 9 0 0 1 9-9M16 40h16"/>', bac: '<path d="M14 18h20l-2 22H16zM18 18v-5h12v5M19 27h10"/>', poils: '<path d="M8 20h32v-8H8zM12 20v16M20 20v16M28 20v16M36 20v16"/>', bottes: '<path d="M16 8v20h20v8H12V8zM14 40h22"/>', semelles: '<path d="M24 6v18M16 17l8 8 8-8M6 36c6-6 30-6 36 0M12 42c5-4 19-4 24 0"/>', rayon: '<path d="M16 6l-6 32h28L32 6M24 32V14M18 20l6-6 6 6"/>', recherche: '<path d="M20 8v12L9 38h30L28 20V8M17 8h14M15 30h18"/>', rvit: '<path d="M8 14h16M4 24h16M8 34h16M26 12l12 12-12 12"/>', rlarg: '<path d="M24 10v20M8 30h32v8H8zM10 20l-6 4M38 20l6 4"/>' };
let tab = 'objets'; const list = $('list');
function row({ img, svg, name, desc, stat, btn, dis, on, act, hid }) {
  const e = document.createElement('div'); e.className = 'it' + (hid ? ' hid' : ''); let i; if (img) { i = new Image(); i.alt = ''; i.src = img; } else { i = document.createElement('div'); i.className = 'ic'; if (svg) i.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`; else i.textContent = '?'; }
  const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), m = document.createElement('em'); b.textContent = name; s.textContent = desc; d.append(b, s); if (stat) { m.textContent = stat; const s2 = document.createElement('small'); s2.append(m); d.append(s2); }
  e.append(i, d); if (btn) { const k = document.createElement('button'); k.textContent = btn; k.disabled = !!dis; if (on) k.className = 'on'; if (act) k.onclick = act; e.append(k); } else e.append(document.createElement('span')); return e;
}
const note = (t, c = '') => Object.assign(document.createElement('p'), { className: 'note ' + c, textContent: t }), pairModel = ([a, b]) => { const g = new T.Group(); if (a) g.add(new T.Mesh(a, M.mats.main)); if (b) g.add(new T.Mesh(b, M.mats.glow)); return g; }, puckModel = () => pairModel(puck());
const AUTOS = { moiss: harvester, cyclone: turbine, sat: satellite }, objThumb = i => { const o = E.OBJ[i]; if (o.kind === 'robot') return thumb('puck', puckModel); if (o.kind === 'drone') return thumb('drone', () => pairModel(drone())); return thumb('o' + i, () => { const g = new T.Group(); g.add(makeAny(o.m, 1, o.pal).g); if (o.m === 6) { const a = M.makeAstro(); a.g.position.set(0, 0.48, -0.42); a.legs.forEach(l => { l.rotation.x = -1.35; }); a.arms.forEach(l => { l.rotation.x = -1.2; }); g.add(a.g); } return g; }); };
function pay(c, f) { if (S.money < c) { A.play('no'); return; } S.money -= c; shown = S.money; f(); A.play('buy'); dirty = true; save(false); drawShop(); }
const dec = v => v.toFixed(1).replace('.', ',');
function drawShop() {
  document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); const y = list.scrollTop, L = [];
  const here = tab === 'objets' || atStation(); if (!here) L.push(note('Ces améliorations se paient à la station de la base, ou au relais d’un secteur propre.', 'far'));
  if (tab === 'objets') {
    const h = document.createElement('div'); h.className = 'tot'; h.innerHTML = `<b></b><span></span><div><i></i></div><small></small>`; h.children[0].textContent = pct2(E.progress(S)); h.children[1].textContent = `${E.full(S.mass)} g ramassés, ${S.loot} objets`; h.querySelector('i').style.width = Math.max(0.4, E.progress(S) * 100) + '%'; h.children[3].textContent = `Objectif : ${E.full(E.GOAL)} g. La barre compte les zéros : chaque zéro de plus la fait avancer d’autant.`; L.push(h);
    const card = i => { const o = E.OBJ[i], hold = o.w, own = i <= S.best, next = i === S.best + 1; return row({ img: own || next ? objThumb(i) : 0, hid: !own && !next, name: own || next ? o.n : '???', desc: own || next ? o.d : `Objet ${i + 1} sur ${E.OBJ.length}`, stat: [own ? '' : `Soulève ${E.kg(E.CAP[i])}`, hold ? (o.size ? `${dec(o.w / E.SEC * E.wide(S, o)).replace(',0', '')} secteur${o.w / E.SEC * E.wide(S, o) >= 2 ? 's' : ''} de large` : `${dec(o.w * E.wide(S, o))} m de large`) : ''].filter(Boolean).join(', '), btn: own ? (i === S.tool ? 'En main' : 'Prendre') : next ? E.fmt(o.cost) : '', on: own, dis: own ? i === S.tool : S.money < o.cost, act: () => (own ? (S.tool = i, equip(), A.play('tick', 3), save(false), drawShop()) : pay(o.cost, () => { S.best = i; if (hold && !(gz && !o.size)) S.tool = i; levelUp(); })) }); };
    for (let i = S.best + 1; i < Math.min(E.OBJ.length, S.best + 4); i++) L.push(card(i)); const mine = []; for (let i = S.best; i >= 0 && mine.length < 14; i--) if (E.OBJ[i].w) mine.push(card(i)); L.push(note(`Objet ${S.best + 1} sur ${E.OBJ.length}. ${fleet.docks.length + fleet.left() ? `${E.stock(S)} robot${E.stock(S) > 1 ? 's' : ''} aspirateur${E.stock(S) > 1 ? 's' : ''}. ` : ''}${E.drones(S) ? `${E.drones(S)} drone${E.drones(S) > 1 ? 's' : ''}. ` : ''}Tes outils et engins\u00a0:`), ...mine);
  }
  else if (tab === 'usine') { L.push(note(`Chaque capsule vendue passe ensuite sur le tapis et rapporte ${E.factory(S) ? `encore ${Math.round(E.factory(S) * 100)}\u00a0% de sa valeur.` : 'une 2e fois. Il te faut une première machine.'}`)); E.MACHINES.forEach((m, i) => { const l = S.mach[m.id] || 0, ok = i === 0 || S.mach[E.MACHINES[i - 1].id], c = E.machCost(m, l); if (!ok && i > 1 && !S.mach[E.MACHINES[i - 2].id]) { L.push(row({ name: '???', desc: 'Prochaine étape de la chaîne', hid: 1 })); return; } L.push(row({ img: thumb('m' + i, () => { const g = M.makeMachine(i).g; g.position.set(0, 0, 0); return g; }), name: m.n + (l ? `, niveau\u00a0${l}` : ''), desc: m.d, stat: `+${Math.round(m.m * 100)}\u00a0% de valeur`, btn: l >= E.MLV ? 'Max' : E.fmt(c), dis: !here || !ok || l >= E.MLV || S.money < c, act: () => pay(c, () => { S.mach[m.id] = l + 1; placeMachines(true); }) })); }); }
  else for (const u of E.UPS.filter(u => u.tab === tab)) { const l = lvl(u), full = u.max && l >= u.max, c = price(u); L.push(row({ img: u.id === 'robot' ? thumb('bot', spiderModel) : u.id === 'aspi' ? thumb('puck', puckModel) : AUTOS[u.id] ? thumb(u.id, () => pairModel(AUTOS[u.id]())) : 0, svg: ICON[u.id], name: u.n + (l ? `, niveau\u00a0${l}` : ''), desc: u.need && S.best < u.need ? 'Il te faut d’abord un drone' : u.t(full ? l : l + 1), btn: full ? 'Max' : E.fmt(c), dis: !here || full || !open(u) || S.money < c, act: () => pay(c, () => { S.up[u.id] = l + 1; S.tuto |= 128; equip(); addBots(); if (u.id === 'aspi') hint('Éloigne-toi de la base et appuie sur « Poser un robot »', 6); }) })); }
  list.replaceChildren(...L); list.scrollTop = y;
}
document.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { tab = b.dataset.t; list.scrollTop = 0; drawShop(); }; });
let paused = false; function panel(id, o) { paused = o; if (o && document.pointerLockElement) document.exitPointerLock(); release(); $(id).classList.toggle('show', o); A.sweep(0, 0, 0); if (o && id === 'store') drawShop(); }
for (const k of ['shop', 'tot']) $(k).onclick = () => { A.unlock(); if (state === 'play') { tab = 'objets'; panel('store', true); } }; $('gear').onclick = () => { A.unlock(); panel('set', true); };
for (const id of ['store', 'set', 'atlas']) $(id).onclick = e => { if (e.target === $(id) || e.target.dataset.close !== undefined) panel(id, false); };
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); A.unlock(); try { $('jump').setPointerCapture(e.pointerId); } catch {} input.jump = 1; jump(); }); for (const n of ['pointerup', 'pointercancel']) $('jump').addEventListener(n, () => { input.jump = 0; });

// ===== Grande carte =========================================================
const at = { x: 0, z: 0, s: 46, sel: null }, chart = $('bigmap'); let drag = null;
function drawAtlas() {
  const b = chart.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); chart.width = b.width * k; chart.height = b.height * k; const x = chart.getContext('2d'); x.scale(k, k); const w = b.width, h = b.height, q = at.s, X = v => w / 2 + (v - at.x) * q, Y = v => h / 2 + (v - at.z) * q, c = [0, 0, 0], rad = 2 + E.lv(S, 'radar') * 2, box = (i, j, n, g) => { x.beginPath(); x.roundRect(X(i) - q / 2 + g, Y(j) - q / 2 + g, q * n - 2 * g, q * n - 2 * g, 7); };
  for (let j = Math.floor(at.z - h / q / 2 + 0.5); j <= at.z + h / q / 2 + 0.5; j++) for (let i = Math.floor(at.x - w / q / 2 + 0.5); i <= at.x + w / q / 2 + 0.5; i++) {
    E.look(i * E.SEC, j * E.SEC, c); const d = ground.isDone(i, j), g = ground.seen(i, j); x.fillStyle = d ? '#f3f4fa' : `rgb(${c.map(v => 24 + v * 150 | 0)})`; box(i, j, 1, 1.5); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (d && (i || j)) { x.fillStyle = '#17a583'; x.beginPath(); x.arc(X(i), Y(j), q * 0.15, 0, 7); x.fill(); } else if (g > 0.01) { x.fillStyle = '#ffffff40'; x.fillRect(X(i) - q / 2 + 1.5, Y(j) + q / 2 - 1.5 - (q - 3) * g, q - 3, (q - 3) * g); if (q > 32) { x.fillStyle = '#fff'; x.font = '800 14px Figtree,sans-serif'; x.fillText(Math.min(99, Math.floor(g / 0.96 * 100)) + ' %', X(i), Y(j)); } }
    if (Math.max(Math.abs(i - cur[0]), Math.abs(j - cur[1])) <= rad && ground.things(i, j).wreck && !(ground.got(i, j) >> 15 & 1)) { x.fillStyle = '#ffd34d'; x.beginPath(); for (let n = 0; n < 10; n++) { const a = n * 0.628, m = q * (n % 2 ? 0.1 : 0.23); x.lineTo(X(i) + Math.sin(a) * m + q * 0.26, Y(j) - Math.cos(a) * m - q * 0.24); } x.fill(); }
  }
  for (const d of fleet.docks) { x.strokeStyle = '#ff5a48'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(d.x / E.SEC), Y(d.z / E.SEC)); for (const [a, b] of d.p) x.lineTo(X(a / E.SEC), Y(b / E.SEC)); x.stroke(); x.fillStyle = '#171929'; x.beginPath(); x.arc(X(d.x / E.SEC), Y(d.z / E.SEC), Math.max(4, q * 0.12), 0, 7); x.fill(); x.fillStyle = '#2f6bff'; x.beginPath(); x.arc(X(d.bot.x / E.SEC), Y(d.bot.z / E.SEC), Math.max(3, q * 0.09), 0, 7); x.fill(); }
  x.strokeStyle = '#ffb300'; x.lineWidth = 3; for (let r = 1; r <= S.crowns; r++) { box(-r, -r, 2 * r + 1, 0); x.stroke(); }
  x.fillStyle = '#ff5a48'; x.beginPath(); x.arc(X(0), Y(0), q * 0.27, 0, 7); x.fill(); if (at.sel) { x.strokeStyle = '#2fd9b0'; x.lineWidth = 5; box(...at.sel, 1, 0); x.stroke(); } marker(x, X(P.x / E.SEC), Y(P.z / E.SEC), 1.4);
  const s = at.sel, ok = s && ((!s[0] && !s[1]) || ground.isDone(...s)); $('tp').disabled = !ok; $('tp').textContent = !s ? 'Choisis un secteur propre' : ok ? (s[0] || s[1] ? 'Me téléporter ici' : 'Me téléporter à la base') : 'Nettoie-le d’abord';
  const n = E.ringOf(S.crowns + 1), m = n.filter(o => ground.isDone(...o)).length; $('mi').textContent = `${S.done} secteur${S.done > 1 ? 's' : ''} propre${S.done > 1 ? 's' : ''}. Finis la couronne ${S.crowns + 1} (${m} sur ${n.length}) : tout rapportera ${Math.max(1, Math.round(E.crownGain(S.crowns) * 100))}\u00a0% de plus.`;
}
$('map').onclick = () => { if (state !== 'play') return; A.unlock(); S.tuto |= 16; at.x = P.x / E.SEC; at.z = P.z / E.SEC; at.sel = null; panel('atlas', true); drawAtlas(); };
chart.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, m: 0 }; chart.setPointerCapture(e.pointerId); }); chart.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.m += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY; at.x -= dx / at.s; at.z -= dy / at.s; drawAtlas(); });
chart.addEventListener('pointerup', e => { if (drag && drag.m < 8) { const b = chart.getBoundingClientRect(); at.sel = [Math.round(at.x + (e.clientX - b.left - b.width / 2) / at.s), Math.round(at.z + (e.clientY - b.top - b.height / 2) / at.s)]; } drag = null; drawAtlas(); });
$('tp').onclick = () => teleport(at.sel[0] * E.SEC, at.sel[1] * E.SEC); $('zin').onclick = () => { at.s = Math.min(90, at.s * 1.35); drawAtlas(); }; $('zout').onclick = () => { at.s = Math.max(14, at.s / 1.35); drawAtlas(); };
addEventListener('resize', () => { if ($('atlas').classList.contains('show')) drawAtlas(); });

// ===== Commandes ============================================================
let ptr = null, eye = null, locked = false; const desk = matchMedia('(hover:hover) and (pointer:fine)').matches; document.body.classList.toggle('pc', desk);
// Ordinateur : un clic capture la souris pour regarder librement, Échap la rend
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (!locked) release(); });
addEventListener('mousemove', e => { if (!locked || paused) return; view.yaw -= clamp(e.movementX, -200, 200) * 0.0026; view.pitch = clamp(view.pitch + clamp(e.movementY, -200, 200) * 0.002, 0.04, 1.2); });
addEventListener('wheel', e => { if (state === 'play' && !paused) view.zoom = clamp(view.zoom * (1 + Math.sign(e.deltaY) * 0.1), 0.6, 1.9); }, { passive: true }); const joy = $('joy'), keys = {};
function release() { ptr = eye = null; input.jump = 0; for (const k in keys) keys[k] = 0; input.x = input.y = 0; input.touch = false; joy.style.display = 'none'; }
canvas.addEventListener('pointerdown', e => {
  e.preventDefault(); A.unlock(); if (state !== 'play') return; if (desk && e.pointerType === 'mouse') { if (!locked) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {} } try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'mouse' || ptr || (innerWidth > innerHeight && e.clientX > innerWidth * 0.5)) { // à l'horizontale, la moitié droite sert à regarder
    eye = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } ptr = { id: e.pointerId, x: e.clientX, y: e.clientY }; input.touch = true; joy.style.display = 'block'; joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; joy.firstElementChild.style.transform = '';
});
canvas.addEventListener('pointermove', e => {
  if (eye && e.pointerId === eye.id) { if (locked) return; view.yaw -= (e.clientX - eye.x) * 0.006; view.pitch = clamp(view.pitch + (e.clientY - eye.y) * 0.004, 0.08, 1.2); eye.x = e.clientX; eye.y = e.clientY; return; }
  if (!ptr || e.pointerId !== ptr.id) return; let dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; const d = Math.hypot(dx, dy), m = 52; if (d > m) { if (d > m * 1.7) { ptr.x += dx / d * (d - m * 1.7); ptr.y += dy / d * (d - m * 1.7); joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; } dx *= m / d; dy *= m / d; } input.x = dx / m; input.y = -dy / m; joy.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const up = e => { if (eye && e.pointerId === eye.id) eye = null; if (ptr && e.pointerId === ptr.id) { ptr = null; input.x = input.y = 0; joy.style.display = 'none'; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
const KEYS = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }; // codes physiques : ZQSD et WASD marchent tous les deux
const key = (e, v) => { const k = KEYS[e.code]; if (!k || paused || ptr) return; keys[k] = v; let x = (keys.r || 0) - (keys.l || 0), y = (keys.u || 0) - (keys.d || 0); const n = Math.hypot(x, y) || 1; input.x = x / n; input.y = y / n; input.touch = !!(x || y); e.preventDefault(); };
addEventListener('keydown', e => { if (e.code === 'Escape') { for (const id of ['store', 'set', 'atlas']) if ($(id).classList.contains('show')) panel(id, false); return; } if (state === 'title') { if (e.code === 'Enter' || e.code === 'Space' || KEYS[e.code]) { e.preventDefault(); start(); } return; } if (e.code === 'Space' && !paused && state === 'play') { e.preventDefault(); input.jump = 1; if (!e.repeat) jump(); } else if (e.code === 'KeyM' && state === 'play') { if (paused) panel('atlas', false); else $('map').click(); } else if (e.code === 'KeyB' && state === 'play') { if (!paused) tab = 'objets'; panel('store', !paused); } else if (['KeyE', 'KeyF', 'KeyG'].includes(e.code) && !paused && acts[['KeyE', 'KeyF', 'KeyG'].indexOf(e.code)]) { acts[['KeyE', 'KeyF', 'KeyG'].indexOf(e.code)][1](); actKey = ''; } else key(e, 1); }); addEventListener('keyup', e => { if (e.code === 'Space') input.jump = 0; key(e, 0); }); addEventListener('blur', release);
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
function start() {
  if (state !== 'title') return; A.unlock(); state = 'play'; $('title').classList.add('hide'); $('hud').classList.remove('off'); view.yaw = 0; const n = E.lv(S, 'robot') + fleet.docks.length + 3 * autos.list.length, sec = Math.min(7200, (Date.now() - S.seen) / 1000);
  if (/Android/.test(navigator.userAgent) && innerWidth < innerHeight) document.documentElement.requestFullscreen?.().then(() => screen.orientation.lock('landscape')).catch(() => {}); // Android : plein écran à l'horizontale (Safari ne le permet pas)
  if (moved) hint('Nouveau : 147 objets à débloquer, du butin à ramasser et une station d’améliorations à la base', 7);
  if (n && sec > 120 && !moved) { const v = n * 0.09 * E.botV(S) * E.rich(S.crowns + 1) * E.dustG(S) * E.value(S) * sec; earn(v); hint(`Tes robots ont gagné ${E.fmt(v)} pendant ton absence`, 5); }
}
$('go').onclick = start;

// ===== Graphismes : 7 niveaux ===============================================
// lr : portée du butin (secteurs), post : lueurs et finitions pour ordinateur
// px : netteté max, sh : ombres, every : ombres refaites toutes les n images, st : finesse des rebords de poussière, cl : mottes de poussière
const TIERS = [{ n: 'Très bas', px: 0.8, sh: 0, st: 0, cl: 60, lr: 1 }, { n: 'Bas', px: 1.1, sh: 0, st: 2, cl: 100, lr: 1 }, { n: 'Moyen', px: 1.4, sh: 1024, every: 2, st: 2, cl: 150 }, { n: 'Élevé', px: 1.8, sh: 1024, st: 4, cl: 220 }, { n: 'Très élevé', px: 2.2, sh: 2048, st: 4, cl: 320 }, { n: 'Ultra', px: 2.6, sh: 2048, st: 6, cl: 450, post: 1 }, { n: 'Maximum', px: 4, sh: 3072, st: 8, cl: 600, post: 1 }], FPS = [24, 30, 40, 60, 90, 120, 0];
const G = { q: -1, fps: 60, show: false, dyn: true, fp: false, fx: true, mus: true, t: 3 }, Q = {}; try { Object.assign(G, JSON.parse(localStorage.getItem(GFX)) || {}); } catch {} if (!(G.q >= -1 && G.q < 7)) G.q = -1; if (!FPS.includes(G.fps)) G.fps = 60;
const ios = /iP(hone|ad|od).* OS (\d+)_/.exec(navigator.userAgent), old = (ios && +ios[2] < 17) || (navigator.hardwareConcurrency || 8) <= 4, first = () => (desk && (navigator.hardwareConcurrency || 8) > 4 ? 5 : old ? 1 : 3); let dyn = 1, post = null; // les iPhone 8 et X s'arrêtent à iOS 16
function applyTier(i) { G.t = i; Object.assign(Q, { every: 1, lr: 2, post: 0 }, TIERS[i]); if (Q.post) post ??= new Post(R); else post?.free(); M.mats.glow.color.setScalar(Q.post ? 1.9 : 1); if (cur) look(true); Q.px = Math.min(Q.px, devicePixelRatio || 1); dyn = 1; maxClods = Q.cl; sun.castShadow = Q.sh > 0; if (Q.sh && sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } ground.setDetail(Q.st); resize(); }
function resize() { const w = innerWidth, h = innerHeight; R.setPixelRatio((Q.px || 1) * dyn); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); puffs.material.uniforms.h.value = h * (Q.px || 1) * dyn; }
addEventListener('resize', resize);
let frames = 0, winT = 0, good = 0, best = 0, lastT = 0, next = 0, nT = 0;
function adapt(ms) {
  if (ms > 250) { frames = winT = 0; return; } frames++; winT += ms; if (winT < 1500) return; const fps = frames * 1000 / winT; best = Math.max(best, Math.min(fps, 120)); const goalF = Math.min(best > 75 ? 120 : 60, G.fps || 120); frames = winT = 0; $('fps').textContent = `${Math.round(fps)} i/s`; if (document.hidden) return;
  if (G.dyn) { if (fps < goalF * 0.93 && dyn > 0.6) { good = 0; dyn = Math.max(0.6, dyn * clamp(Math.sqrt(fps / goalF), 0.8, 0.94)); resize(); return; } if (fps > goalF * 0.975 && dyn < 1) { if (++good >= 8) { good = 0; dyn = Math.min(1, dyn * 1.06); resize(); } return; } }
  if (G.q < 0 && fps < goalF * 0.88 && G.t > 0) applyTier(G.t - 1);
}
function frame(t) {
  requestAnimationFrame(frame); if (G.fps) { const gap = 1000 / G.fps; if (t < next - 1.5) return; next = Math.max(next + gap, t - gap); }
  const ms = lastT ? t - lastT : 16; lastT = t; if (paused) return; adapt(ms); const all = Math.min(0.1, ms / 1000), n = Math.ceil(all / 0.034); for (let i = 0; i < n; i++) step(all / n); paint(all);
}
function paint(dt) { draw(dt); hud(dt); R.shadowMap.autoUpdate = ++nT % Q.every === 0; if (Q.post) post.render(scene, cam); else R.render(scene, cam); drawPops(dt); }
const saveG = () => { try { const { t, ...o } = G; localStorage.setItem(GFX, JSON.stringify(o)); } catch {} };
function drawSet() {
  const r = (id, L, cur) => $(id).replaceChildren(...L.map(([v, t]) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', v === cur); b.dataset.v = v; return b; })); r('gv', [[0, 'Derrière l’astronaute'], [1, 'Dans le casque']], G.fp ? 1 : 0); r('gq', [[-1, 'Auto'], ...TIERS.map((t, i) => [i, t.n])], G.q); r('gf', FPS.map(f => [f, f || 'Illimité']), G.fps);
  $('gdyn').textContent = G.dyn ? 'Netteté automatique : oui' : 'Netteté automatique : non'; $('gshow').textContent = G.show ? 'Compteur d’images : affiché' : 'Compteur d’images : masqué'; $('fps').style.display = G.show ? 'block' : 'none'; $('sfx').setAttribute('aria-pressed', G.fx); $('mus').setAttribute('aria-pressed', G.mus);
}
const pick = (id, f) => { $(id).onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; f(+v); saveG(); drawSet(); paint(0); }; };
pick('gv', v => { G.fp = !!v; setView(); }); pick('gq', v => { G.q = v; frames = winT = 0; applyTier(v < 0 ? first() : v); }); pick('gf', v => { G.fps = v; next = frames = winT = 0; });
$('gdyn').onclick = () => { G.dyn = !G.dyn; dyn = 1; resize(); saveG(); drawSet(); paint(0); }; $('gshow').onclick = () => { G.show = !G.show; saveG(); drawSet(); }; $('sfx').onclick = () => { G.fx = !G.fx; A.set('fx', G.fx); saveG(); drawSet(); }; $('mus').onclick = () => { G.mus = !G.mus; A.set('mus', G.mus); saveG(); drawSet(); };
let sure = 0; $('reset').onclick = () => { if (!sure) { sure = 1; $('reset').textContent = 'Appuie encore pour tout effacer'; setTimeout(() => { sure = 0; $('reset').textContent = 'Tout recommencer'; }, 3000); return; } wiped = true; try { localStorage.removeItem(KEY); localStorage.removeItem(SOL); } catch {} location.reload(); };

// ===== Départ ===============================================================
const ctx = { scene, ground, P, mat, beltTex, waves, hit, dustC, sell, pop, puff, clod, hint, banner, grab, save, play: A.play, get S() { return S; }, get around() { return around; }, top: () => E.speed(S), fan() { collector.fan.userData.v = 14; }, rad, size: () => gz, far: () => (gz ? 130 + gz * 60 : 130), get vortex() { return vortex(); }, ship(x, z, y, n) { if (ships.length > 34) { sell(n); return; } const o = nearestShop(x, z); ships.push({ x, z, y, t: 0, n, o, d: Math.hypot(o.x - x, o.z - z) }); } };
const fleet = makeFleet(ctx), autos = makeAutos(ctx);
A.set('fx', G.fx); A.set('mus', G.mus); applyTier(G.q < 0 ? first() : G.q); drawSet(); placeMachines(); if (S.px === undefined || Math.hypot(S.px, S.pz) < 6) place(0, 7.6); else place(S.px, S.pz); addBots(); equip(); shown = S.money; if (S.time > 5) $('go').textContent = 'Continuer';
setInterval(() => { if (state === 'play' && !paused) { ground.trim(gz ? 700 : 1500); save(); } }, 8000); addEventListener('pagehide', () => { if (state === 'play') save(); });
document.addEventListener('visibilitychange', () => { A.suspend(document.hidden); lastT = 0; if (document.hidden && state === 'play') save(); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (state === 'play') save(); setTimeout(() => location.reload(), 300); });
if (location.hash === '#test') window.game = { get S() { return S; }, P, view, input, step, paint, ground, E, G, Q, start, equip, fleet, autos, vac, vacuum, opened, levelUp, look, addBots, placeMachines, place, teleport, waves, nearestShop, get around() { return around; }, get cur() { return cur; }, applyTier, panel, jump, bots, items, clods, setView, info: R.info, get state() { return state; }, beam, cam, scene, stars, set tab(t) { tab = t; }, save, R };
else requestAnimationFrame(frame);
