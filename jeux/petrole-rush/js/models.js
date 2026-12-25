// Tous les modèles 3D sont construits par le code (aucun fichier externe).
import * as T from '../lib/three.module.min.js';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

// Ombres douces à 5 lectures au lieu de 17 par pixel.
{ const C = T.ShaderChunk, k = 'shadowmap_pars_fragment', t = C[k], a = t.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = t.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a && t.slice(a, b).includes('texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z )')) C[k] = t.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
    vec2 px = vec2( 1.0 ) / shadowMapSize * shadowRadius;
    shadow = ( texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( .9, .35 ) * px, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( -.35, .9 ) * px, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( -.9, -.35 ) * px, shadowCoord.z ) + texture2DCompare( shadowMap, shadowCoord.xy + vec2( .35, -.9 ) * px, shadowCoord.z ) ) * .2;
  ` + t.slice(b); else console.info('ombres : filtre par défaut'); }
export const mats = {};
export function initMaterials() {
  mats.main = new T.MeshLambertMaterial({ vertexColors: true }); // éclairage simple : bien moins cher par pixel
  mats.shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.1 });
  mats.glass = new T.MeshStandardMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.6, depthWrite: false });
  mats.outline = outlineMat(0.032);
  mats.thin = outlineMat(0.02);
}
function outlineMat(w) {
  const m = new T.MeshBasicMaterial({ color: 0x1b1a22, side: T.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 sn;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + sn * ${w.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'ol' + w;
  return m;
}
// --- petites briques -------------------------------------------------------
export const rbox = (w, h, d, r = 0.08, s = 2) => new RoundedBoxGeometry(w, h, d, s, r);
export const cyl = (a, b, h, n = 14, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open);
export const bx = (w, h, d) => new T.BoxGeometry(w, h, d);
export const sph = (r, a = 12, b = 9) => new T.SphereGeometry(r, a, b);
export const cap = (r, l, n = 8) => new T.CapsuleGeometry(r, l, 2, n);
export const tor = (R, r, a = 8, b = 26) => new T.TorusGeometry(R, r, a, b);

export function part(g, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  g = g.index ? g.toNonIndexed() : g.clone();
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...scale)));
  const p = g.attributes.position, n = g.attributes.normal, c = new T.Color(color), N = p.count;
  const col = new Float32Array(N * 3), sn = new Float32Array(N * 3), map = new Map(), keys = [];
  for (let i = 0; i < N; i++) {
    c.toArray(col, i * 3);
    const k = `${Math.round(p.getX(i) * 500)},${Math.round(p.getY(i) * 500)},${Math.round(p.getZ(i) * 500)}`; keys.push(k);
    const v = map.get(k) || map.set(k, new T.Vector3()).get(k);
    v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i);
  }
  map.forEach(v => v.normalize());
  keys.forEach((k, i) => map.get(k).toArray(sn, i * 3));
  const o = new T.BufferGeometry();
  o.setAttribute('position', p); o.setAttribute('normal', n);
  o.setAttribute('color', new T.BufferAttribute(col, 3)); o.setAttribute('sn', new T.BufferAttribute(sn, 3));
  return o;
}
export function merge(parts) { // fusionne puis indexe : environ 4 fois moins de sommets à calculer
  const K = ['position', 'normal', 'color', 'sn'], out = [[], [], [], []], idx = [], map = new Map();
  for (const p of parts) {
    const A = K.map(k => p.attributes[k].array), N = p.attributes.position.count;
    for (let i = 0; i < N; i++) {
      let key = ''; for (const a of A) key += `${Math.round(a[i * 3] * 400)},${Math.round(a[i * 3 + 1] * 400)},${Math.round(a[i * 3 + 2] * 400)};`;
      let j = map.get(key); if (j === undefined) { j = out[0].length / 3; map.set(key, j); A.forEach((a, n) => out[n].push(a[i * 3], a[i * 3 + 1], a[i * 3 + 2])); }
      idx.push(j);
    }
  }
  const o = new T.BufferGeometry(); K.forEach((k, n) => o.setAttribute(k, new T.Float32BufferAttribute(out[n], 3))); o.setIndex(idx); return o;
}
export function solid(parts, { mat = mats.main, outline = mats.outline, shadow = true } = {}) {
  const g = Array.isArray(parts) ? merge(parts) : parts, m = new T.Mesh(g, mat);
  m.castShadow = shadow; m.receiveShadow = true;
  if (outline) m.add(new T.Mesh(g, outline));
  return m;
}
export function instanced(geo, n, { mat = mats.main, outline = mats.thin, shadow = true } = {}) {
  const m = new T.InstancedMesh(geo, mat, n); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
  if (outline) { const o = new T.InstancedMesh(geo, outline, n); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; m.add(o); m.userData.o = o; }
  return m;
}
// Décor fixe découpé en bandes : la carte ne dessine que celles visibles à l'écran.
export function scatter(scene, geo, items, opt) {
  const g = new Map(); for (const it of items) { const k = Math.floor(it.elements[14] / 12) + ':' + Math.floor(it.elements[12] / 18); (g.get(k) || g.set(k, []).get(k)).push(it); }
  return [...g.values()].map(l => { const m = instanced(geo, l.length, opt); l.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); m.frustumCulled = true; const o = m.userData.o; if (o) { o.boundingSphere = m.boundingSphere; o.frustumCulled = true; } scene.add(m); return m; });
}
// Lot dynamique : on repose toutes les instances à chaque image.
export class Batch {
  constructor(scene, geo, max, opt) { this.m = instanced(geo, max, opt); this.max = max; this.n = 0; this.m.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(this.m); }
  begin() { this.n = 0; }
  add(mat) { if (this.n < this.max) this.m.setMatrixAt(this.n++, mat); }
  end() { this.m.count = this.n; if (this.m.userData.o) this.m.userData.o.count = this.n; const a = this.m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 16); a.needsUpdate = true; this.m.visible = this.n > 0; }
  geo(g) { this.m.geometry = g; if (this.m.userData.o) this.m.userData.o.geometry = g; }
}
// --- marchandises (toutes : 1 x 0.32 x 0.8) --------------------------------
export function goodsGeo(kind, [a, b]) {
  if (kind === 'barrel') return merge([part(cyl(0.36, 0.36, 0.29, 12), a), part(cyl(0.385, 0.385, 0.05, 12), b, [0, 0.08, 0]), part(cyl(0.385, 0.385, 0.05, 12), b, [0, -0.08, 0]), part(cyl(0.07, 0.07, 0.03, 6), '#3a3f48', [0.18, 0.155, 0])]);
  if (kind === 'jar') return merge([part(rbox(0.7, 0.24, 0.7, 0.1, 1), a, [0, -0.04, 0]), part(cyl(0.27, 0.27, 0.09, 10), '#f6efe0', [0, 0.12, 0]), part(bx(0.36, 0.12, 0.02), b, [0, -0.04, 0.355])]);
  if (kind === 'cube') return merge([part(rbox(0.78, 0.31, 0.7, 0.07, 1), a), part(bx(0.5, 0.02, 0.42), b, [0, 0.155, 0])]);
  if (kind === 'disc') return merge([part(cyl(0.4, 0.42, 0.24, 14), a), part(cyl(0.24, 0.24, 0.05, 12), b, [0, 0.13, 0])]);
  if (kind === 'can') {
    const R = a, D = b;
    return merge([part(rbox(0.94, 0.3, 0.72, 0.08, 1), R), part(bx(0.86, 0.05, 0.1), D, [0, 0.145, 0], [0, 0.62, 0]),
      part(bx(0.86, 0.05, 0.1), D, [0, 0.145, 0], [0, -0.62, 0]),
      part(cyl(0.07, 0.07, 0.1, 6), '#ffd05a', [0.36, 0, 0.38], [Math.PI / 2, 0, 0]), part(bx(0.4, 0.09, 0.09), D, [-0.16, 0, 0.4])]);
  }
  if (kind === 'gem') return merge([
    part(new T.OctahedronGeometry(0.42), a, [0, 0, 0], [0, 0.3, 0], [1.1, 0.42, 0.9]),
    part(new T.OctahedronGeometry(0.2), b, [0.3, 0.02, 0.2], [0, 0.8, 0], [1, 0.7, 1])]);
  const g = new T.BoxGeometry(0.96, 0.3, 0.66), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.82, p.getY(i), p.getZ(i) * 0.7);
  g.computeVertexNormals();
  return merge([part(g, a), part(bx(0.46, 0.03, 0.2), b, [0, 0.155, 0])]);
}
export const billGeo = () => { const c = () => new T.CircleGeometry(0.09, 8).rotateX(-Math.PI / 2); return merge([part(bx(0.62, 0.13, 0.36), '#3fce4e'), part(bx(0.15, 0.145, 0.375), '#f4f0a0'), part(c(), '#c8f7b4', [0.19, 0.069, 0]), part(c(), '#c8f7b4', [-0.19, 0.069, 0])]); };
// --- personnages -----------------------------------------------------------
export function customerGeo(S, H, W, hi) {
  const J = '#39465c', c = hi ? 6 : 5, C = (r, l) => hi ? cap(r, l, c) : cyl(r, r, l + r, 5), B = (w, h, d) => hi ? rbox(w, h, d, 0.04, 1) : bx(w, h, d), P = (r, a, b) => hi ? sph(r, a, b) : sph(r, 7, 5);
  const p = [part(C(0.13, 0.32), J, [-0.15, 0.32, 0]), part(C(0.13, 0.32), J, [0.15, 0.32, 0]),
    part(B(0.26, 0.13, 0.36), '#2a2a33', [-0.15, 0.07, 0.05]), part(B(0.26, 0.13, 0.36), '#2a2a33', [0.15, 0.07, 0.05]),
    part(P(0.36, 10, 8), W, [0, 0.93, 0], [0, 0, 0], [1.05, 1.02, 0.72]),
    part(C(0.12, 0.26), S, [-0.41, 0.82, 0.1], [-0.55, 0, -0.3]), part(C(0.12, 0.26), S, [0.41, 0.82, 0.1], [-0.55, 0, 0.3]),
    part(P(0.23, 10, 8), S, [0, 1.42, 0.04]), part(P(0.245, 10, 7), H, [0, 1.49, -0.02], [-0.25, 0, 0], [1, 0.86, 1]),
    part(bx(0.26, 0.09, 0.09), H, [0, 1.33, 0.21]), part(bx(0.05, 0.06, 0.03), '#111', [-0.08, 1.45, 0.265]), part(bx(0.05, 0.06, 0.03), '#111', [0.08, 1.45, 0.265])];
  for (const x of [-0.36, 0.36]) p.push(part(hi ? sph(0.17, 7, 6) : new T.OctahedronGeometry(0.2, 0), W, [x, 1.05, 0]));
  return merge(p);
}
export function makePlayer() {
  const g = new T.Group(), S = '#c98258', B = '#2f9be0', L = '#5cc0f5', J = '#4a3a35';
  const body = new T.Group(); g.add(body);
  body.add(solid([
    part(sph(0.4, 14, 10), B, [0, 1.0, 0], [0, 0, 0], [1.08, 1.02, 0.74]), part(cyl(0.29, 0.27, 0.2, 12), J, [0, 0.68, 0], [0, 0, 0], [1, 1, 0.8]),
    part(sph(0.2, 10, 8), L, [-0.4, 1.14, 0]), part(sph(0.2, 10, 8), L, [0.4, 1.14, 0]), part(rbox(0.12, 0.1, 0.05, 0.02, 1), '#ffcf4a', [0, 0.69, 0.23])]));
  const head = new T.Group(); head.position.y = 1.52; body.add(head);
  head.add(solid([part(sph(0.26, 14, 10), S), part(sph(0.285, 14, 8), L, [0, 0.07, -0.02], [0, 0, 0], [1, 0.8, 1]), part(rbox(0.4, 0.06, 0.28, 0.03, 1), B, [0, 0.05, 0.28], [0.12, 0, 0]),
    part(sph(0.06, 6, 5), B, [0, 0.3, -0.02]), part(sph(0.035, 6, 5), '#15151a', [-0.09, -0.02, 0.24]), part(sph(0.035, 6, 5), '#15151a', [0.09, -0.02, 0.24]),
    part(rbox(0.24, 0.07, 0.07, 0.03, 1), '#5a3526', [0, -0.13, 0.22])]));
  const limb = (x, y, parts) => { const p = new T.Group(); p.position.set(x, y, 0); p.add(solid(parts)); g.add(p); return p; };
  const leg = [part(cap(0.15, 0.3), J, [0, -0.24, 0]), part(rbox(0.28, 0.15, 0.42, 0.06, 1), '#2c2624', [0, -0.52, 0.06])];
  const arm = [part(cap(0.13, 0.3), S, [0, -0.22, 0]), part(sph(0.15, 8, 7), '#f0c048', [0, -0.48, 0])];
  const legs = [limb(-0.17, 0.6, leg), limb(0.17, 0.6, leg)], arms = [limb(-0.47, 1.12, arm), limb(0.47, 1.12, arm)];
  return { g, body, head, legs, arms };
}
// --- décor -----------------------------------------------------------------
export const logGeo = () => merge([part(cyl(0.225, 0.235, 1.25, 8, true), '#d98548', [0, 0.625, 0]), part(cyl(0.2, 0.226, 0.09, 8), '#ffe2a6', [0, 1.29, 0])]);
export const postGeo = () => merge([part(cyl(0.34, 0.36, 2.2, 12), '#d98548', [0, 1.1, 0]), part(cyl(0.3, 0.34, 0.12, 12), '#ffe2a6', [0, 2.25, 0])]);
export const treeGeo = c => merge([part(cyl(0.18, 0.24, 0.7, 5, true), '#8a5a3c', [0, 0.3, 0]),
  part(new T.ConeGeometry(1.08, 1.35, 8), c[0], [0, 1.05, 0]), part(new T.ConeGeometry(0.86, 1.2, 8), c[1], [0, 1.75, 0]), part(new T.ConeGeometry(0.6, 1.05, 8), c[2], [0, 2.45, 0])]);
export function rockGeo(color) {
  const g = new T.IcosahedronGeometry(0.85, 0), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) * (y > 0.3 ? 0.82 : 1.05), y > 0.6 ? 0.68 : y, p.getZ(i) * (y > 0.3 ? 0.82 : 1.05)); }
  g.computeVertexNormals(); return part(g, color);
}
export const crates = () => {
  const one = (x, y, z, r, s) => { const m = new T.Group(); const a = [part(rbox(1, 1, 1, 0.04, 1), '#a9743f')];
    for (const [X, Y, Z, w, h, d] of [[0, 0.42, 0.5, 1.04, 0.16, 0.08], [0, -0.42, 0.5, 1.04, 0.16, 0.08], [0.5, 0.42, 0, 0.08, 0.16, 1.04], [0.5, -0.42, 0, 0.08, 0.16, 1.04], [-0.42, 0, 0.5, 0.16, 1, 0.08], [0.42, 0, 0.5, 0.16, 1, 0.08], [0, 0.5, 0.42, 1.04, 0.08, 0.16], [0, 0.5, -0.42, 1.04, 0.08, 0.16]]) a.push(part(rbox(w, h, d, 0.02, 1), '#d3a062', [X, Y, Z]));
    a.push(part(rbox(1.15, 0.14, 0.06, 0.02, 1), '#d3a062', [0, 0, 0.5], [0, 0, 0.75])); m.add(solid(a)); m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(s); return m; };
  const g = new T.Group(); g.add(one(0, 0.45, 0, 0.2, 0.9), one(-1.05, 0.4, 0.2, -0.3, 0.8), one(-0.45, 1.2, 0.05, 0.5, 0.75)); return g;
};
export function makeCounter(locked) {
  const g = new T.Group(), a = locked ? '#8d949c' : '#d9713a', b = locked ? '#747b84' : '#b2562a';
  g.add(solid([part(rbox(2.7, 0.2, 1.15, 0.05, 1), a, [0, 0.92, 0]), ...[[-1.15, -0.4], [1.15, -0.4], [-1.15, 0.4], [1.15, 0.4]].map(([x, z]) => part(rbox(0.22, 0.84, 0.22, 0.03, 1), b, [x, 0.42, z])), part(rbox(2.2, 0.14, 0.1, 0.02, 1), b, [0, 0.45, 0.4])]));
  const k = locked ? '#a4abb3' : '#4a525e';
  g.add(solid([part(rbox(0.72, 0.3, 0.66, 0.05, 1), k, [-0.85, 1.17, 0]), part(rbox(0.66, 0.42, 0.22, 0.05, 1), k, [-0.85, 1.45, -0.2], [-0.25, 0, 0]),
    part(rbox(0.5, 0.2, 0.04, 0.01, 1), locked ? '#c9ced4' : '#8ff0c0', [-0.85, 1.5, -0.07], [-0.25, 0, 0]),
    ...[0, 1, 2, 3, 4, 5].map(i => part(rbox(0.13, 0.05, 0.1, 0.01, 1), i === 5 ? '#ff6655' : '#e7ebef', [-1.02 + (i % 3) * 0.17, 1.34, 0.08 + (i / 3 | 0) * 0.14]))]));
  if (locked) g.add(solid([part(rbox(0.9, 0.75, 0.35, 0.1), '#c3cad1', [0.35, 1.4, 0.65]), part(tor(0.27, 0.075, 7, 16), '#e4e8ec', [0.35, 1.85, 0.65]), part(cyl(0.09, 0.09, 0.06, 10), '#4a525e', [0.35, 1.46, 0.83], [Math.PI / 2, 0, 0]), part(rbox(0.07, 0.2, 0.05, 0.01, 1), '#4a525e', [0.35, 1.32, 0.83])]));
  return g;
}
const bolt = () => { const s = new T.Shape(); [[0.1, 0.6], [-0.32, -0.08], [-0.02, -0.08], [-0.14, -0.6], [0.34, 0.14], [0.03, 0.14], [0.26, 0.6]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); return new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false }); };
export function makeMachine(lvl, def) {
  const g = new T.Group(), B = '#3d9fe6', L = '#7ad3ff', D = '#27507f';
  const liq = new T.MeshStandardMaterial({ color: def.liquid[0], roughness: 0.15, envMapIntensity: 1.3, emissive: def.liquid[0], emissiveIntensity: def.k ? 0.45 : 0.1 });
  const glass = (geo, y) => { const m = new T.Mesh(geo, mats.glass); m.position.y = y; m.renderOrder = 3; g.add(m); return m; };
  if (def.pump && lvl === 1) {
    g.add(solid([part(cyl(1.12, 1.22, 0.4, 24), L, [0, 0.2, 0]), part(cyl(0.95, 0.98, 0.12, 24), B, [0, 0.44, 0])]));
    g.add(solid([part(cyl(0.42, 0.55, 0.22, 16), B, [0, 2.75, 0]), part(cyl(0.26, 0.26, 0.12, 14), '#dff5ff', [0, 2.9, 0])]));
    const d = new T.LatheGeometry([[0.88, 0], [0.88, 1.35], [0.82, 1.75], [0.62, 2.05], [0.4, 2.2]].map(p => new T.Vector2(...p)), 24); glass(d, 0.5);
    g.userData.liq = new T.Mesh(cyl(0.78, 0.78, 1.6, 20).translate(0, 0.8, 0), liq); g.userData.liq.position.y = 0.5;
  } else if (def.pump) {
    g.add(solid([...[0, 1, 2, 3].map(i => part(cyl(0.2, 0.26, 0.8, 10), B, [Math.cos(i * 1.57 + 0.8) * 0.85, 0.4, Math.sin(i * 1.57 + 0.8) * 0.85])), part(tor(1.52, 0.13, 8, 32), B, [0, 1.75, 0], [Math.PI / 2, 0, 0]), part(cyl(0.45, 0.6, 0.25, 16), L, [0, 3.3, 0]), part(cyl(0.28, 0.28, 0.14, 14), '#e9f9ff', [0, 3.47, 0])]));
    glass(sph(1.55, 26, 18), 1.85);
    g.userData.liq = new T.Mesh(sph(1.36, 22, 14).translate(0, 1.36, 0), liq); g.userData.liq.position.y = 0.49;
  } else {
    const s = lvl === 2 ? 1.18 : 1, hot = def.furnace;
    g.add(solid([part(cyl(1.35 * s, 1.42 * s, 0.3, 26), B, [0, 0.15, 0]), part(cyl(0.72 * s, 1.15 * s, 2.0 * s, 22), hot[0], [0, 0.3 + s, 0]), part(cyl(0.86 * s, 0.97 * s, 0.24, 22), hot[1], [0, 0.95 * s, 0]),
      part(tor(0.86 * s, 0.2, 10, 28), L, [0, 0.3 + 2.05 * s, 0], [Math.PI / 2, 0, 0]), part(cyl(0.2, 0.2, 0.7, 10), '#d5e2ec', [0, 0.7, 1.25 * s], [1.1, 0, 0]), part(tor(0.2, 0.07, 6, 14), B, [0, 0.55, 1.52 * s], [1.1, 0, 0])]));
    if (lvl === 2) g.add(solid([part(tor(1.35, 0.1, 8, 30), '#ffd23c', [0, 1.5, 0], [Math.PI / 2, 0, 0]), ...[0, 1, 2].map(i => part(sph(0.22, 8, 6), L, [Math.cos(i * 2.1) * 1.35, 1.5, Math.sin(i * 2.1) * 1.35]))]));
    g.userData.liq = new T.Mesh(sph(0.75 * s, 18, 10).scale(1, 0.45, 1), liq); g.userData.liq.position.y = 0.32 + 2.05 * s; g.userData.fixed = true;
  }
  g.add(g.userData.liq);
  if (lvl === 2) { const b = solid([part(bolt(), '#ffe03a')]); b.position.set(1.25, 1.75, 1.05); b.rotation.y = 0.75; g.add(b); }
  const pl = 4.4; g.add(solid([part(cyl(0.17, 0.17, pl, 10), D, [-pl / 2, 0.55, 0], [0, 0, Math.PI / 2]), part(cyl(0.36, 0.36, 0.22, 14), B, [-pl + 0.1, 0.55, 0], [0, 0, Math.PI / 2]), part(cyl(0.28, 0.28, 0.2, 12), B, [-1.25, 0.55, 0], [0, 0, Math.PI / 2])]));
  return g;
}
// --- tapis roulant ---------------------------------------------------------
let slats;
export function makeBelt(pts) {
  const path = new T.CurvePath(), V = p => new T.Vector3(p[0], 0, p[1]); let prev = V(pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const c = V(pts[i]);
    if (i === pts.length - 1) { path.add(new T.LineCurve3(prev, c)); break; }
    const a = c.clone().add(V(pts[i - 1]).sub(c).setLength(0.8)), n = V(pts[i + 1]).sub(c), b = c.clone().add(n.clone().setLength(Math.min(0.8, n.length() * 0.45)));
    path.add(new T.LineCurve3(prev, a)); path.add(new T.QuadraticBezierCurve3(a, c, b)); prev = b;
  }
  const len = path.getLength(), N = Math.round(len * 7), P = path.getSpacedPoints(N);
  const tan = i => P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
  const ribbon = prof => { // profil : liste de [écart latéral, hauteur]
    const pos = [], uv = [], idx = [], m = prof.length;
    for (let i = 0; i <= N; i++) { const t = tan(i); prof.forEach(([o, y], j) => { pos.push(P[i].x - t.z * o, y, P[i].z + t.x * o); uv.push(j / (m - 1), i / N * len); }); }
    for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.per = (m - 1) * 6; return g;
  };
  if (!slats) { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#a9b6c4'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#c8d3de'; x.fillRect(0, 8, 64, 30); x.fillStyle = '#5b6878'; x.fillRect(0, 54, 64, 10); slats = c; }
  const tex = new T.CanvasTexture(slats); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.y = 2.6; tex.colorSpace = T.SRGBColorSpace;
  const g = new T.Group(), meshes = [new T.Mesh(ribbon([[-0.5, 0.2], [0.5, 0.2]]), new T.MeshStandardMaterial({ map: tex, roughness: 0.7, side: T.DoubleSide, envMapIntensity: 0.3 }))];
  const rail = new T.MeshStandardMaterial({ color: 0x35bdf0, roughness: 0.5, side: T.DoubleSide, envMapIntensity: 0.4 }), ink = new T.MeshBasicMaterial({ color: 0x1b1a22, side: T.DoubleSide });
  for (const s of [-1, 1]) meshes.push(new T.Mesh(ribbon([[s * 0.5, 0], [s * 0.5, 0.3], [s * 0.62, 0.3], [s * 0.62, 0]]), rail), new T.Mesh(ribbon([[s * 0.6, 0.012], [s * 0.665, 0.012]]), ink));
  meshes.forEach(m => { m.receiveShadow = true; g.add(m); });
  return { g, len, tex, at(d, out) { const f = Math.max(0, Math.min(1, d / len)) * N, i = Math.min(N - 1, f | 0); out.lerpVectors(P[i], P[i + 1], f - i); const t = tan(i); return Math.atan2(t.x, t.z); }, reveal(f) { meshes.forEach(m => m.geometry.setDrawRange(0, Math.floor(N * f) * m.geometry.userData.per)); } };
}
// --- liquide et barrage vitré ----------------------------------------------
const bulgeGLSL = 'float bulge(float z){return uB*cos(z/7.0*1.5708);}';
export const LX = 45, LZ = 37; // grille de la surface
export function makeLiquid(def, w) {
  const u = { uT: { value: 0 }, uB: { value: 0 }, uA: { value: new T.Color(def.liquid[0]) }, uC: { value: new T.Color(def.liquid[1]) }, uG: { value: new T.Color(def.liquid[2]) }, uHot: { value: 0 }, uV: { value: new T.Vector3(w / 2, def.L.MZ, 0) } };
  const m = new T.ShaderMaterial({ uniforms: u,
    vertexShader: `uniform float uT,uB;attribute vec3 wv;varying vec3 vP;varying vec2 vG;${bulgeGLSL}
      void main(){vec3 p=position;vP=p;p.x+=bulge(p.z)*smoothstep(${(-w / 2).toFixed(1)},${(w / 2).toFixed(1)},p.x);float a=p.x*.8+uT*1.3,b=p.z*1.1-uT;p.y+=wv.x+(sin(a)+sin(b))*.05;vG=wv.yz*1.35+vec2(cos(a)*.04,cos(b)*.055);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uT,uHot;uniform vec3 uA,uC,uG,uV;varying vec3 vP;varying vec2 vG;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float f(vec2 p){return n(p)*.65+n(p*2.1+3.)*.35;}
      void main(){vec2 c0=vP.xz-uV.xy;float rr=length(c0),an=uV.z*exp(-rr*.5)*4.5;float cs=cos(an),sn=sin(an);vec2 p=(uV.xy+mat2(cs,-sn,sn,cs)*c0)*.32;
        vec2 q=vec2(f(p+uT*.06),f(p+4.-uT*.05));float a=f(p*1.3+q*2.2+uT*.04);
        vec3 c=mix(uA,uC,smoothstep(.3,.75,a));float sp=sin(atan(c0.y,c0.x)*3.+log(rr+.15)*7.+uT*5.);c+=(uG-uA)*sp*uV.z*.2*smoothstep(4.6,.6,rr);float r=1.-abs(2.*n(p*1.6+q*3.-uT*.05)-1.);c+=uG*smoothstep(.92,1.,r)*.3;
        vec3 N=normalize(vec3(-vG.x-(q.x-.5)*.3,1.,-vG.y-(q.y-.5)*.3)),L=normalize(vec3(-.42,.85,.32)),V=normalize(vec3(.27,.8,.53));
        c*=.62+.5*max(dot(N,L),0.);c+=uG*pow(max(dot(N,normalize(L+V)),0.),90.)*1.1;c+=mix(uG,vec3(.75,.88,1.),.5)*pow(1.-max(dot(N,V),0.),3.)*.9;c*=1.-uV.z*.55*smoothstep(1.1,.1,rr);
        c=mix(c,vec3(1.,.35,.05),uHot*.6*smoothstep(.35,.7,a));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` });
  const g = new T.PlaneGeometry(w, 14, LX - 1, LZ - 1).rotateX(-Math.PI / 2), at = new T.BufferAttribute(new Float32Array(LX * LZ * 3), 3); at.setUsage(T.DynamicDrawUsage); g.setAttribute('wv', at);
  const mesh = new T.Mesh(g, m); mesh.userData.u = u; mesh.userData.wv = at; return mesh;
}
export function makeDam() {
  const u = { uB: { value: 0 }, uR: { value: 0 } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `uniform float uB;varying vec3 vP,vN;${bulgeGLSL}void main(){vec3 p=position;p.x+=bulge(p.z)*(.75+.25*sin(p.y*1.8));vP=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float uR;varying vec3 vP,vN;void main(){float s=smoothstep(.86,1.,sin((vP.z+vP.y*.8)*1.7))*.22;float top=step(.5,vN.y);
      vec3 g=mix(vec3(.62,.66,.42),vec3(.92,.05,.05),uR);gl_FragColor=vec4(g+s+top*.3,mix(.36,.72,uR)+top*.4+s*.5);
      #include <colorspace_fragment>
    }` });
  const mesh = new T.Mesh(new T.BoxGeometry(0.22, 1.75, 14, 1, 4, 30), m); mesh.userData.u = u; mesh.renderOrder = 2; return mesh;
}

export function makeDrone() {
  const g = new T.Group(), rot = []; g.add(solid([part(rbox(0.5, 0.26, 0.5, 0.1, 1), '#ffd23c'), part(sph(0.13, 8, 6), '#2f9be0', [0, -0.02, 0.24]), part(bx(1.05, 0.06, 0.1), '#4a525e', [0, 0.06, 0], [0, 0.78, 0]), part(bx(1.05, 0.06, 0.1), '#4a525e', [0, 0.06, 0], [0, -0.78, 0]), part(tor(0.17, 0.05, 5, 10), '#e2303a', [0, -0.24, 0], [0, 0, 0])]));
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const r = new T.Mesh(new T.BoxGeometry(0.5, 0.02, 0.07), new T.MeshBasicMaterial({ color: 0xf2f6fa })); r.position.set(x * 0.37, 0.16, z * 0.37); g.add(r); rot.push(r); }
  g.userData.rot = rot; return g;
}

export function makeKiosk() { // quai de vente des anciennes matières
  const p = [part(bx(2.6, 1.1, 1.8), '#d9713a', [0, 0.55, 0]), part(bx(2.8, 0.16, 2), '#ffe2a6', [0, 1.16, 0]), part(cyl(0.1, 0.1, 1.5, 6), '#b2562a', [-1.2, 1.9, -0.8]), part(cyl(0.1, 0.1, 1.5, 6), '#b2562a', [1.2, 1.9, -0.8]), part(cyl(0.1, 0.1, 1.5, 6), '#b2562a', [-1.2, 1.9, 0.8]), part(cyl(0.1, 0.1, 1.5, 6), '#b2562a', [1.2, 1.9, 0.8])];
  for (let i = 0; i < 6; i++) p.push(part(bx(0.5, 0.14, 2.3), i % 2 ? '#ffffff' : '#36a544', [-1.25 + i * 0.5, 2.7, 0], [0.12, 0, 0])); return solid(p);
}

export function makeBraces() { // renforts en acier devant le barrage
  const p = []; for (let i = 0; i < 6; i++) { const z = -6 + i * 2.4; p.push(part(bx(0.26, 2.05, 0.3), '#5f7690', [0, 1.02, z]), part(bx(0.34, 0.14, 0.4), '#ffc93c', [0, 2.08, z])); }
  for (const y of [0.55, 1.45]) p.push(part(bx(0.16, 0.2, 13.4), '#8fa6bd', [0.05, y, 0])); return solid(p);
}
