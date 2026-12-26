// Les machines autonomes : moissonneuses, cyclones et satellites. Elles choisissent leurs secteurs toutes seules.
import * as T from '../lib/three.module.min.js';
import * as M from './models.js';
import * as E from './eco.js';
import { harvester, harvRoll, turbine, funnel, satellite } from './geants.js';
import { sectorOf, curve } from './world.js';

const KINDS = ['moiss', 'cyclone', 'sat'], ALT = 34; // altitude des satellites
const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-m, Math.min(m, d)); };

export function makeAutos(g) {
  const { scene, ground, P, mat } = g, L = []; let time = 0;
  const two = (geos, n) => [new M.Batch(scene, geos[0], n), new M.Batch(scene, geos[1], n, false, M.mats.glow)], add = (b, m) => { b[0].add(m); b[1].add(m); };
  const see = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }), harvB = two(harvester(), 8), rollB = new M.Batch(scene, harvRoll(), 8), turbB = two(turbine(), 6), funB = new M.Batch(scene, funnel(), 14, false, see, true), satB = two(satellite(), 6);
  const ray = new T.CylinderGeometry(0.12, 1, 1, 18, 1, true).translate(0, 0.5, 0); { const p = ray.attributes.position, a = []; for (let i = 0; i < p.count; i++) a.push(0.35, 0.85, 1, p.getY(i) > 0.5 ? 0.5 : 0.24); ray.setAttribute('color', new T.Float32BufferAttribute(a, 4)); } const rayB = new M.Batch(scene, ray, 6, false, see);
  const spot = new M.Batch(scene, M.part(new T.TorusGeometry(1, 0.05, 6, 40).rotateX(Math.PI / 2), '#7fe6ff'), 6, false, M.mats.glow);

  function refill() { for (const k of KINDS) while (L.filter(u => u.k === k).length < E.lv(g.S, k)) { const a = Math.random() * 6.28, d = k === 'moiss' ? 10 : 14; L.push({ k, x: P.x + Math.sin(a) * d, z: P.z + Math.cos(a) * d, a, s: null, W: [], m: 0, n: 0, t: null, late: 0, ph: Math.random() * 6, y: 0 }); } }
  // Secteur suivant : la moissonneuse élargit la zone propre autour de la base, les autres restent près de toi
  function pick(u) {
    const home = u.k === 'moiss', cx = home ? 0 : sectorOf(P.x), cz = home ? 0 : sectorOf(P.z), busy = new Set(L.filter(o => o !== u && o.s).map(o => o.s.join())); let best = null, bd = 1e9;
    for (let d = home ? g.S.crowns : 0, n = 0; n < 40 && (!best || n < 3); d++, n++) for (const [i, j] of E.ringOf(d)) { const x = cx + i, z = cz + j; if (ground.isDone(x, z) || busy.has(`${x},${z}`) || g.waves.some(w => w.s.sx === x && w.s.sz === z)) continue; const c = d * 26 + Math.hypot(x * E.SEC - u.x, z * E.SEC - u.z); if (c < bd) { bd = c; best = [x, z]; } }
    u.s = best; u.W = []; u.late = 0; if (!best || u.k === 'cyclone') return;
    const X = best[0] * E.SEC, Z = best[1] * E.SEC, hw = E.AUTO[u.k].hw(g.S), n = Math.max(1, Math.ceil(E.SEC / (hw * 1.9))), f = Math.random() < 0.5, o = u.k === 'moiss' ? 17 : 15, s = (f ? u.x > X : u.z > Z) ? -1 : 1, e = (f ? u.z > Z : u.x > X) ? 1 : -1;
    for (let i = 0; i < n; i++) { const q = s * (-16 + (i + 0.5) * E.SEC / n), r = (i % 2 ? -e : e) * o; for (const v of [r, -r]) u.W.push(f ? { x: X + q, z: Z + v } : { x: X + v, z: Z + q }); }
  }
  function sold(u) { if (u.m > 0) g.ship(u.x, u.z, u.y + 1.4, u.m); u.m = u.n = 0; }
  function stepOne(u, dt) {
    const A = E.AUTO[u.k], hw = A.hw(g.S), v0 = A.v(g.S), low = u.k === 'moiss'; if (!low && Math.hypot(u.x - P.x, u.z - P.z) > 420) { u.x = P.x + Math.random() * 60 - 30; u.z = P.z + Math.random() * 60 - 30; u.s = null; } // trop loin : il te rejoint
    if (!u.s || ground.isDone(...u.s)) { sold(u); pick(u); if (!u.s) return; }
    if (!u.t) { u.t = u.W.shift() || ground.nearest(u.s[0], u.s[1], u.x + Math.sin(u.a) * 2, u.z + Math.cos(u.a) * 2, 0.2); if (!u.t) { u.s = null; return; } u.stuck = 0; }
    u.late += dt; u.stuck += dt; const dx = u.t.x - u.x, dz = u.t.z - u.z, q = Math.hypot(dx, dz), want = Math.atan2(dx, dz); if (q < Math.max(0.5, v0 * dt * 1.5) || u.stuck > 9 + q / v0 * 2) { u.t = null; return; }
    const far = q > 45, v = v0 * (far ? 3 : 1) * (low ? Math.max(0.15, Math.cos(u.a - want)) : 1); u.v = v; u.ph += v * dt;
    if (low) { u.a = turn(u.a, want, 2.8 * dt); u.x += Math.sin(u.a) * Math.min(v * dt, q); u.z += Math.cos(u.a) * Math.min(v * dt, q); } else { u.a = turn(u.a, want, 5 * dt); u.x += dx / q * Math.min(v * dt, q); u.z += dz / q * Math.min(v * dt, q); }
    const y = ground.height(u.x, u.z); u.y = low ? y : u.y + (y - u.y) * Math.min(1, dt * 5); const w = E.dustG(g.S), take = (s, n) => { const k = n * w * s.rich; u.m += k; u.n += n; g.S.mass += k; g.hit.add(s); };
    let got = 0; if (low) { const f = hw * 0.5 + 0.4, fx = Math.sin(u.a), fz = Math.cos(u.a); got = (hw > 3 ? ground.mow(u.x + fx * f, u.z + fz * f, fx, fz, hw, 0.6 + v * dt, take) : ground.sweep(u.x + fx * f, u.z + fz * f, fx, fz, hw, 0.6, take)); } else if (!far || u.k === 'cyclone') { u.tk = (u.tk || 0) + 1; if (u.tk % 2) got = ground.ring(u.x, u.z, hw, take); }
    if (got) { g.S.area += got; if (Math.hypot(u.x - P.x, u.z - P.z) < 70) for (let i = 0; i < 2; i++) { const an = low ? u.a + (Math.random() - 0.5) : Math.random() * 6.28, d = low ? hw * 0.5 : hw, x = u.x + Math.sin(an) * d, z = u.z + Math.cos(an) * d; g.clod(x, y + 0.1, z, Math.cos(an) * 5, 2 + Math.random() * 4, -Math.sin(an) * 5, 0.06 + hw * 0.02, -1); if (Math.random() < 0.3) g.puff(x, y + 0.4, z, 0, 1, 0, 0.8 + hw * 0.3, 0.8, g.dustC, 0.22); } }
    if (u.k === 'cyclone' && u.tk % 6 === 0) { const c = E.cap(g.S), R = hw + 1; for (const l of [...g.around.loot]) if (l.k >= 1 && !l.res && l.w <= c && Math.hypot(l.x - u.x, l.z - u.z) < R + l.s * 0.5) g.grab(l, { get x() { return u.x; }, get z() { return u.z; }, get y() { return u.y + hw * 1.9 + 1; } }); }
    if (u.n > hw * v0 * 14) sold(u); if (u.late > 90) u.s = null;
  }
  function step(dt) { time += dt; refill(); for (const u of L) stepOne(u, dt); }

  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3(), _r = new T.Quaternion(), XX = new T.Vector3(1, 0, 0), UP = new T.Vector3(0, 1, 0), col = new T.Color();
  const long = (x, y, z, a, sx, sy) => _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(UP, a), _s.set(sx, sy, sx));
  function draw() {
    const all = [...harvB, rollB, ...turbB, funB, ...satB, rayB, spot], R = g.far(); for (const b of all) b.begin(); col.copy(g.dustC).multiplyScalar(1.5).addScalar(0.12);
    for (const u of L) {
      const d = Math.hypot(u.x - P.x, u.z - P.z); if (d > R) continue; const y = u.y - curve(d), hw = E.AUTO[u.k].hw(g.S);
      if (u.k === 'moiss') { const s = hw / 2, m = mat(u.x, y, u.z, u.a, s, 0, Math.sin(time * 11 + u.ph) * 0.006); add(harvB, m); _p.set(0, 0.55, 1.95).multiplyScalar(s).applyAxisAngle(UP, u.a); _q.setFromAxisAngle(UP, u.a).multiply(_r.setFromAxisAngle(XX, u.ph * 1.6 / s)); rollB.add(_m.compose(_p.add(_s.set(u.x, y, u.z)), _q, _s.set(s, s, s))); }
      if (u.k === 'cyclone') { const h = hw * 1.9 + 1.2, w = Math.sin(time * 1.7 + u.ph) * 0.1; add(turbB, mat(u.x, y + h, u.z, u.a, 0.55 + hw * 0.22, 0.12, w)); funB.add(long(u.x, y + 0.05, u.z, -time * 7 - u.ph, hw, h), col); funB.add(long(u.x, y + 0.05, u.z, -time * 4.2, hw * 0.72, h * 0.96), col); }
      if (u.k === 'sat') { const s = 0.9 + hw * 0.22; add(satB, mat(u.x, y + ALT, u.z, u.a, s, 0.1)); rayB.add(long(u.x, y - 0.3, u.z, time, hw * (0.92 + Math.sin(time * 9) * 0.05), ALT - 1.2 * s)); spot.add(long(u.x, y + 0.12, u.z, 0, hw, 1)); }
    }
    const v = g.vortex; if (v) { funB.add(long(v.x, v.y, v.z, -time * 8, v.r, v.h), col); funB.add(long(v.x, v.y, v.z, -time * 5, v.r * 0.7, v.h), col); }
    for (const b of all) b.end();
  }
  return { list: L, step, draw };
}
