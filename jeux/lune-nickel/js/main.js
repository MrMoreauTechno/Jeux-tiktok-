import * as T from '../lib/three.module.min.js';
import * as M from './models.js';
import * as A from './audio.js';
import * as E from './eco.js';
import { Ground, sky, PAD, C, W } from './world.js';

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
let S = E.newGame(), saved = null, wiped = false;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) S = { ...S, ...o }; const d = JSON.parse(localStorage.getItem(SOL)); if (d && d.k === S.k) saved = d; } catch {}
S.tool = clamp(S.tool | 0, 0, E.TOOLS.length - 1); S.best = Math.max(S.best | 0, S.tool);
function save(soil = true) {
  if (wiped) return; try {
    S.seen = Date.now(); localStorage.setItem(KEY, JSON.stringify({ ...S, belt: S.belt + items.reduce((a, i) => a + i.v, 0), money: S.money + ships.reduce((a, s) => a + s.n * E.value(S), 0) }));
    if (soil) { let t = ''; for (const b of ground.bits()) t += String.fromCharCode(b); localStorage.setItem(SOL, JSON.stringify({ k: S.k, b: btoa(t), g: gems.map(g => (g.got ? 1 : 0)) })); }
  } catch {}
}

// ===== Décor fixe ===========================================================
const beltTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#2b2f47'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#4a5072'; x.lineWidth = 9; x.beginPath(); x.moveTo(14, -6); x.lineTo(44, 32); x.lineTo(14, 70); x.stroke(); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.repeat.x = 22; return t; })();
const base = new T.Group(), collector = M.makeCollector(), wall = M.makeWall(), belt = M.makeBelt(beltTex); scene.add(base); base.add(M.makePad(), collector.g, wall, belt);
wall.position.set(3.7, 0, -2.7); wall.rotation.y = -0.75;
if ([11, 0].includes(new Date().getMonth())) { const t = M.makeTree(); t.position.set(-3.9, 0.1, -2.6); base.add(t); }
const machines = E.MACHINES.map((_, i) => null);
function placeMachines(pop) { E.MACHINES.forEach((m, i) => { if (S.mach[m.id] && !machines[i]) { machines[i] = M.makeMachine(i); base.add(machines[i].g); machines[i].pop = pop ? 0.01 : 1; } }); belt.visible = E.MACHINES.some(m => S.mach[m.id]); }
const rockMat = new T.MeshLambertMaterial(), rocks = new M.Batch(scene, M.rockGeo(3, 1), 24, true, rockMat), clodMat = new T.MeshLambertMaterial(), clodB = new M.Batch(scene, M.rockGeo(1), 600, true, clodMat);
const gemB = new M.Batch(scene, M.gemGeo(), 32), bodyB = new M.Batch(scene, M.spiderBody(), 12), eyeB = new M.Batch(scene, M.spiderEyes(), 12, false, M.mats.glow), segB = new M.Batch(scene, M.spiderSeg(), 420), footB = new M.Batch(scene, M.spiderFoot(), 60), shipB = new M.Batch(scene, M.capsuleGeo(), 40), goodsB = M.goods().map(g => new M.Batch(scene, g, 14));

// ===== Joueur ===============================================================
const astro = M.makeAstro(), P = { x: 0, z: 4.2, y: 0, vy: 0, a: 0, v: 0, air: false, ph: 0, lean: 0 }, view = { yaw: 0, pitch: innerWidth > innerHeight ? 0.25 : 0.36, dist: 7, near: 0 }, input = { x: 0, y: 0, touch: false };
const rig = new T.Group(); rig.rotation.order = 'YXZ'; scene.add(rig); rig.add(astro.g); let tool = null, toolW = 0, fp = false;
function equip() {
  const w = 1 + 0.06 * E.lv(S, 'poils'); if (tool && tool.i === S.tool && toolW === w) return; if (tool) { rig.remove(tool.g); tool.g.traverse(o => o.geometry?.dispose()); }
  tool = M.makeTool(S.tool, w); tool.i = S.tool; toolW = w; rig.add(tool.g); S.bag = Math.min(S.bag, E.bagCap(S)); setView();
}
function setView() { const t = E.TOOLS[S.tool]; fp = G.fp && !t.ride; astro.g.visible = S.tool < 7; astro.g.traverse(o => { if (o.isMesh) { o.userData.m ??= o.material; o.material = fp ? M.mats.ghost : o.userData.m; } }); }

// ===== Effets ===============================================================
const clods = []; let maxClods = 220;
function clod(x, y, z, vx, vy, vz, s, to = 0, life = rnd(0.35, 0.8)) { if (clods.length < maxClods) clods.push({ x, y, z, vx, vy, vz, s, to, t: life, a: rnd(6), r: rnd(-9, 9) }); }
function stepClods(dt) {
  for (let i = clods.length; i--;) { const c = clods[i]; c.t -= dt; c.a += c.r * dt;
    if (c.t < 0 && c.to >= 0) { // aspirée vers l'outil (0) ou le collecteur (1)
      const tx = c.to ? 0 : tip.x, ty = c.to ? 2 : P.y + 0.35, tz = c.to ? 0 : tip.z, dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz), v = (c.to ? 9 : 6 + P.v) - c.t * 14; if (d < v * dt + 0.15) { clods[i] = clods[clods.length - 1]; clods.pop(); continue; }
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
const waveM = new T.Mesh(new T.TorusGeometry(1, 0.012, 6, 90).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x7ffbe0 })); waveM.visible = false; scene.add(waveM);
const arrow = new T.Mesh(M.merge([M.part(new T.ConeGeometry(0.34, 0.6, 4), M.PAL.mi, [0, 0, 0.55], [Math.PI / 2, 0, 0], [1, 1, 0.35]), M.part(M.bx(0.2, 0.08, 0.5), M.PAL.mi)]), new T.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); arrow.renderOrder = 5; arrow.visible = false; scene.add(arrow);
const pops = Array.from({ length: 9 }, () => { const e = document.createElement('div'); e.className = 'pop'; $('pops').append(e); return { e, t: 0 }; }); let popI = 0;
function pop(text, x, y, z, color = '') { const p = pops[popI++ % pops.length]; p.e.textContent = text; p.e.style.color = color; Object.assign(p, { x, y, z, t: 1.1 }); }
function drawPops(dt) { for (const p of pops) { if (p.t <= 0) continue; p.t -= dt; _p.set(p.x, p.y + (1.1 - p.t) * 1.2, p.z).project(cam); const vis = p.t > 0 && _p.z < 1; p.e.style.opacity = vis ? Math.min(1, p.t * 3) : 0; if (vis) p.e.style.transform = `translate(${((_p.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - _p.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-50%) scale(${(1 + Math.max(0, p.t - 0.95) * 3).toFixed(2)})`; } }

// ===== Argent et usine ======================================================
const items = [], ships = []; let itemT = 0;
function earn(v) { S.money += v; S.earned += v; dirty = true; }
function sell(units) { const v = units * E.value(S); earn(v); S.belt += v * E.factory(S); return v; }
function stepBelt(dt) {
  itemT -= dt; const B = M.BELT;
  if (S.belt > 0 && itemT <= 0 && belt.visible) { const v = Math.max(S.belt * 0.28, Math.min(S.belt, E.value(S) * 3)); S.belt = Math.max(0, S.belt - v); if (S.belt < 1e-6) S.belt = 0; items.push({ x: B.x0 + 0.5, y: 0, v, s: 0, w: 0 }); itemT = 0.5; }
  for (let i = items.length; i--;) { const o = items[i]; if (o.y > 0) { o.y += dt * (3 + o.y * 7); if (o.y > 45) items.splice(i, 1); continue; }
    o.x += 3 * dt; o.w = Math.max(0, o.w - dt * 4); B.at.forEach((x, k) => { if (machines[k] && o.s < k + 1 && o.x > x) { o.s = k + 1; o.w = 1; const c = CONF[1]; for (let n = 0; n < 3; n++) puff(x + 0.8, 1.4, B.z + rnd(-0.3, 0.3), rnd(0.3, 1), rnd(0.6), rnd(-0.5, 0.5), 0.5, 0.5, c, 0.35); } });
    if (o.x > B.x1 + 0.4) { o.y = 0.01; earn(o.v); if (Math.hypot(P.x, P.z) < 26) { pop('+' + E.fmt(o.v), B.x1 + 0.4, 4.6, B.z, '#7ff5dc'); A.play('cash', Math.random() * 6 | 0, 0.15); } o.v = 0; }
  }
}

// ===== Robots araignées ======================================================
const bots = []; const LEGS = 5;
function addBots() { while (bots.length < E.lv(S, 'robot')) { const a = rnd(6.28), b = { x: Math.sin(a) * 5, z: Math.cos(a) * 5, a, t: null, bag: 0, wait: rnd(1), stuck: 0, ph: rnd(6), f: [] }; for (let i = 0; i < LEGS; i++) b.f.push({ x: b.x, z: b.z, k: 1, px: b.x, pz: b.z }); bots.push(b); } }
function stepBots(dt) {
  const hw = E.robotW(S) / 2, sp = E.robotV(S);
  for (const b of bots) {
    b.wait -= dt; b.ph += dt * 9;
    if (!b.t || (b.wait <= 0 && ground.dust(b.t.x, b.t.z) < 0.3)) { if (b.wait > 0) { continue; } b.t = ground.nearest(b.x, b.z, 0.2, bots.filter(o => o !== b && o.t).map(o => o.t)); b.wait = 0.4; b.stuck = 0; if (!b.t) continue; }
    const dx = b.t.x - b.x, dz = b.t.z - b.z, d = Math.hypot(dx, dz); b.stuck += dt; if (d < 0.35 || b.stuck > 14) { b.t = null; continue; }
    b.a = turn(b.a, Math.atan2(dx, dz), 2.6 * dt); const al = Math.cos(b.a - Math.atan2(dx, dz)), v = sp * clamp(al, 0.12, 1), fx = Math.sin(b.a), fz = Math.cos(b.a); b.x += fx * v * dt; b.z += fz * v * dt;
    for (const o of ground.rocks) { const ex = b.x - o.x, ez = b.z - o.z, q = Math.hypot(ex, ez), m = o.r + 0.75; if (q < m && q > 0.01) { b.x += (ex / q * (m - q)) + ez / q * dt; b.z += (ez / q * (m - q)) - ex / q * dt; } }
    const got = ground.sweep(b.x + fx * 0.4, b.z + fz * 0.4, fx, fz, hw, 0.42); if (got) { b.bag += got; S.area += got; dirty = true; if (Math.random() < got * 6) clod(b.x + rnd(-hw, hw) * fz, ground.height(b.x, b.z), b.z - rnd(-hw, hw) * fx, fx + rnd(-1, 1), rnd(1, 2), fz + rnd(-1, 1), rnd(0.05, 0.1), -1); }
    if (b.bag > hw * sp * 9 && ships.length < 36) { ships.push({ x: b.x, z: b.z, y: ground.height(b.x, b.z) + 1.4, t: 0, n: b.bag }); b.bag = 0; }
  }
  for (let i = ships.length; i--;) { const s = ships[i]; s.t += dt / 1.8; if (s.t >= 1) { ships.splice(i, 1); const v = sell(s.n); if (Math.hypot(P.x, P.z) < 22) pop('+' + E.fmt(v), 0, 3.2, 0, '#cfe0ff'); } }
}
function drawBots(dt) {
  bodyB.begin(); eyeB.begin(); segB.begin(); footB.begin(); const k = E.robotW(S) / 1.7;
  for (const b of bots) {
    const y0 = ground.height(b.x, b.z), y = y0 + 0.95 + Math.sin(b.ph * 0.7) * 0.05; mat(b.x, y, b.z, b.a, 1, 0, Math.sin(b.ph * 0.5) * 0.03); bodyB.add(_m); eyeB.add(_m);
    b.f.forEach((f, i) => { const a = b.a + (i + 0.5) / LEGS * 6.283, rx = b.x + Math.sin(a) * 1.45 * k + Math.sin(b.a) * 0.35, rz = b.z + Math.cos(a) * 1.45 * k + Math.cos(b.a) * 0.35;
      if (f.k >= 1) { const d = Math.hypot(f.x - rx, f.z - rz); if (d > 6) { f.x = rx; f.z = rz; } else if (d > 0.62) { f.k = 0; f.px = f.x; f.pz = f.z; } } let up = 0, x = f.x, z = f.z;
      if (f.k < 1) { f.k = Math.min(1, f.k + dt * 4.5); f.x = rx + Math.sin(b.a) * 0.4; f.z = rz + Math.cos(b.a) * 0.4; x = lerp(f.px, f.x, f.k); z = lerp(f.pz, f.z, f.k); up = Math.sin(f.k * Math.PI) * 0.45; if (f.k >= 1) { f.x = x; f.z = z; } }
      const w = f.k >= 1 ? 0.07 : 0; x += Math.cos(b.ph * 1.6 + i) * w; z += Math.sin(b.ph * 1.6 + i) * w; const fy = ground.floor(x, z) + up; mat(x, fy, z, b.a, k); footB.add(_m);
      const hx = b.x + Math.sin(a) * 0.6, hz = b.z + Math.cos(a) * 0.6, cx = lerp(hx, x, 0.62), cz = lerp(hz, z, 0.62), cy = y0 + 2.7 + up * 0.5; _a.set(hx, y, hz);
      for (let s = 1; s <= 7; s++) { const t = s / 7, u = 1 - t, A2 = u * u, B2 = 2 * u * t, C2 = t * t; _b.set(hx * A2 + cx * B2 + x * C2, y * A2 + cy * B2 + (fy + 0.36) * C2, hz * A2 + cz * B2 + z * C2); _s.copy(_b).sub(_a); const L = _s.length(); _q.setFromUnitVectors(UP, _s.multiplyScalar(1 / L)); _m.compose(_p.copy(_a).add(_b).multiplyScalar(0.5), _q, _s.set(1, L * 1.12, 1)); segB.add(_m); _a.copy(_b); }
    });
  }
  for (const b of [bodyB, eyeB, segB, footB]) b.end();
}

// ===== Zone =================================================================
let Z = null, gems = [], state = 'title', wave = 0, dirty = true, nearT = 0, target = null; const dustC = new T.Color(), tip = { x: 0, z: 0, a: 0 };
function loadZone(k, sol) {
  Z = E.zone(k); ground.build(Z); if (sol?.b) { try { ground.fill(Uint8Array.from(atob(sol.b), c => c.charCodeAt(0))); } catch {} }
  dustC.copy(ground.u.uDust.value); clodMat.color.copy(dustC).multiplyScalar(1.15); rockMat.color.copy(dustC).multiplyScalar(0.92);
  sunDir.set(Math.sin(Z.sun) * 0.84, 0.54, Math.cos(Z.sun) * 0.84).normalize(); ground.u.uSun.value.copy(sunDir);
  gems = ground.gems.map((g, i) => ({ ...g, got: !!sol?.g?.[i], y: ground.height(g.x, g.z) }));
  rocks.begin(); for (const o of ground.rocks) rocks.add(mat(o.x, ground.height(o.x, o.z) + o.r * 0.25 - 0.15, o.z, o.a, o.r)); rocks.end(); if (rocks.m.computeBoundingSphere) rocks.m.computeBoundingSphere();
  Object.assign(P, { x: 0, z: 7.6, y: 0, vy: 0, a: 0, v: 0, air: false }); view.yaw = 0; for (const b of bots) { b.x = rnd(-5, 5); b.z = rnd(2, 5); b.t = null; for (const f of b.f) { f.x = b.x; f.z = b.z; f.k = 1; } } clods.length = 0; target = null; tip.set = 0; $('zn').textContent = Z.n; dirty = true;
}
const boxes = [{ x: (M.BELT.x0 + M.BELT.x1) / 2 + 0.3, z: M.BELT.z, w: (M.BELT.x1 - M.BELT.x0) / 2 + 0.9, d: 0.95, belt: 1 }], posts = [{ x: 0, z: 0, r: 1.6 }, { x: 3.7, z: -2.7, r: 0.7 }, { x: 2.7, z: -3.6, r: 0.6 }, { x: 4.6, z: -1.8, r: 0.6 }, { x: -3.9, z: -2.6, r: 0.9 }];
function collide(r) {
  for (const o of [...posts, ...ground.rocks]) { const dx = P.x - o.x, dz = P.z - o.z, d = Math.hypot(dx, dz), m = o.r + r; if (d < m && P.y < 2) { P.x = o.x + dx / (d || 1) * m; P.z = o.z + dz / (d || 1) * m; } }
  for (const b of boxes) { if (b.belt && !belt.visible) continue; const dx = P.x - b.x, dz = P.z - b.z, w = b.w + r - Math.abs(dx), h = b.d + r - Math.abs(dz); if (w > 0 && h > 0) { if (w < h) P.x += Math.sign(dx || 1) * w; else P.z += Math.sign(dz || 1) * h; } }
  const d = Math.hypot(P.x, P.z), e = E.edge(Z, P.x, P.z) - 0.3; if (d > e) { P.x *= e / d; P.z *= e / d; }
}
const room = () => E.bagCap(S) - S.bag;
function jump() { if (state !== 'play' || P.air) return; P.air = true; P.vy = 5.4; A.play('jump'); S.tuto |= 4; }
function step(dt) {
  if (state === 'play') { S.time += dt; movePlayer(dt); }
  else if (state === 'wave') {
    const r0 = wave; wave += dt * (14 + wave * 1.1); const l0 = ground.left; ground.ring(P.x, P.z, wave); const got = (l0 - ground.left) / 16320; if (got > 0) { S.area += got; sell(got); } waveM.visible = true; waveM.position.set(P.x, P.y + 0.4, P.z); waveM.scale.set(wave, 14, wave);
    for (let i = 0; i < 7; i++) { const a = rnd(6.28), x = P.x + Math.sin(a) * wave, z = P.z + Math.cos(a) * wave; if (Math.abs(x) < 60 && Math.abs(z) < 60) { const y = ground.height(x, z); clod(x, y, z, Math.sin(a) * 5, rnd(3, 7), Math.cos(a) * 5, rnd(0.08, 0.2), -1, 1); puff(x, y + 1, z, Math.sin(a) * 2, rnd(1, 3), Math.cos(a) * 2, 3, 0.9, dustC, 0.3); } }
    if (r0 < 6 && wave >= 6) for (let i = 0; i < 90; i++) puff(P.x + rnd(-3, 3), P.y + 2, P.z + rnd(-3, 3), rnd(-3, 3), rnd(3, 8), rnd(-3, 3), 0.16, rnd(1.6, 3), CONF[i % 5], 1);
    if (wave > 135) { waveM.visible = false; win(); }
  }
  if (state !== 'title') { stepBots(dt); stepBelt(dt); }
  stepClods(dt); stepPuffs(dt);
  beam.cd = Math.max(0, beam.cd - dt); if (beam.t > 0) { beam.t -= dt; const k = clamp(beam.t / 1.3, 0, 1); beamM.visible = beamCap.visible = beam.t > 0; beamM.scale.set(0.2 + Math.sin(k * Math.PI) * 0.8, 1, 0.2 + Math.sin(k * Math.PI) * 0.8); beamCap.position.set(beam.x, beam.y + 1.8 + (1 - k) ** 3 * 34, beam.z); beamCap.rotation.y += dt * 6; }
}
let depN = 0, gemN = 0, sweepAmt = 0, hot = 0;
function movePlayer(dt) {
  const t = E.TOOLS[S.tool], top = E.speed(S), r = t.r || 0.45; let mag = Math.min(1, Math.hypot(input.x, input.y)); if (mag < 0.08) mag = 0;
  if (input.touch && mag && input.y > -0.5) view.yaw -= input.x * (fp ? 1.7 : 1.25) * dt;
  const fx = Math.sin(view.yaw), fz = Math.cos(view.yaw), mx = input.x * -fz + input.y * fx, mz = input.x * fx + input.y * fz, want = mag ? Math.atan2(mx, mz) : P.a;
  P.v = lerp(P.v, mag * top * (P.air && !t.ride ? 1.15 : 1), 1 - Math.exp(-dt * (t.ride ? 2.6 : 9)));
  const old = P.a; let dir;
  if (t.ride) { P.a = turn(P.a, want, t.turn * dt * (0.35 + 0.65 * Math.min(1, P.v / top * 1.6))); dir = P.a; } else if (fp) { P.a = view.yaw; dir = want; } else { P.a = turn(P.a, want, 11 * dt); dir = want; }
  P.lean = lerp(P.lean, clamp((P.a - old) / dt * -0.09, -0.4, 0.4) * (t.ride && S.tool === 6 ? 1.4 : 0.3), 1 - Math.exp(-dt * 7));
  if (P.v > 0.02) { P.x += Math.sin(dir) * P.v * dt; P.z += Math.cos(dir) * P.v * dt; } P.ph += P.v * dt; collide(r);
  const gy = Math.hypot(P.x, P.z) < 5.9 ? 0.11 : ground.floor(P.x, P.z);
  if (P.air) { P.vy -= 5.6 * dt; P.y += P.vy * dt; if (P.y <= gy && P.vy < 0) { P.y = gy; P.air = false; land(); } } else P.y = lerp(P.y, gy, 1 - Math.exp(-dt * 18));
  // la brosse
  const reach = t.reach, bx = P.x + Math.sin(P.a) * reach, bz = P.z + Math.cos(P.a) * reach, hw = E.width(S) / 2, hd = S.tool > 7 ? 0.7 : 0.36; sweepAmt *= Math.exp(-dt * 9);
  if (!tip.set) { tip.x = bx; tip.z = bz; tip.a = P.a; tip.set = 1; }
  if (!P.air && room() > 0) {
    const dA = Math.atan2(Math.sin(P.a - tip.a), Math.cos(P.a - tip.a)), dist = Math.hypot(bx - tip.x, bz - tip.z), n = Math.min(24, Math.ceil(Math.max(dist, Math.abs(dA) * hw * 0.8) / hd)) || 1; let got = 0;
    for (let i = 1; i <= n && got < room(); i++) { const k = i / n, a = tip.a + dA * k; got += ground.sweep(lerp(tip.x, bx, k), lerp(tip.z, bz, k), Math.sin(a), Math.cos(a), hw, hd, room() - got); }
    if (got) {
      S.bag = Math.min(E.bagCap(S), S.bag + got); S.area += got; dirty = true; sweepAmt = Math.min(1, sweepAmt + got / (hw * 2 * top * dt + 0.001) * 0.4); S.tuto |= 1; const sx = Math.sin(P.a), sz = Math.cos(P.a), back = reach < 0 ? -1 : 1, nC = Math.min(9, got * (hw < 1 ? 26 : 9) + Math.random());
      for (let i = 1; i < nC; i++) { const u = rnd(-hw, hw), x = bx + sz * u + sx * hd * back, z = bz - sx * u + sz * hd * back, v = P.v * rnd(0.7, 1.5) * back + rnd(0.6); clod(x, ground.height(x, z) + 0.06, z, sx * v + rnd(-0.7, 0.7), rnd(0.7, 2.1 + hw * 0.25), sz * v + rnd(-0.7, 0.7), rnd(0.05, 0.11) * (fp ? 0.6 : 1 + hw * 0.16)); }
      if (Math.random() < 0.35 + hw * 0.1) { const u = rnd(-hw, hw), x = bx + sz * u, z = bz - sx * u; puff(x, ground.height(x, z) + 0.2, z, sx * P.v * 0.4, rnd(0.3, 0.8), sz * P.v * 0.4, 0.7 + hw * 0.35, rnd(0.5, 0.9), dustC, 0.2); }
      hot += got; if (hot > hw * 1.6) { hot = 0; A.play('tick', Math.floor(S.bag / E.bagCap(S) * 14), 0.05); }
      if (room() <= 0.001) { S.bag = E.bagCap(S); A.play('full'); }
    }
  }
  tip.x = bx; tip.z = bz; tip.a = P.a; A.sweep(P.air ? 0 : clamp(P.v / top, 0, 1) * (0.25 + sweepAmt), clamp(S.tool / 8, 0, 1), P.ph * 5);
  for (const g of gems) { if (g.got) continue; const dx = g.x - bx, dz = g.z - bz, u = Math.abs(dx * Math.cos(P.a) - dz * Math.sin(P.a)), v = Math.abs(dx * Math.sin(P.a) + dz * Math.cos(P.a)); if ((u < hw + 0.35 && v < hd + 0.45 && !P.air) || Math.hypot(g.x - P.x, g.z - P.z) < r + 0.5) { g.got = 1; const v2 = 16 * E.value(S) * (1 + S.best * 0.6); earn(v2); pop('Cristal +' + E.fmt(v2), g.x, g.y + 1, g.z, '#7ff5dc'); A.play('gem', gemN++); for (let i = 0; i < 12; i++) puff(g.x, g.y + 0.5, g.z, rnd(-2.5, 2.5), rnd(1, 4), rnd(-2.5, 2.5), 0.13, rnd(0.5, 1), CONF[1], 1); } }
  // vendre : au collecteur, ou avec le rayon
  const near = Math.hypot(P.x, P.z) < 3.4 + r;
  if (near && S.bag > 0) { const n = Math.min(S.bag, E.bagCap(S) * dt * 1.1 + 2 * dt); S.bag -= n; if (S.bag < 0.01) S.bag = 0; depV += sell(n); S.tuto |= 2; for (let i = 0; i < 2; i++) clod(P.x + rnd(-0.4, 0.4), P.y + 1.1, P.z + rnd(-0.4, 0.4), rnd(-1, 1), rnd(2, 4), rnd(-1, 1), rnd(0.07, 0.15), 1, 0.12); A.play('cash', depN++, 0.07); if ((depT -= dt) <= 0 || !S.bag) { pop('+' + E.fmt(depV), 0, 3.1, 0); depV = 0; depT = 0.35; } collector.fan.userData.v = 16; } else if (!near) depN = 0;
  const bl = E.lv(S, 'rayon'); if (bl && S.bag >= E.bagCap(S) * 0.995 && !beam.cd && !near) { const v = sell(S.bag); S.bag = 0; beam.cd = E.beamCd(bl); beam.t = 1.3; beam.x = P.x; beam.z = P.z; beam.y = P.y; beamM.position.set(P.x, P.y + 30, P.z); pop('+' + E.fmt(v), P.x, P.y + 2.6, P.z); A.play('beam'); }
  if (ground.pct >= 0.96) { state = 'wave'; wave = 0.5; A.sweep(0, 0, 0); A.play('wave'); release(); sell(S.bag); S.bag = 0; }
}
let depV = 0, depT = 0;
function land() {
  const q = E.stomp(E.lv(S, 'semelles')) * (E.TOOLS[S.tool].ride ? 1.4 : 1); A.play('land'); view.bump = 0.25; const out = Math.hypot(P.x, P.z) > PAD;
  if (out) for (let i = 0; i < 9; i++) { const a = i * 0.7; puff(P.x + Math.sin(a) * 0.4, P.y + 0.15, P.z + Math.cos(a) * 0.4, Math.sin(a) * 2.6, 0.5, Math.cos(a) * 2.6, 0.9 + q * 0.2, 0.6, dustC, 0.28); }
  if (q && room() > 0 && out) { const got = ground.ring(P.x, P.z, q); if (got) { S.bag = Math.min(E.bagCap(S), S.bag + got); S.area += got; dirty = true; for (let i = 0; i < 40; i++) { const a = rnd(6.28), d = rnd(q); clod(P.x + Math.sin(a) * d, P.y + 0.1, P.z + Math.cos(a) * d, Math.sin(a) * 3.5, rnd(1.5, 4), Math.cos(a) * 3.5, rnd(0.07, 0.17)); } if (room() <= 0.01) A.play('full'); } }
}

// ===== Fin de zone ==========================================================
function win() {
  state = 'win'; const b = E.zoneBonus(S); earn(b); S.k++; save(false); try { localStorage.removeItem(SOL); } catch {}
  $('w1').textContent = `${Z.n} brille. Prime : ${E.fmt(b)}`; const left = 37930000 - S.area / 1e6; $('w2').textContent = `Il reste ${left.toLocaleString('fr-FR', { maximumFractionDigits: 3 })} km² de Lune à nettoyer.`; $('next').textContent = `Vers : ${E.zone(S.k).n}`; drawMoon(); $('win').classList.add('show'); A.play('buy');
}
function drawMoon() {
  const c = $('moon'), x = c.getContext('2d'), n = c.width, h = n / 2, r = E.seeded(5); x.clearRect(0, 0, n, n); x.save(); x.beginPath(); x.arc(h, h, h - 4, 0, 7); x.clip(); x.fillStyle = '#82849a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 9; i++) { x.fillStyle = '#6b6d84'; x.beginPath(); x.ellipse(r() * n, r() * n * 0.8, 30 + r() * 60, 24 + r() * 40, r() * 3, 0, 7); x.fill(); }
  const spots = []; for (let i = 0; i < 400; i++) { const a = i * 2.39996, q = Math.sqrt((i + 0.6) / 60) * h * 0.9; spots.push([h * 0.86 + Math.cos(a) * q, h * 0.92 + Math.sin(a) * q]); }
  for (let i = 0; i < Math.min(S.k, 400); i++) { const [a, b] = spots[i], z = E.zone(i); x.fillStyle = z.floor; x.beginPath(); for (let k = 0; k <= 30; k++) { const t = k / 30 * 6.283, R2 = (22 + Math.min(i, 6) * 2.5) * (1 + 0.12 * Math.sin(3 * t + z.a) + 0.08 * Math.sin(5 * t + z.b)); x.lineTo(a + Math.cos(t) * R2, b + Math.sin(t) * R2); } x.fill(); if (i === S.k - 1) { x.strokeStyle = '#2fd9b0'; x.lineWidth = 7; x.stroke(); } }
  for (let i = 0; i < 46; i++) { const a = r() * n, b = r() * n, q = 3 + r() * r() * 24; x.fillStyle = '#00000022'; x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); x.fillStyle = '#ffffff1c'; x.beginPath(); x.arc(a + q * 0.16, b + q * 0.16, q * 0.84, 0, 7); x.fill(); }
  const s = x.createRadialGradient(h * 0.7, h * 0.65, h * 0.4, h * 0.85, h * 0.85, h * 1.25); s.addColorStop(0, '#0000'); s.addColorStop(1, '#05060de0'); x.fillStyle = s; x.fillRect(0, 0, n, n); x.restore();
}
$('next').onclick = () => { if (state !== 'win') return; state = 'load'; $('fade').classList.add('on'); setTimeout(() => { $('win').classList.remove('show'); loadZone(S.k); state = 'play'; save(); $('fade').classList.remove('on'); hint(`Zone ${S.k + 1} : la poussière vaut ${E.zoneMul(1).toFixed(1).replace('.', ',')} fois plus cher ici`, 4); }, 430); };

// ===== Affichage 3D =========================================================
let time = 0;
function draw(dt) {
  time += dt; const t = E.TOOLS[S.tool], run = clamp(P.v / 4, 0, 1), ph = P.ph * 2.6;
  rig.position.set(P.x, P.y, P.z); rig.rotation.set(0, P.a, 0); { const e = 0.9; if (t.ride && !P.air) { const f = ground.height(P.x + Math.sin(P.a) * e, P.z + Math.cos(P.a) * e) - ground.height(P.x - Math.sin(P.a) * e, P.z - Math.cos(P.a) * e); rig.rotation.x = -Math.atan2(f, 2 * e) * 0.7; } rig.rotation.z = P.lean; }
  const ride = S.tool === 6, a = astro; a.g.position.set(0, ride ? 0.48 : Math.abs(Math.sin(ph)) * 0.1 * run, ride ? -0.42 : 0); a.body.rotation.x = ride ? 0.32 : (P.air ? 0.1 : run * 0.16 + (S.tool < 2 ? 0.14 : 0)); a.head.rotation.x = -a.body.rotation.x * 0.7;
  a.legs.forEach((l, i) => { l.rotation.x = ride ? -1.35 : P.air ? (i ? -0.7 : 0.35) : Math.sin(ph + i * Math.PI) * 0.75 * run; l.rotation.z = ride ? (i ? 0.25 : -0.25) : 0; });
  const osc = S.tool < 4 ? Math.sin(time * (S.tool < 2 ? 17 : 9)) * run * (P.air ? 0 : 1) : 0; tool.head.position.x = S.tool < 2 ? osc * 0.17 : 0; tool.head.position.z = S.tool >= 2 && S.tool < 4 ? osc * 0.12 : 0; tool.head.position.y = P.air && !t.ride ? 0.25 : 0;
  if (tool.hands) a.arms.forEach((m, i) => { const h = tool.hands, x = h[i ? 0 : 3] + tool.head.position.x * 0.5, y = h[i ? 1 : 4] - a.g.position.y + tool.head.position.y, z = h[i ? 2 : 5] - a.g.position.z + tool.head.position.z; a.body.updateMatrix(); _a.set(x, y, z).applyMatrix4(_m.copy(a.body.matrix).invert()).sub(m.position); const L = _a.length(); m.quaternion.setFromUnitVectors(_b.set(0, -1, 0), _a.multiplyScalar(1 / L)); m.scale.y = clamp(L / 0.54, 0.75, 1.3); });
  for (const s of tool.spin) s.rotation[s.userData.ax] += s.userData.v * dt * (s.userData.v > 0 && s.userData.v < 14 ? 0.15 + run : run * 1.2);
  // base et machines
  const f = collector.fan; f.userData.v = lerp(f.userData.v || 1.5, 1.5, dt * 1.5); f.rotation.y += f.userData.v * dt; const busy = items.length ? 1 : 0.15;
  if (belt.visible) beltTex.offset.x -= 3 * 22 / 17.5 * dt * (items.length ? 1 : 0.25);
  machines.forEach((m, i) => { if (!m) return; if (m.pop < 1) { m.pop = Math.min(1, m.pop + dt * 1.8); const k = m.pop - 1; m.g.scale.setScalar(Math.max(0.01, 1 + 2.7 * k * k * k + 1.7 * k * k)); } for (const c of m.m.children) { const u = c.userData; if (u.v) c.rotation.z += u.v * dt * busy; if (u.v2) { c.rotation.y += u.v2 * dt * (0.3 + busy); } if (u.press) c.position.y = 1.72 + Math.abs(Math.sin(time * 4)) * 0.55 * busy; if (u.sway) c.rotation.y = Math.sin(time * 2.2) * 0.7 * busy; } if (i === 1 && G.t > 1 && Math.random() < dt * 3) puff(m.g.position.x + 0.2, 4, M.BELT.z, 0.1, 0.8, 0, 0.7, 1.4, CONF[3], 0.16); });
  goodsB.forEach(b => b.begin()); for (const o of items) { if (o.y > 45) continue; const pin = o.y > 0; goodsB[o.s].add(mat(pin ? M.BELT.x1 + 0.4 : o.x, M.BELT.y + 0.26 + o.y, M.BELT.z, pin ? o.y : 0.4, 1 + o.w * 0.5)); } goodsB.forEach(b => b.end());
  clodB.begin(); for (const c of clods) clodB.add(mat(c.x, c.y, c.z, c.a, c.s, c.a * 0.7)); clodB.end();
  gemB.begin(); for (const g of gems) if (!g.got) gemB.add(mat(g.x, g.y - 0.08, g.z, g.a, 1 + Math.sin(time * 3 + g.a) * 0.05)); gemB.end();
  shipB.begin(); for (const s of ships) { const k = s.t; shipB.add(mat(lerp(s.x, 0, k), lerp(s.y, 2.4, k) + Math.sin(k * Math.PI) * 9, lerp(s.z, 0, k), k * 9, 1.3, k * 7)); } shipB.end(); drawBots(dt);
  // flèche : vers le collecteur, ou vers la dernière poussière
  if ((nearT -= dt) < 0) { nearT = 0.5; target = state !== 'play' ? null : room() <= 0.01 && beamWait() ? { x: 0, z: 0 } : ground.pct > 0.86 && ground.dust(tip.x, tip.z) < 0.4 ? ground.nearest(P.x, P.z, 0.12) : null; }
  arrow.visible = !!target && state === 'play' && Math.hypot(P.x - target.x, P.z - target.z) > 4; if (arrow.visible) { const an = Math.atan2(target.x - P.x, target.z - P.z), q = 1.7 + (t.r || 0) * 1.6 + Math.sin(time * 6) * 0.12; arrow.position.set(P.x + Math.sin(an) * q, P.y + 0.5, P.z + Math.cos(an) * q); arrow.rotation.y = an; arrow.scale.setScalar(1 + (t.r || 0) * 0.6); }
  drawCam(dt); ground.u.uTime.value = time; ground.flush(++frameN % 5 === 0);
}
const beamWait = () => !E.lv(S, 'rayon') || beam.cd > 1.5; let frameN = 0;
function drawCam(dt) {
  const t = E.TOOLS[S.tool], port = cam.aspect < 1; view.bump = lerp(view.bump || 0, 0, 1 - Math.exp(-dt * 8)); const title = state === 'title';
  if (fp && state === 'play') { const y = P.y + 1.72 + Math.abs(Math.sin(P.ph * 2.6)) * 0.05 - view.bump, pt = clamp(view.pitch - 0.02, -0.3, 1.1); cam.position.set(P.x + Math.sin(P.a) * 0.12, y, P.z + Math.cos(P.a) * 0.12); _a.set(P.x + Math.sin(view.yaw) * Math.cos(pt) * 5, y - Math.sin(pt) * 5, P.z + Math.cos(view.yaw) * Math.cos(pt) * 5); setFov(port ? 78 : 64); }
  else {
    const k = state === 'wave' ? 2.1 : 1; view.near = lerp(view.near, Math.hypot(P.x, P.z) < 11 ? 1 : 0, 1 - Math.exp(-dt * 2)); // vue plus haute près de la base, pour voir par-dessus les machines
    view.dist = lerp(view.dist, title ? 5.2 : t.cam * (port ? 1 : 0.86) * k, 1 - Math.exp(-dt * 2.5)); const d = view.dist, pt = title ? 0.05 : clamp(view.pitch + (state === 'wave' ? 0.18 : 0) + view.near * 0.24, 0.08, 1.25), yaw = title ? 2.75 + Math.sin(time * 0.2) * 0.12 : view.yaw, x = P.x - Math.sin(yaw) * Math.cos(pt) * d, z = P.z - Math.cos(yaw) * Math.cos(pt) * d;
    const y = Math.max(P.y + 1.3 + Math.sin(pt) * d, ground.height(clamp(x, -62, 62), clamp(z, -62, 62)) + 0.7); cam.position.set(x, y - view.bump, z); const ah = title ? 0 : d * 0.16; _a.set(P.x + Math.sin(yaw) * ah, P.y + (title ? 1.75 : 1.3 + d * 0.06), P.z + Math.cos(yaw) * ah); setFov(port ? 62 : 50);
  }
  cam.lookAt(_a); { const wx = wall.position.x, wz = wall.position.z, ax = cam.position.x - P.x, az = cam.position.z - P.z, u = clamp(((wx - P.x) * ax + (wz - P.z) * az) / (ax * ax + az * az || 1), 0, 1); wall.visible = fp || u === 0 || Math.hypot(P.x + ax * u - wx, P.z + az * u - wz) > 2; } // le mur s'efface s'il cache l'astronaute
  stars.position.copy(cam.position); const q = Math.max(11, t.cam * 1.25), ax = P.x + Math.sin(view.yaw) * q * 0.35, az = P.z + Math.cos(view.yaw) * q * 0.35, sc = sun.shadow.camera, tx = q * 2 / (Q.sh || 1024) * 4, sx = Math.round(ax / tx) * tx, sz = Math.round(az / tx) * tx;
  if (sc.right !== q) { Object.assign(sc, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 130 }); sc.updateProjectionMatrix(); } sun.target.position.set(sx, 0, sz); sun.position.set(sx, 0, sz).addScaledVector(sunDir, 60);
}
function setFov(f) { if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }

// ===== Tableau de bord ======================================================
let shown = 0, hudT = 0, mapT = 0, tip2 = '', tipT = 0; const mapX = $('map').getContext('2d'), mapI = mapX.createImageData(C, C), text = {};
const put = (id, v) => { if (text[id] !== v) { text[id] = v; $(id).textContent = v; } };
function hint(t, s) { tip2 = t; tipT = s; }
function goal() {
  if (tipT > 0) return [tip2]; if (state !== 'play') return ['']; const full = room() <= 0.01;
  if (full && beamWait()) return ['Bac plein ! Suis la flèche vers le collecteur', 1]; if (!(S.tuto & 1)) return ['Avance dans la poussière, ça frotte tout seul']; if (!(S.tuto & 2) && S.bag > E.bagCap(S) * 0.5) return ['Remplis ton bac, puis vends au collecteur'];
  if (S.best === 0 && S.money >= E.TOOLS[1].cost) return ['Ouvre la boutique : ta première vraie brosse !']; if (S.best >= 1 && !(S.tuto & 4)) return ['Essaie de sauter : ici tu pèses 6 fois moins']; if (S.best >= 2 && !E.lv(S, 'robot') && S.money >= E.UPS.find(u => u.id === 'robot').cost) return ['Tu peux acheter un robot araignée !'];
  if (ground.pct > 0.86) return ['Presque nickel : termine à 96 %']; return [''];
}
function hud(dt) {
  tipT -= dt; const d = S.money - shown; if (Math.abs(d) > 0.5) shown += d * Math.min(1, dt * 9); else shown = S.money; if ((hudT -= dt) > 0) return; hudT = 0.08; put('money', E.fmt(shown + 0.01));
  const cap = E.bagCap(S), full = S.bag >= cap - 0.01, k = S.bag / cap; $('fill').style.transform = `scaleY(${k.toFixed(3)})`; $('bag').classList.toggle('full', full); put('kg', E.kg(S.bag)); const cd = E.lv(S, 'rayon') ? (beam.cd > 0 ? `Rayon dans ${Math.ceil(beam.cd)} s` : 'Rayon prêt') : ''; put('beam', cd); put('cap', 'sur ' + E.kg(cap)); put('tn', E.TOOLS[S.tool].n);
  const p = clamp(ground.pct / 0.96, 0, 1); $('zbar').style.transform = `scaleX(${p.toFixed(3)})`; put('zp', `${Math.min(100, Math.floor(p * 100))} %`); const [g, w] = goal(); if (text.goal !== g) { text.goal = g; if (g) $('goal').textContent = g; $('goal').style.opacity = g ? 1 : 0; } $('goal').classList.toggle('warn', !!w);
  if (dirty) { dirty = false; const n = affordable(); put('badge', n ? String(n) : ''); }
  if ((mapT -= 0.08) < 0) { mapT = 0.24; const px = mapI.data, s = ground.cd, u = ground.inside, c = [dustC.r, dustC.g, dustC.b].map(v => 40 + 190 * Math.sqrt(v)); for (let i = 0; i < C * C; i++) { const o = i * 4, q = s[i] / 255; if (!u[i]) { px[o + 3] = 0; continue; } for (let j = 0; j < 3; j++) px[o + j] = 255 * (1 - q) + c[j] * 0.72 * q; px[o + 3] = 255; }
    mapX.putImageData(mapI, 0, 0); const zoom = 60 / Z.R; $('map').style.backgroundColor = '#171929'; const dot = (x, z, r, col) => { mapX.fillStyle = col; mapX.beginPath(); mapX.arc(x + 64, z + 64, r / zoom, 0, 7); mapX.fill(); }; dot(0, 0, 6, '#ff5a48'); for (const b of bots) dot(b.x, b.z, 3.6, '#17a583'); dot(P.x, P.z, 7, '#171929'); dot(P.x, P.z, 4.6, '#ffd34d'); $('map').style.setProperty('object-fit', 'cover');
    if (zoom > 1.03) { zoomX.clearRect(0, 0, 128, 128); zoomX.drawImage($('map'), 64 - 64 / zoom, 64 - 64 / zoom, 128 / zoom, 128 / zoom, 0, 0, 128, 128); mapX.clearRect(0, 0, 128, 128); mapX.drawImage(zoomC, 0, 0); } }
}
const zoomC = document.createElement('canvas'); zoomC.width = zoomC.height = 128; const zoomX = zoomC.getContext('2d');
$('kg').after(Object.assign(document.createElement('div'), { id: 'cap', style: 'font-size:14px' }));

// ===== Boutique =============================================================
const lvl = u => E.lv(S, u.id), price = u => E.cost(u, lvl(u)), open = u => (!u.max || lvl(u) < u.max) && (!u.need || E.lv(S, u.need));
function affordable() { let n = 0; if (E.TOOLS[S.best + 1]?.cost <= S.money) n++; for (const u of E.UPS) if (open(u) && price(u) <= S.money) n++; E.MACHINES.forEach((m, i) => { if ((i === 0 || S.mach[E.MACHINES[i - 1].id]) && E.machCost(m, S.mach[m.id] || 0) <= S.money) n++; }); return n; }
const thumbs = {}; let studio;
function thumb(id, make) { // photo d'un modèle 3D pour la boutique
  if (thumbs[id]) return thumbs[id]; const n = 176;
  if (!studio) { const s = new T.Scene(); s.add(new T.HemisphereLight(0xdfe6ff, 0x5a5f80, 1.6)); const l = new T.DirectionalLight(0xffffff, 2.8); l.position.set(3, 5, 4); s.add(l); studio = { s, c: new T.PerspectiveCamera(26, 1, 0.1, 200), rt: new T.WebGLRenderTarget(n, n, { samples: 4 }), px: new Uint8Array(n * n * 4) }; }
  const o = make(), { s, c, rt, px } = studio; s.add(o); o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), ce = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2; c.position.copy(ce).add(new T.Vector3(0.75, 0.6, 1).normalize().multiplyScalar(r / Math.sin(0.227) * 0.86)); c.lookAt(ce);
  const cc = new T.Color(); R.getClearColor(cc); const sa = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0x3a4066, 1); R.clear(); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, n, n, px); R.setRenderTarget(null); R.setClearColor(cc, 1); R.shadowMap.autoUpdate = sa; s.remove(o); o.traverse(m => m.geometry?.dispose());
  const e = document.createElement('canvas'); e.width = e.height = n; const x = e.getContext('2d'), im = x.createImageData(n, n); for (let j = 0; j < n; j++) for (let i = 0; i < n * 4; i++) im.data[(n - 1 - j) * n * 4 + i] = i % 4 === 3 ? 255 : 255 * (px[j * n * 4 + i] / 255) ** (1 / 2.2); x.putImageData(im, 0, 0); return (thumbs[id] = e.toDataURL('image/jpeg', 0.86));
}
const spiderModel = () => { const g = new T.Group(); g.add(new T.Mesh(M.spiderBody(), M.mats.main), new T.Mesh(M.spiderEyes(), M.mats.glow)); g.children.forEach(c => { c.position.y = 0.95; }); const seg = M.spiderSeg(), foot = M.spiderFoot(); for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * 6.283, h = [Math.sin(a), Math.cos(a)]; let p = new T.Vector3(h[0] * 0.6, 0.95, h[1] * 0.6); for (let s = 1; s <= 7; s++) { const t = s / 7, u = 1 - t, q = 0.6 * u * u + 1.1 * 2 * u * t + 1.45 * t * t, y = 0.95 * u * u + 2.6 * 2 * u * t + 0.36 * t * t, n = new T.Vector3(h[0] * q, y, h[1] * q), d = n.clone().sub(p), m = new T.Mesh(seg, M.mats.main); m.position.copy(p).add(n).multiplyScalar(0.5); m.scale.y = d.length() * 1.12; m.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(m); p = n; } const f = new T.Mesh(foot, M.mats.main); f.position.set(h[0] * 1.45, 0, h[1] * 1.45); g.add(f); } return g; };
const ICON = { bac: '<path d="M14 18h20l-2 22H16zM18 18v-5h12v5M19 27h10"/>', poils: '<path d="M8 20h32v-8H8zM12 20v16M20 20v16M28 20v16M36 20v16"/>', bottes: '<path d="M16 8v20h20v8H12V8zM14 40h22"/>', semelles: '<path d="M24 6v18M16 17l8 8 8-8M6 36c6-6 30-6 36 0M12 42c5-4 19-4 24 0"/>', rayon: '<path d="M16 6l-6 32h28L32 6M24 32V14M18 20l6-6 6 6"/>', recherche: '<path d="M20 8v12L9 38h30L28 20V8M17 8h14M15 30h18"/>', rvit: '<path d="M8 14h16M4 24h16M8 34h16M26 12l12 12-12 12"/>', rlarg: '<path d="M24 10v20M8 30h32v8H8zM10 20l-6 4M38 20l6 4"/>' };
let tab = 'outils'; const list = $('list');
function row({ img, svg, name, desc, stat, btn, dis, on, act, hid }) {
  const e = document.createElement('div'); e.className = 'it' + (hid ? ' hid' : ''); let i; if (img) { i = new Image(); i.alt = ''; i.src = img; } else { i = document.createElement('div'); i.className = 'ic'; if (svg) i.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${svg}</svg>`; else i.textContent = '?'; }
  const d = document.createElement('div'), b = document.createElement('b'), s = document.createElement('small'), m = document.createElement('em'); b.textContent = name; s.textContent = desc; d.append(b, s); if (stat) { m.textContent = stat; const s2 = document.createElement('small'); s2.append(m); d.append(s2); }
  e.append(i, d); if (btn) { const k = document.createElement('button'); k.textContent = btn; k.disabled = !!dis; if (on) k.className = 'on'; if (act) k.onclick = act; e.append(k); } else e.append(document.createElement('span')); return e;
}
function pay(c, f) { if (S.money < c) { A.play('no'); return; } S.money -= c; shown = S.money; f(); A.play('buy'); dirty = true; save(false); drawShop(); }
const dec = v => v.toFixed(1).replace('.', ',');
function drawShop() {
  document.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === tab)); const y = list.scrollTop, L = [];
  if (tab === 'outils') E.TOOLS.forEach((t, i) => { if (i > S.best + 2) { L.push(row({ name: '???', desc: 'Achète les outils précédents pour le découvrir', hid: 1 })); return; } const own = i <= S.best; L.push(row({ img: thumb('o' + i, () => { const g = new T.Group(); g.add(M.makeTool(i, 1).g); if (i === 6) { const a = M.makeAstro(); a.g.position.set(0, 0.48, -0.42); a.legs.forEach(l => { l.rotation.x = -1.35; }); a.arms.forEach(l => { l.rotation.x = -1.2; }); g.add(a.g); } return g; }), name: t.n, desc: t.d, stat: `${dec(t.w * (1 + 0.06 * E.lv(S, 'poils')))} m de large, bac ${E.kg(Math.round(t.bag * E.bagMul(E.lv(S, 'bac'))))}`, btn: i === S.tool ? 'En main' : own ? 'Prendre' : E.fmt(t.cost), on: own, dis: i === S.tool || i > S.best + 1 || (!own && S.money < t.cost), act: () => (own ? (S.tool = i, equip(), A.play('tick', 3), save(false), drawShop()) : pay(t.cost, () => { S.best = S.tool = i; equip(); })) })); });
  else if (tab === 'usine') { L.push(Object.assign(document.createElement('p'), { className: 'note', style: 'margin:0 0 12px', textContent: `Chaque capsule vendue passe ensuite sur le tapis et rapporte ${E.factory(S) ? `encore ${Math.round(E.factory(S) * 100)}\u00a0% de sa valeur.` : 'une 2e fois. Il te faut une première machine.'}` })); E.MACHINES.forEach((m, i) => { const l = S.mach[m.id] || 0, ok = i === 0 || S.mach[E.MACHINES[i - 1].id], c = E.machCost(m, l); if (!ok && i > 1 && !S.mach[E.MACHINES[i - 2].id]) { L.push(row({ name: '???', desc: 'Prochaine étape de la chaîne', hid: 1 })); return; } L.push(row({ img: thumb('m' + i, () => { const g = M.makeMachine(i).g; g.position.set(0, 0, 0); return g; }), name: m.n + (l ? `, niveau\u00a0${l}` : ''), desc: m.d, stat: `+${Math.round(m.m * 100)}\u00a0% de valeur`, btn: E.fmt(c), dis: !ok || S.money < c, act: () => pay(c, () => { S.mach[m.id] = l + 1; placeMachines(true); }) })); }); }
  else for (const u of E.UPS.filter(u => u.tab === tab)) { const l = lvl(u), full = u.max && l >= u.max, c = price(u); L.push(row({ img: u.id === 'robot' ? thumb('bot', spiderModel) : 0, svg: ICON[u.id], name: u.n + (l ? `, niveau\u00a0${l}` : ''), desc: u.need && !E.lv(S, u.need) ? 'Achète d’abord un robot' : u.t(full ? l : l + 1), btn: full ? 'Max' : E.fmt(c), dis: full || !open(u) || S.money < c, act: () => pay(c, () => { S.up[u.id] = l + 1; equip(); addBots(); }) })); }
  list.replaceChildren(...L); list.scrollTop = y;
}
document.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { tab = b.dataset.t; list.scrollTop = 0; drawShop(); }; });
let paused = false; function panel(id, o) { paused = o; release(); $(id).classList.toggle('show', o); A.sweep(0, 0, 0); if (o && id === 'store') drawShop(); }
$('shop').onclick = () => { A.unlock(); if (state === 'play') panel('store', true); }; $('gear').onclick = () => { A.unlock(); panel('set', true); };
for (const id of ['store', 'set']) $(id).onclick = e => { if (e.target === $(id) || e.target.dataset.close !== undefined) panel(id, false); };
$('jump').addEventListener('pointerdown', e => { e.preventDefault(); A.unlock(); jump(); });

// ===== Commandes ============================================================
let ptr = null, look = null; const joy = $('joy'), keys = {};
function release() { ptr = look = null; for (const k in keys) keys[k] = 0; input.x = input.y = 0; input.touch = false; joy.style.display = 'none'; }
canvas.addEventListener('pointerdown', e => {
  e.preventDefault(); A.unlock(); if (state !== 'play') return; try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (e.pointerType === 'mouse' || ptr) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; } ptr = { id: e.pointerId, x: e.clientX, y: e.clientY }; input.touch = true; joy.style.display = 'block'; joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; joy.firstElementChild.style.transform = '';
});
canvas.addEventListener('pointermove', e => {
  if (look && e.pointerId === look.id) { view.yaw -= (e.clientX - look.x) * 0.006; view.pitch = clamp(view.pitch + (e.clientY - look.y) * 0.004, 0.08, 1.2); look.x = e.clientX; look.y = e.clientY; return; }
  if (!ptr || e.pointerId !== ptr.id) return; let dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; const d = Math.hypot(dx, dy), m = 52; if (d > m) { if (d > m * 1.7) { ptr.x += dx / d * (d - m * 1.7); ptr.y += dy / d * (d - m * 1.7); joy.style.left = ptr.x + 'px'; joy.style.top = ptr.y + 'px'; } dx *= m / d; dy *= m / d; } input.x = dx / m; input.y = -dy / m; joy.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
});
const up = e => { if (look && e.pointerId === look.id) look = null; if (ptr && e.pointerId === ptr.id) { ptr = null; input.x = input.y = 0; joy.style.display = 'none'; } }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
const KEYS = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }; // codes physiques : ZQSD et WASD marchent tous les deux
const key = (e, v) => { const k = KEYS[e.code]; if (!k || paused || ptr) return; keys[k] = v; let x = (keys.r || 0) - (keys.l || 0), y = (keys.u || 0) - (keys.d || 0); const n = Math.hypot(x, y) || 1; input.x = x / n; input.y = y / n; input.touch = !!(x || y); e.preventDefault(); };
addEventListener('keydown', e => { if (e.code === 'Escape') { for (const id of ['store', 'set']) if ($(id).classList.contains('show')) panel(id, false); return; } if (state === 'title') { if (e.code === 'Enter' || e.code === 'Space' || KEYS[e.code]) { e.preventDefault(); start(); } return; } if (e.code === 'Space' && !paused && state === 'play') { e.preventDefault(); jump(); } else if (e.code === 'KeyB' && state === 'play') panel('store', !paused); else key(e, 1); }); addEventListener('keyup', e => key(e, 0)); addEventListener('blur', release);
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
function start() {
  if (state !== 'title') return; A.unlock(); state = 'play'; $('title').classList.add('hide'); $('hud').classList.remove('off'); view.yaw = 0; const n = E.lv(S, 'robot'), sec = Math.min(7200, (Date.now() - S.seen) / 1000);
  if (n && sec > 120) { const v = n * 0.09 * E.robotV(S) * E.value(S) * sec; earn(v); hint(`Tes robots ont gagné ${E.fmt(v)} pendant ton absence`, 5); }
}
$('go').onclick = start;

// ===== Graphismes : 7 niveaux ===============================================
// px : netteté max, sh : ombres, every : ombres refaites toutes les n images, st : finesse des rebords de poussière, cl : mottes de poussière
const TIERS = [{ n: 'Très bas', px: 0.8, sh: 0, st: 0, cl: 60 }, { n: 'Bas', px: 1.1, sh: 0, st: 2, cl: 100 }, { n: 'Moyen', px: 1.4, sh: 1024, every: 2, st: 2, cl: 150 }, { n: 'Élevé', px: 1.8, sh: 1024, st: 4, cl: 220 }, { n: 'Très élevé', px: 2.2, sh: 2048, st: 4, cl: 320 }, { n: 'Ultra', px: 2.6, sh: 2048, st: 6, cl: 450 }, { n: 'Maximum', px: 4, sh: 3072, st: 8, cl: 600 }], FPS = [24, 30, 40, 60, 90, 120, 0];
const G = { q: -1, fps: 60, show: false, dyn: true, fp: false, fx: true, mus: true, t: 3 }, Q = {}; try { Object.assign(G, JSON.parse(localStorage.getItem(GFX)) || {}); } catch {} if (!(G.q >= -1 && G.q < 7)) G.q = -1; if (!FPS.includes(G.fps)) G.fps = 60;
const ios = /iP(hone|ad|od).* OS (\d+)_/.exec(navigator.userAgent), old = (ios && +ios[2] < 17) || (navigator.hardwareConcurrency || 8) <= 4, first = () => (old ? 1 : 3); let dyn = 1; // les iPhone 8 et X s'arrêtent à iOS 16
function applyTier(i) { G.t = i; Object.assign(Q, { every: 1 }, TIERS[i]); Q.px = Math.min(Q.px, devicePixelRatio || 1); dyn = 1; maxClods = Q.cl; sun.castShadow = Q.sh > 0; if (Q.sh && sun.shadow.mapSize.x !== Q.sh) { sun.shadow.mapSize.set(Q.sh, Q.sh); sun.shadow.map?.dispose(); sun.shadow.map = null; } ground.setDetail(Q.st); resize(); }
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
function paint(dt) { draw(dt); hud(dt); R.shadowMap.autoUpdate = ++nT % Q.every === 0; R.render(scene, cam); drawPops(dt); }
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
A.set('fx', G.fx); A.set('mus', G.mus); applyTier(G.q < 0 ? first() : G.q); drawSet(); placeMachines(); addBots(); loadZone(S.k, saved); equip(); shown = S.money; if (S.time > 5) $('go').textContent = 'Continuer';
setInterval(() => { if (state === 'play' && !paused) save(); }, 8000); addEventListener('pagehide', () => { if (state === 'play') save(); });
document.addEventListener('visibilitychange', () => { A.suspend(document.hidden); lastT = 0; if (document.hidden && state === 'play') save(); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (state === 'play') save(); setTimeout(() => location.reload(), 300); });
if (location.hash === '#test') window.game = { get S() { return S; }, P, view, input, step, paint, ground, E, G, Q, start, equip, addBots, placeMachines, loadZone, applyTier, panel, jump, bots, items, clods, setView, info: R.info, get state() { return state; }, beam, cam, scene, stars, next() { loadZone(S.k); state = 'play'; }, get Z() { return Z; }, set tab(t) { tab = t; }, save, R };
else requestAnimationFrame(frame);
