// Les robots aspirateurs à poser, leurs stations, les tapis roulants et les drones.
import * as T from '../lib/three.module.min.js';
import * as M from './models.js';
import * as C from './choses.js';
import * as E from './eco.js';
import { sectorOf, curve, PAD } from './world.js';

const STEP = 2.2, SPEED = 6, AUTO = 30; // longueur d'un tronçon de tapis (m), vitesse des paquets (m/s), délai avant qu'un tapis se relie tout seul (s)
const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-m, Math.min(m, d)); };
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r;

export function makeFleet(g) { // g : accès au jeu (partie, joueur, sol, argent, effets)
  const { scene, ground, P, mat } = g, docks = [], drones = []; let tow = null, beltOld = null, time = 0;
  const two = (geos, n, sh = true) => [new M.Batch(scene, geos[0], n, sh), new M.Batch(scene, geos[1], n, false, M.mats.glow)];
  const puckB = two(C.puck(), 24), dockB = two(C.dock(), 24), droneB = two(C.drone(), 12), fillB = new M.Batch(scene, C.dockFill(), 24, false, M.mats.glow), segB = new M.Batch(scene, C.beltSeg(), 700), legB = new M.Batch(scene, C.beltLeg(), 700), baleB = new M.Batch(scene, C.bale(), 260);
  const tex = g.beltTex.clone(); tex.repeat.set(1, 1); tex.needsUpdate = true; const topG = new T.PlaneGeometry(0.7, 1).rotateX(-Math.PI / 2); { const u = topG.attributes.uv, p = topG.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getZ(i) * 2.7, p.getX(i)); } const topB = new M.Batch(scene, topG, 700, false, new T.MeshLambertMaterial({ map: tex }));
  const rayG = new T.CylinderGeometry(0.12, 0.6, 1, 10, 1, true).translate(0, -0.5, 0); { const p = rayG.attributes.position, a = []; for (let i = 0; i < p.count; i++) a.push(0.2, 0.95, 0.75, p.getY(i) < -0.5 ? 0.05 : 0.6); rayG.setAttribute('color', new T.Float32BufferAttribute(a, 4)); } const rayB = new M.Batch(scene, rayG, 12, false, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));

  // ----- stations --------------------------------------------------------------
  const lid = d => ({ x: d.x + Math.sin(d.a) * 0.75, z: d.z + Math.cos(d.a) * 0.75 }); // où le robot se gare
  function addDock(o) { const d = { x: o.x, z: o.z, a: o.a || 0, g: o.g || 0, m: o.m || 0, p: [], l: !!o.l, q: [], tick: 0, full: false, wait: AUTO, plan: null, grow: 0 }, h = lid(d); for (let i = 0; i < (o.p || []).length; i += 2) { const [a, b] = d.p.at(-1) || [o.x, o.z], x = o.p[i], z = o.p[i + 1], n = Math.max(1, Math.round(Math.hypot(x - a, z - b) / STEP)); for (let k = 1; k <= n; k++) d.p.push([a + (x - a) * k / n, b + (z - b) * k / n]); } d.bot = { ...h, a: d.a, m: 0, g: 0, t: null, s: null, mode: 'go', wait: 0.6, stuck: 0 }; measure(d); docks.push(d); return d; }
  function measure(d) { d.cor = null; d.cum = [0]; let l = 0, x = d.x, z = d.z; for (const [a, b] of d.p) { l += Math.hypot(a - x, b - z); d.cum.push(l); x = a; z = b; } d.len = l; beltOld = null; }
  const left = () => E.stock(g.S) - docks.length;
  function put() { const a = P.a + Math.PI, r = g.rad() + 1.8, d = addDock({ x: P.x + Math.sin(P.a) * r, z: P.z + Math.cos(P.a) * r, a }); g.play('buy'); for (let i = 0; i < 16; i++) g.puff(d.x, ground.height(d.x, d.z) + 0.3, d.z, Math.sin(i) * 3, 1, Math.cos(i) * 3, 1, 0.7, g.dustC, 0.3); g.hint('Il nettoie ce secteur, puis les voisins. Son tapis se reliera tout seul dans 30 s, ou tire-le toi-même', 7); g.save(); }
  function take(d) { cash(d, 1); docks.splice(docks.indexOf(d), 1); if (tow === d) tow = null; beltOld = null; g.play('tick', 5); g.save(); }
  function cash(d, all) { let v = d.g; d.g = d.m = 0; if (all) { v += d.bot.g; for (const q of d.q) v += q.g; d.q = []; } if (v > 0) { g.pop('+' + E.fmt(g.sell(v)), d.x, ground.height(d.x, d.z) + 3, d.z); g.play('cash', 4); } }

  // ----- tapis : on le tire en marchant, il se relie à la base ou à un tapis déjà relié --------------
  function pull(d) { if (tow) { tow.p = []; tow.l = false; tow.wait = AUTO; measure(tow); } tow = d; if (!d) return; d.plan = null; d.p = []; d.l = false; for (const q of d.q) d.g += q.g; d.q = []; measure(d); g.play('tick', 2); g.hint('Marche jusqu’à la base : le tapis se déroule derrière toi', 5); }
  function stepTow() {
    const d = tow, L = d.p, last = L.at(-1) || [d.x, d.z], q = Math.hypot(P.x - last[0], P.z - last[1]); if (q < STEP) return; const prev = L.length > 1 ? L.at(-2) : L.length ? [d.x, d.z] : null;
    if (prev && Math.hypot(P.x - prev[0], P.z - prev[1]) < STEP) { L.pop(); measure(d); return; } // demi-tour : le tapis se rembobine
    for (let k = 1, n = Math.floor(q / STEP); k <= n; k++) L.push([last[0] + (P.x - last[0]) * k * STEP / q, last[1] + (P.z - last[1]) * k * STEP / q]); g.play('tick', L.length % 12, 0.03);
    const [x, z] = L.at(-1), h = Math.hypot(x, z); let ok = false;
    if (h < PAD + 1.6) { L.push([x / h * 5.6, z / h * 5.6]); ok = true; } else for (const o of docks) { if (o === d || !o.l) continue; if (Math.hypot(o.x - x, o.z - z) < 3.4) { L.push([o.x, o.z], ...o.p); ok = true; break; } const k = o.p.findIndex(p => Math.hypot(p[0] - x, p[1] - z) < 2); if (k >= 0) { L.push(...o.p.slice(k)); ok = true; break; } }
    measure(d); if (ok) { tow = null; linked(d); }
  }
  function linked(d) { d.l = true; d.plan = null; measure(d); g.S.tuto |= 32; if (near(d, P, 160)) { g.banner('Tapis relié !', `${Math.round(d.len)} m jusqu’à la base. La station se vide toute seule`); g.play('buy'); } g.save(); }
  // Au bout de 30 s, la station déroule son tapis toute seule, vers la base ou le tapis relié le plus proche
  function route(d) {
    let to = null, tail = [], bd = Math.hypot(d.x, d.z) - 5.6; for (const o of docks) { if (o === d || !o.l) continue; const q = Math.hypot(o.x - d.x, o.z - d.z); if (q < bd) { bd = q; to = [o.x, o.z]; tail = o.p; } o.p.forEach((p, i) => { const e = Math.hypot(p[0] - d.x, p[1] - d.z); if (e < bd) { bd = e; to = p; tail = o.p.slice(i + 1); } }); }
    if (!to) { const h = Math.hypot(d.x, d.z) || 1; to = [d.x / h * 5.6, d.z / h * 5.6]; } const L = [], n = Math.max(1, Math.round(Math.hypot(to[0] - d.x, to[1] - d.z) / STEP));
    for (let k = 1; k < n; k++) { let x = d.x + (to[0] - d.x) * k / n, z = d.z + (to[1] - d.z) * k / n; for (const o of ground.things(sectorOf(x), sectorOf(z)).rocks) { const a = x - o.x, b = z - o.z, q = Math.hypot(a, b) || 0.01, m = o.r + 0.7; if (q < m) { x = o.x + a / q * m; z = o.z + b / q * m; } } L.push([x, z]); }
    d.plan = [...L, to]; d.tail = tail; d.p = []; d.grow = 0; measure(d);
  }
  function stepAuto(d, dt) {
    if (d.l || tow === d) return; if (!d.plan) { if ((d.wait -= dt) <= 0) { for (const q of d.q) d.g += q.g; d.q = []; route(d); if (near(d, P, 60)) { g.hint('La station déroule son tapis toute seule', 4); g.play('tick', 2); } } return; }
    d.grow += Math.max(16, d.plan.length * STEP / 8) * dt / STEP; let k = 0; while (d.p.length < d.plan.length && d.p.length < d.grow) { d.p.push(d.plan[d.p.length]); k = 1; } if (k) { measure(d); if (near({ x: d.p.at(-1)[0], z: d.p.at(-1)[1] }, P, 50)) g.play('tick', d.p.length % 12, 0.03); } if (d.p.length >= d.plan.length) { d.p.push(...d.tail); linked(d); }
  }
  const along = (d, s) => { let i = 1; while (i < d.cum.length - 1 && d.cum[i] < s) i++; const a = i > 1 ? d.p[i - 2] : [d.x, d.z], b = d.p[i - 1] || a, k = (s - d.cum[i - 1]) / (d.cum[i] - d.cum[i - 1] || 1); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k }; };
  function stepDock(d, dt) {
    stepAuto(d, dt);
    if (d.l) { d.tick -= dt; if (d.g > 0 && d.tick <= 0) { d.tick = Math.max(0.35, d.len / SPEED / 36); const k = d.m > 14 ? Math.max(14 / d.m, 0.12) : 1, v = d.g * k; d.g -= v; d.m -= d.m * k; d.q.push({ s: 0, g: v }); } }
    for (let i = d.q.length; i--;) { const q = d.q[i]; q.s += SPEED * dt; if (q.s < d.len) continue; d.q.splice(i, 1); const v = g.sell(q.g); g.fan(); if (Math.hypot(P.x, P.z) < 26) { const e = d.p.at(-1); g.pop('+' + E.fmt(v), e[0], 2, e[1], '#cfe0ff'); g.play('cash', i % 5, 0.2); } }
    if (d.g > 0 && near(P, d, 3 + (E.OBJ[g.S.tool].r || 0.4)) && !d.l) cash(d);
  }

  // ----- robots ------------------------------------------------------------------
  function assign(d) { // le secteur de la station, puis les voisins, de proche en proche
    const b = d.bot, sx = sectorOf(d.x), sz = sectorOf(d.z); b.s = b.t = null; let r0 = d.r0 || 0;
    for (let r = r0; r < r0 + 14; r++) { let best = null, bd = 1e9; for (const [i, j] of E.ringOf(r)) { const x = sx + i, z = sz + j; if (ground.isDone(x, z) || g.waves.some(w => w.s.sx === x && w.s.sz === z)) continue; const n = docks.filter(o => o !== d && o.bot.s && o.bot.s[0] === x && o.bot.s[1] === z).length, c = Math.hypot(x * E.SEC - b.x, z * E.SEC - b.z) + n * 60; if (c < bd) { bd = c; best = [x, z]; } } if (best) { b.s = best; d.r0 = r; return; } }
  }
  function stepBot(d, dt, sp, hw, cap) {
    const b = d.bot; b.wait -= dt; if (b.mode === 'dump') { b.a = turn(b.a, d.a, 5 * dt); if (d.m >= cap * 5) { d.full = true; return; } d.full = false; if (b.wait > 0) return; d.g += b.g; d.m += b.m; b.g = b.m = 0; b.mode = 'go'; b.t = null; }
    let to; if (b.m >= cap) { b.mode = 'home'; to = lid(d); } else {
      if (!b.s || ground.isDone(...b.s)) { assign(d); if (!b.s) { b.mode = 'home'; to = lid(d); } }
      if (b.s) { b.mode = 'go'; if (!b.t || (b.wait <= 0 && ground.dust(b.t.x, b.t.z) < 0.3)) { if (b.wait > 0) return; b.t = ground.nearest(b.s[0], b.s[1], b.x + Math.sin(b.a), b.z + Math.cos(b.a), 0.2, docks.filter(o => o !== d && o.bot.t).map(o => o.bot.t)); b.wait = 0.3; b.stuck = 0; if (!b.t) { b.s = null; return; } } to = b.t; }
    }
    const dx = to.x - b.x, dz = to.z - b.z, q = Math.hypot(dx, dz); if (b.mode === 'home') { if (q < 0.3) { if (b.m > 0) { b.mode = 'dump'; b.wait = 0.9; } return; } } else { b.stuck += dt; if (q < 0.3 || b.stuck > 12 + q) { b.t = null; return; } }
    const w = Math.atan2(dx, dz); b.a = turn(b.a, w, 4.5 * dt); const al = Math.cos(b.a - w), v = sp * Math.max(0.1, al) * (b.mode === 'home' ? 2.4 : q > 10 ? 1.8 : 1), fx = Math.sin(b.a), fz = Math.cos(b.a); b.v = v; b.x += fx * Math.min(v * dt, q); b.z += fz * Math.min(v * dt, q);
    for (const o of ground.things(sectorOf(b.x), sectorOf(b.z)).rocks) { const ex = b.x - o.x, ez = b.z - o.z, r = Math.hypot(ex, ez), m = o.r + 0.6; if (r < m && r > 0.01) { b.x += ex / r * (m - r) + ez / r * dt * 1.5; b.z += ez / r * (m - r) - ex / r * dt * 1.5; } }
    if (b.m < cap) { const u = E.dustG(g.S), got = ground.sweep(b.x + fx * 0.3, b.z + fz * 0.3, fx, fz, hw, 0.4, (s, n) => { b.g += n * u * s.rich; b.m += n; g.S.mass += n * u * s.rich; g.hit.add(s); }); if (got) { g.S.area += got; if (Math.random() < got * 6 && near(b, P, 36)) g.clod(b.x + (Math.random() - 0.5) * hw * fz, ground.height(b.x, b.z), b.z - (Math.random() - 0.5) * hw * fx, fx, 1.4, fz, 0.07, -1); } }
  }

  // ----- drones : ils rapportent le butin que tu peux soulever -------------------------
  function stepDrones(dt) {
    const n = E.drones(g.S); while (drones.length < n) drones.push({ x: P.x, y: P.y + 5, z: P.z, vx: 0, vz: 0, t: null, k: 0, a: 0 }); const R = E.droneR(E.lv(g.S, 'dvit')), V = E.droneV(g.S), cap = E.cap(g.S);
    drones.forEach((o, i) => {
      if (o.t && (o.t.got || !g.around.loot.includes(o.t))) o.t = null; o.wait = (o.wait || 0) - dt;
      if (!o.t && o.wait <= 0) { o.wait = 0.25; let bd = 1e9; for (const l of g.around.loot) { if (l.got || l.res || l.w > cap || l.k < 1 || !near(l, P, R * (1 + g.size()))) continue; const d = Math.hypot(l.x - o.x, l.z - o.z) * (1.3 - 0.6 * l.w / cap); if (d < bd) { bd = d; o.t = l; } } if (o.t) { o.t.res = 1; o.k = 0; } }
      const an = time * 0.5 + i * 6.283 / n, h = 3.4 + (E.OBJ[g.S.tool].cam || 7) * (g.size() ? 0.3 : 0.12), to = o.t || { x: P.x + Math.sin(an) * h, z: P.z + Math.cos(an) * h }, dx = to.x - o.x, dz = to.z - o.z, d = Math.hypot(dx, dz), v = Math.min(V + g.top(), d * 3.5), k = 1 - Math.exp(-dt * 6);
      o.vx += (dx / (d || 1) * v - o.vx) * k; o.vz += (dz / (d || 1) * v - o.vz) * k; o.x += o.vx * dt; o.z += o.vz * dt; const gy = ground.height(o.x, o.z); o.y += ((o.t && d < 4 ? gy + 1.9 + o.t.s : Math.max(gy + 3.6, P.y + 3.4 + g.size() * 14)) + Math.sin(time * 2 + i) * 0.15 - o.y) * (1 - Math.exp(-dt * 4)); if (d > 0.5) o.a = turn(o.a, Math.atan2(dx, dz), 6 * dt);
      if (o.t && d < 1.1) { o.k += dt * 3.2; if (o.k >= 1) { g.grab(o.t, o); o.t = null; } } if (d > 160 + g.size() * 60) { o.x = P.x; o.z = P.z; }
    });
  }

  function step(dt) { time += dt; if (tow) stepTow(); const sp = E.botV(g.S), hw = E.botW(g.S) / 2, cap = E.botBag(g.S); for (const d of docks) { stepBot(d, dt, sp, hw, cap); stepDock(d, dt); } stepDrones(dt); }

  // ----- dessin --------------------------------------------------------------------
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _a = new T.Vector3(), _b = new T.Vector3(), _s = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
  const gy = (x, z) => ground.height(x, z) - curve(Math.hypot(x - P.x, z - P.z));
  function drawBelts() {
    if (beltOld && near(beltOld, P, 5)) return; beltOld = { x: P.x, z: P.z }; const seen = new Set(); for (const b of [segB, legB, topB]) b.begin();
    for (const d of docks) { let x = d.x - Math.sin(d.a) * 0.9, z = d.z - Math.cos(d.a) * 0.9; for (const [a, c] of d.p) { if (Math.abs(a - P.x) > 125 || Math.abs(c - P.z) > 125) { x = a; z = c; continue; } const k = `${Math.round(a * 5)},${Math.round(c * 5)}`; if (!seen.has(k)) { seen.add(k); if (near({ x: a, z: c }, P, 120)) { _a.set(x, gy(x, z) + 0.7, z); _b.set(a, gy(a, c) + 0.7, c); const L = _s.copy(_b).sub(_a).length(); _q.setFromUnitVectors(Z, _s.multiplyScalar(1 / (L || 1))); const e = new T.Euler().setFromQuaternion(_q, 'YXZ'); e.z = 0; e.y = Math.atan2(a - x, c - z); _q.setFromEuler(e); _m.compose(_a.clone().lerp(_b, 0.5), _q, _s.set(1, 1, L * 1.03)); segB.add(_m); _m.compose(_a.clone().lerp(_b, 0.5).setY((_a.y + _b.y) / 2 + 0.01), _q, _s.set(1, 1, L * 1.03)); topB.add(_m); _m.compose(_b.setY(_b.y - 0.05), _q.setFromAxisAngle(_a.set(0, 1, 0), e.y), _s.set(1, 1, 1)); legB.add(_m); } } x = a; z = c; } }
    for (const b of [segB, legB, topB]) b.end();
  }
  function draw(dt) {
    drawBelts(); tex.offset.x -= SPEED * dt * 2.7 / STEP; for (const b of [...puckB, ...dockB, ...droneB, fillB, baleB, rayB]) b.begin(); const cap = E.botBag(g.S) * 5, bs = Math.min(2, E.botW(g.S) / 1.5);
    for (const d of docks) {
      if (near(d, P, Math.max(130, g.far()))) { const y = gy(d.x, d.z), m = mat(d.x, y - 0.05, d.z, d.a); dockB[0].add(m); dockB[1].add(m); const k = Math.min(1, d.m / cap); if (k > 0.01) { _m.compose(_a.set(d.x + Math.sin(d.a) * 0.02, y + 0.72, d.z + Math.cos(d.a) * 0.02), _q.setFromAxisAngle(_b.set(0, 1, 0), d.a), _s.set(1, 0.78 * k, 1)); fillB.add(_m); } }
      const b = d.bot; if (near(b, P, 110)) { const y = ground.floor(b.x, b.z) - curve(Math.hypot(b.x - P.x, b.z - P.z)), m = mat(b.x, y + (b.mode === 'dump' ? 0.12 : 0), b.z, b.a, bs, 0, Math.sin(time * 14 + d.x) * 0.012); puckB[0].add(m); puckB[1].add(m); }
      for (const q of d.q) { const p = along(d, q.s); if (near(p, P, 80)) baleB.add(mat(p.x, gy(p.x, p.z) + 0.7, p.z, q.s * 0.1)); }
    }
    for (const o of drones) { const y = o.y, m = mat(o.x, y, o.z, o.a, 1.15 * (1 + g.size()), Math.min(0.35, Math.hypot(o.vx, o.vz) * 0.02)); droneB[0].add(m); droneB[1].add(m); if (o.k > 0 && o.t) { _m.compose(_a.set(o.x, y - 0.3, o.z), _q.identity(), _s.set(1.6, Math.max(0.3, y - ground.height(o.x, o.z)), 1.6)); rayB.add(_m); } }
    for (const b of [...puckB, ...dockB, ...droneB, fillB, baleB, rayB]) b.end();
  }
  // Boutons proposés selon l'endroit
  function actions() {
    if (tow) return [['Lâcher le tapis', () => pull(null)]]; const r = 3.4 + g.rad(), d = g.size() ? null : docks.find(o => near(o, P, r)), L = [];
    if (d) { L.push([d.l ? 'Refaire le tapis' : 'Tirer le tapis', () => pull(d), d.l || d.plan ? 0 : Math.ceil(d.wait)], ['Reprendre le robot', () => take(d)]); } else if (left() > 0 && Math.hypot(P.x, P.z) > PAD + 4 + (g.size() ? r : 0)) L.push([`Poser un robot (${left()})`, put]); return L;
  }
  // Un tapis droit ne garde que ses coins dans la sauvegarde
  function corners(d) {
    const L = [[d.x, d.z], ...d.p], o = []; let a = 0; while (a < L.length - 1) { let b = a + 1; for (; b < L.length - 1 && b - a < 400; b++) { const [x, z] = L[a], [u, v] = L[b + 1], q = Math.hypot(u - x, v - z) || 1; let ok = 1; for (let i = a + 1; i <= b && ok; i += Math.max(1, (b - a) >> 4)) if (Math.abs((L[i][0] - x) * (v - z) - (L[i][1] - z) * (u - x)) / q > 0.15) ok = 0; if (!ok || Math.abs((L[b][0] - x) * (v - z) - (L[b][1] - z) * (u - x)) / q > 0.15) break; } o.push(...L[b]); a = b; }
    return o.map(v => +v.toFixed(1));
  }
  const save = () => docks.map(d => ({ x: +d.x.toFixed(1), z: +d.z.toFixed(1), a: +d.a.toFixed(2), g: d.g + d.bot.g + d.q.reduce((a, q) => a + q.g, 0), m: d.m, l: d.l ? 1 : 0, p: d.l ? d.cor ??= corners(d) : [] }));
  for (const o of g.S.docks || []) if (docks.length < E.stock(g.S)) addDock(o);
  return { docks, drones, step, draw, actions, save, left, redraw() { beltOld = null; }, get tow() { return tow; } };
}
