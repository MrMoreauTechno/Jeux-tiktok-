// Tous les modèles 3D sont construits par le code (aucun fichier externe). L'avant des modèles est +z.
import * as T from '../lib/three.module.min.js';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

// Ombres lissées avec 4 lectures par pixel au lieu de 17 : bords doux et beaucoup moins de calcul.
{ const C = T.ShaderChunk, k = 'shadowmap_pars_fragment', t = C[k], a = t.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = t.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  if (a > 0 && b > a && t.slice(a, b).includes('texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z )')) C[k] = t.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
    vec2 px = vec2( 1.0 ) / shadowMapSize, sf = shadowCoord.xy * shadowMapSize - .5, sc = ( floor( sf ) + .5 ) * px; sf = smoothstep( 0., 1., fract( sf ) );
    shadow = mix( mix( texture2DCompare( shadowMap, sc, shadowCoord.z ), texture2DCompare( shadowMap, sc + vec2( px.x, 0. ), shadowCoord.z ), sf.x ), mix( texture2DCompare( shadowMap, sc + vec2( 0., px.y ), shadowCoord.z ), texture2DCompare( shadowMap, sc + px, shadowCoord.z ), sf.x ), sf.y );
  ` + t.slice(b); }

export const PAL = { w: '#f4f5fa', w2: '#d5d8e4', ink: '#262a42', dk: '#14151f', co: '#ff5a48', mi: '#2fd9b0', gr: '#8d93a8' };
const { w: WH, w2: W2, ink: IK, dk: DK, co: CO, mi: MI, gr: GR } = PAL;
export const mats = {
  main: new T.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: 0x34343c }), glow: new T.MeshBasicMaterial({ vertexColors: true }),
  glass: new T.MeshPhongMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, depthWrite: false }),
  ghost: new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), // invisible, mais garde son ombre (vue à la première personne)
};
const H = Math.PI / 2;
export const rb = (w, h, d, r = 0.06, s = 2) => new RoundedBoxGeometry(w, h, d, s, r), bx = (w, h, d) => new T.BoxGeometry(w, h, d), cy = (a, b, h, n = 16, o = false) => new T.CylinderGeometry(a, b, h, n, 1, o), sp = (r, a = 16, b = 12) => new T.SphereGeometry(r, a, b), cap = (r, l, n = 10) => new T.CapsuleGeometry(r, l, 4, n), tor = (R, r, a = 8, b = 24, arc = Math.PI * 2) => new T.TorusGeometry(R, r, a, b, arc);
export function part(g, color, pos = [0, 0, 0], rot = [0, 0, 0], sc = [1, 1, 1]) {
  g = g.clone(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...pos), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(...sc)));
  const n = g.attributes.position.count, c = new T.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
}
export function merge(L) {
  const K = ['position', 'normal', 'color'], o = [[], [], []], ix = []; let base = 0;
  for (const g of L) { K.forEach((k, n) => { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) o[n].push(a[i]); }); const n = g.attributes.position.count; if (g.index) for (const i of g.index.array) ix.push(i + base); else for (let i = 0; i < n; i++) ix.push(i + base); base += n; }
  const g = new T.BufferGeometry(); K.forEach((k, n) => g.setAttribute(k, new T.Float32BufferAttribute(o[n], 3))); g.setIndex(ix); return g;
}
export function solid(L, glow, sh = true) { const m = new T.Mesh(merge(L), mats.main); m.castShadow = sh; m.receiveShadow = true; if (glow) m.add(new T.Mesh(merge(glow), mats.glow)); return m; }
export function rod(a, b, r, color, n = 8) { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), g = new T.CylinderGeometry(r, r, d.length(), n); g.applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1))); return part(g, color); }
const lathe = (pts, n = 24) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
export class Batch { // lot d'objets identiques dessinés en une fois
  constructor(scene, geo, max, sh = true, mat = mats.main) { const m = this.m = new T.InstancedMesh(geo, mat, max); m.castShadow = sh; m.receiveShadow = sh; m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); this.max = max; this.n = 0; scene.add(m); }
  begin() { this.n = 0; } add(x) { if (this.n < this.max) this.m.setMatrixAt(this.n++, x); }
  end() { const a = this.m.instanceMatrix; this.m.count = this.n; this.m.visible = this.n > 0; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 16); a.needsUpdate = true; }
}
// ----- brosses --------------------------------------------------------------
function bristles(w, d, h, c1, c2, nx, nz, y = 0) { const p = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = (i + 0.5) / nx - 0.5, z = (j + 0.5) / nz - 0.5; p.push(part(cy(w / nx * 0.36, w / nx * 0.56, h, 5), (i + j) % 2 ? c1 : c2, [x * w * 0.94, y + h / 2, z * d * 0.88], [z * -0.35, 0, x * 0.3])); } return p; }
function roller(w, r, c1, c2) { // rouleau de poils en spirale
  const g = new T.CylinderGeometry(r, r, w, 30, Math.max(8, Math.round(w * 3))), p = g.attributes.position, a = new Float32Array(p.count * 3), A = new T.Color(c1), B = new T.Color(c2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = Math.atan2(z, x) * 3 + y * 2.2, s = Math.sin(t), q = 1 + s * 0.09; p.setXYZ(i, x * q, y, z * q); A.clone().lerp(B, s * 0.5 + 0.5).toArray(a, i * 3); }
  g.computeVertexNormals(); g.setAttribute('color', new T.BufferAttribute(a, 3)); g.rotateZ(H); const m = new T.Mesh(g, mats.main); m.castShadow = true; m.position.y = r; return m;
}
const wheel = (r, w, c = WH) => [part(tor(r * 0.76, r * 0.25, 9, 22), DK, [0, 0, 0], [0, H, 0], [1, 1, w / r / 0.5]), part(cy(r * 0.56, r * 0.56, w * 0.8, 16), c, [0, 0, 0], [0, 0, H]), part(cy(r * 0.18, r * 0.18, w * 1.05, 8), CO, [0, 0, 0], [0, 0, H])];
// Chaque outil : g (posé dans le repère du joueur), spin (ce qui tourne), hands (où vont les mains)
export function makeTool(i, w) {
  const g = new T.Group(), spin = [], z = [1.45, 1.35, 1.5, 1.9, 1.9, 1.8, -2.3, 3.1, 8.2][i], add = (m, x = 0, y = 0, zz = 0) => { m.position.set(x, y + (m.position.y || 0), zz); g.add(m); return m; };
  const head = new T.Group(); g.add(head);
  if (i === 0) head.add(solid([part(rb(0.36, 0.1, 0.92, 0.05), WH, [0, 0.25, z]), ...bristles(0.32, 0.84, 0.2, MI, WH, 4, 9).map(p => p.translate(0, 0, z)), part(cap(0.055, 0.55), WH, [0, 0.42, z - 0.66], [-1.05, 0, 0]), part(cap(0.085, 0.62), CO, [0, 0.76, 0.42], [-0.95, 0, 0]), part(rb(0.09, 0.03, 0.3, 0.015), WH, [0, 0.85, 0.42], [0.62, 0, 0])]));
  if (i === 1) head.add(solid([part(rb(1.12, 0.17, 0.5, 0.08), CO, [0, 0.32, z]), part(rb(0.7, 0.1, 0.3, 0.05), IK, [0, 0.43, z]), ...bristles(1.08, 0.46, 0.25, WH, W2, 10, 4).map(p => p.translate(0, 0, z)), rod([0, 0.42, z], [0, 0.98, 0.35], 0.05, WH), rod([0, 0.75, 0.75], [0, 1.02, 0.27], 0.075, IK)]));
  if (i === 2) head.add(solid([part(rb(1.55, 0.16, 0.24, 0.06), IK, [0, 0.62, z - 0.1], [0.3, 0, 0]), part(rb(1.4, 0.06, 0.27, 0.03), MI, [0, 0.56, z - 0.08], [0.3, 0, 0]), ...bristles(1.62, 0.3, 0.55, '#ffd9a0', '#f2bd74', 13, 3).map(p => p.translate(0, 0, z)), rod([0, 0.65, z - 0.1], [0, 1.1, 0.25], 0.05, CO)]));
  if (i === 3) head.add(solid([part(rb(2.45, 0.14, 0.34, 0.06), WH, [0, 0.36, z]), part(rb(0.4, 0.16, 0.36, 0.05), CO, [0, 0.42, z]), ...bristles(2.4, 0.4, 0.32, MI, '#1fb592', 20, 3).map(p => p.translate(0, 0, z)), rod([0, 0.42, z], [0, 1.05, 0.55], 0.05, W2), rod([0, 0.98, 0.72], [0, 1.45, -0.35], 0.075, IK), rod([0, 0.62, 1.48], [0, 0.72, 1.26], 0.085, CO)]));
  if (i === 4) {
    head.add(solid([part(rb(1.7, 0.55, 1, 0.16), WH, [0, 0.6, z - 0.12]), part(rb(3.4, 0.13, 0.85, 0.06), IK, [0, 0.34, z]), part(rb(1.2, 0.35, 0.5, 0.1), CO, [0, 0.98, z - 0.2]), part(cy(0.24, 0.24, 0.2, 14), IK, [0, 1.2, z - 0.2]), ...[-1, 1].flatMap(s => [rod([s * 0.55, 0.8, z - 0.55], [s * 0.36, 1.12, 0.48], 0.04, GR), ...wheel(0.2, 0.12).map(p => p.translate(s * 0.86, 0.2, z - 0.6))]), rod([-0.4, 1.12, 0.48], [0.4, 1.12, 0.48], 0.055, DK)], [part(bx(0.7, 0.05, 0.03), MI, [0, 0.72, z + 0.385]), part(bx(0.3, 0.12, 0.02), MI, [0, 1, z - 0.456])]));
    for (const s of [-1, 1]) { const d = new T.Group(), p = []; for (let k = 0; k < 26; k++) { const a = k / 26 * 6.283; p.push(part(cy(0.05, 0.09, 0.3, 5), k % 2 ? MI : WH, [Math.cos(a) * 0.76, 0.14, Math.sin(a) * 0.76], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3])); } p.push(part(cy(0.78, 0.78, 0.1, 22), IK, [0, 0.28, 0])); d.add(solid(p)); d.position.set(s * 0.88, 0, z); d.userData = { ax: 'y', v: s * 9 }; head.add(d); spin.push(d); }
  }
  if (i === 5) {
    const r = add(roller(4.6, 0.42, CO, '#ff9a86'), 0, 0, z); r.userData = { ax: 'x', v: 9 }; spin.push(r);
    g.add(solid([part(new T.CylinderGeometry(0.56, 0.56, 4.8, 18, 1, false, 0, Math.PI), WH, [0, 0.46, z], [0, 0, H]), ...[-1, 1].flatMap(s => [part(cy(0.55, 0.55, 0.12, 20), IK, [s * 2.42, 0.48, z], [0, 0, H]), part(cy(0.24, 0.24, 0.2, 14), MI, [s * 2.42, 0.48, z], [0, 0, H]), rod([s * 0.7, 0.9, z - 0.3], [s * 0.36, 1.12, 0.48], 0.045, GR)]), part(rb(1.5, 0.5, 0.6, 0.12), IK, [0, 1.12, z - 0.1]), part(cy(0.13, 0.13, 0.5, 10), GR, [0.45, 1.5, z - 0.2]), rod([-0.4, 1.12, 0.48], [0.4, 1.12, 0.48], 0.055, DK)], [part(bx(0.9, 0.07, 0.02), MI, [0, 1.2, z + 0.205])]));
  }
  if (i === 6) {
    const f = new T.Group(), b = new T.Group(); f.add(solid(wheel(0.5, 0.3))); b.add(solid(wheel(0.52, 0.36))); f.position.set(0, 0.5, 1.15); b.position.set(0, 0.52, -0.85); f.userData = { ax: 'x', v: 14 }; b.userData = { ax: 'x', v: 14 }; g.add(f, b); spin.push(f, b);
    g.add(solid([part(rb(0.4, 0.42, 1.05, 0.14), WH, [0, 0.98, 0.32]), part(rb(0.36, 0.42, 0.7, 0.08), IK, [0, 0.62, 0.15]), part(rb(0.38, 0.14, 0.95, 0.07), DK, [0, 1.1, -0.5]), part(rb(0.42, 0.18, 0.6, 0.08), CO, [0, 1.02, -0.95], [0.2, 0, 0]), ...[-1, 1].flatMap(s => [rod([s * 0.2, 0.5, 1.15], [s * 0.2, 1.35, 0.78], 0.045, W2), rod([s * 0.18, 0.52, -0.85], [s * 0.18, 0.75, 0.1], 0.05, GR), part(cap(0.05, 0.16), DK, [s * 0.42, 1.42, 0.7], [0, 0, H]), rod([s * 0.3, 0.55, -1.1], [s * 1.4, 0.7, z + 0.35], 0.06, GR), part(cap(0.09, 0.5), GR, [s * 0.27, 0.46, -0.5], [H - 0.15, 0, 0])]), rod([-0.4, 1.42, 0.7], [0.4, 1.42, 0.7], 0.035, DK), part(rb(0.4, 0.32, 0.2, 0.08), WH, [0, 1.24, 0.95]),
      part(new T.CylinderGeometry(0.5, 0.5, 5.7, 16, 1, false, 0, Math.PI), WH, [0, 0.42, z], [0, 0, H]), part(rb(5.6, 0.1, 0.2, 0.04), IK, [0, 0.93, z]), ...[-1, 1].map(s => part(cy(0.5, 0.5, 0.1, 18), CO, [s * 2.9, 0.44, z], [0, 0, H]))], [part(cy(0.12, 0.12, 0.04, 16), '#fff6d8', [0, 1.25, 1.06], [H, 0, 0]), part(bx(4.6, 0.05, 0.03), CO, [0, 0.93, z - 0.11])]));
    const r = add(roller(5.5, 0.4, MI, WH), 0, 0, z); r.userData = { ax: 'x', v: -12 }; spin.push(r);
  }
  if (i === 7) {
    const tr = s => [part(rb(0.75, 0.8, 5, 0.38, 4), DK, [s * 1.35, 0.42, -0.6]), ...[-2.4, -1.2, 0, 1.2].map(q => part(cy(0.27, 0.27, 0.8, 12), GR, [s * 1.35, 0.42, q], [0, 0, H])), ...Array.from({ length: 12 }, (_, k) => part(bx(0.8, 0.07, 0.16), IK, [s * 1.35, 0.84, -2.7 + k * 0.4]))];
    g.add(solid([...tr(-1), ...tr(1), part(rb(2.3, 0.4, 5, 0.1), IK, [0, 0.95, -0.6]), part(rb(2.5, 1.5, 1.7, 0.28, 3), WH, [0, 1.95, 1.1]), part(rb(2.56, 0.22, 1.74, 0.08), CO, [0, 1.35, 1.1]), part(rb(2.16, 0.72, 0.1, 0.05), DK, [0, 2.2, 1.93]), part(rb(2.52, 0.55, 0.9, 0.05), DK, [0, 2.22, 1.15]), part(rb(2.7, 2.1, 2.9, 0.16), W2, [0, 2.2, -1.65]), ...[-2.5, -1.65, -0.8].map(q => part(rb(2.78, 2.16, 0.14, 0.05), WH, [0, 2.2, q])), part(cy(0.62, 0.62, 0.1, 24), IK, [0, 3.28, -1.65]), part(cy(0.45, 0.45, 0.14, 24), MI, [0, 3.3, -1.65]),
      part(rb(1.4, 0.16, 0.3, 0.05), IK, [0, 2.78, 0.9]), rod([0.9, 2.7, 0.6], [0.9, 3.7, 0.5], 0.025, GR), ...[-1, 1].flatMap(s => [rod([s * 0.9, 0.95, 1.7], [s * 2.2, 0.75, 3.1], 0.09, GR), part(rb(0.1, 0.4, 0.24, 0.04), IK, [s * 1.45, 2.3, 1.7])]), part(new T.CylinderGeometry(0.72, 0.72, 8.3, 18, 1, false, 0, Math.PI), WH, [0, 0.62, z], [0, 0, H]), part(rb(8.2, 0.13, 0.3, 0.05), IK, [0, 1.33, z]), ...[-1, 1].map(s => part(cy(0.72, 0.72, 0.12, 22), IK, [s * 4.2, 0.62, z], [0, 0, H]))],
    [...[-1, 1].flatMap(s => [part(sp(0.17, 14, 10), MI, [s * 0.8, 1.62, 1.92]), part(cy(0.3, 0.3, 0.02, 14), CO, [s * 4.28, 0.62, z], [0, 0, H])]), part(bx(1.1, 0.07, 0.03), '#fff6d8', [0, 2.8, 1.06])]));
    const r = add(roller(8.1, 0.58, CO, '#ffb09f'), 0, 0, z); r.userData = { ax: 'x', v: 9 }; spin.push(r);
  }
  if (i === 8) {
    const tk = (x, q) => [part(rb(1.2, 1, 2.8, 0.45, 4), DK, [x, 0.5, q]), part(rb(1.5, 0.35, 2.2, 0.1), WH, [x, 1.1, q]), part(bx(1.24, 0.1, 2.1), CO, [x, 0.5, q])], tz = [2.6, 5, 0.6]; // mât
    const lat = []; for (const s of [-0.55, 0.55]) lat.push(rod([s, 3.2, 2.2], [s, 1.7, z - 0.9], 0.11, WH), rod([s, 4.1, 2.2], [s, 2.2, z - 0.9], 0.08, WH)); for (let k = 0; k < 9; k++) { const a = k / 9, b = (k + 1) / 9, q = t => 2.2 + (z - 3.1) * t, lo = t => 3.2 - 1.5 * t, hi = t => 4.1 - 1.9 * t; for (const s of [-0.55, 0.55]) lat.push(rod([s, lo(a), q(a)], [s, hi((a + b) / 2), q((a + b) / 2)], 0.05, W2, 5), rod([s, hi((a + b) / 2), q((a + b) / 2)], [s, lo(b), q(b)], 0.05, W2, 5)); lat.push(rod([-0.55, lo(a), q(a)], [0.55, lo(a), q(a)], 0.05, CO, 5)); }
    g.add(solid([...tk(-2.3, 1.6), ...tk(2.3, 1.6), ...tk(-2.3, -2.6), ...tk(2.3, -2.6), part(rb(5.6, 0.7, 6.8, 0.2), IK, [0, 1.6, -0.5]), part(rb(3.6, 2, 3, 0.2), WH, [0, 2.9, -2.4]), part(rb(3.7, 0.25, 3.1, 0.08), CO, [0, 2.4, -2.4]), part(rb(1.5, 1.3, 1.6, 0.25), WH, [1.9, 2.7, 1.3]), part(rb(1.54, 0.6, 1, 0.06), DK, [1.9, 2.9, 1.62]), part(cy(0.7, 0.8, 0.9, 20), GR, [0, 2.3, 0.6]), rod([-0.8, 2.5, 0.4], [0, 7.2, -0.3], 0.16, WH), rod([0.8, 2.5, 0.4], [0, 7.2, -0.3], 0.16, WH), rod([0, 3.8, -3.4], [0, 7.2, -0.3], 0.07, GR), part(cy(0.35, 0.35, 0.9, 16), CO, [0, 7.2, -0.3], [0, 0, H]), rod([-0.3, 7.2, -0.3], [-0.55, 2.2, z - 0.9], 0.03, DK, 5), rod([0.3, 7.2, -0.3], [0.55, 2.2, z - 0.9], 0.03, DK, 5), rod([-0.3, 7.2, -0.3], [-0.55, 3.2, 4.8], 0.03, DK, 5), rod([0.3, 7.2, -0.3], [0.55, 3.2, 4.8], 0.03, DK, 5), ...lat,
      part(new T.CylinderGeometry(1.32, 1.32, 13.1, 24, 1, false, 0, Math.PI), WH, [0, 1.15, z], [0, 0, H]), ...Array.from({ length: 9 }, (_, k) => part(new T.CylinderGeometry(1.36, 1.36, 0.16, 24, 1, false, 0, Math.PI), IK, [-6 + k * 1.5, 1.15, z], [0, 0, H])), ...[-1, 1].flatMap(s => [part(cy(1.35, 1.35, 0.22, 28), IK, [s * 6.6, 1.15, z], [0, 0, H]), part(tor(0.8, 0.14, 8, 26), CO, [s * 6.73, 1.15, z], [0, H, 0])])], [part(cy(0.35, 0.35, 0.24, 16), MI, [6.7, 1.15, z], [0, 0, H]), part(cy(0.35, 0.35, 0.24, 16), MI, [-6.7, 1.15, z], [0, 0, H]), part(sp(0.16, 10, 8), CO, [0, 7.65, -0.3]), part(bx(2.6, 0.12, 0.03), MI, [0, 3.3, -0.88])]));
    const r = add(roller(12.9, 1.08, CO, '#c93325'), 0, 0, z); r.userData = { ax: 'x', v: 6 }; spin.push(r);
  }
  g.scale.x = i < 6 ? w : 1; // « Poils plus longs » élargit l'outil
  const hands = [[0.16, 0.86, 0.36, -0.14, 0.98, 0.2], [0.07, 0.9, 0.42, -0.07, 1, 0.28], [0.07, 0.98, 0.5, -0.07, 1.08, 0.3], [0.07, 1.12, 0.45, -0.07, 1.3, 0], [0.38, 1.12, 0.48, -0.38, 1.12, 0.48], [0.38, 1.12, 0.48, -0.38, 1.12, 0.48], [0.42, 1.42, 0.7, -0.42, 1.42, 0.7]][i];
  return { g, head, spin, hands };
}
// ----- l'astronaute ---------------------------------------------------------
export function makeAstro() {
  const g = new T.Group(), body = new T.Group(); g.add(body);
  body.add(solid([part(rb(0.66, 0.62, 0.46, 0.2, 3), WH, [0, 1.02, 0]), part(rb(0.62, 0.12, 0.45, 0.05), CO, [0, 0.77, 0]), part(rb(0.34, 0.2, 0.06, 0.03), IK, [0, 1.06, 0.23]), part(rb(0.62, 0.66, 0.3, 0.1), W2, [0, 1.12, -0.34]), part(cy(0.17, 0.17, 0.05, 20), IK, [0, 1.12, -0.5], [H, 0, 0]), ...[0, 1, 2, 3, 4].map(k => part(bx(0.05, 0.26, 0.02), GR, [0, 1.12, -0.53], [0, 0, k * 0.628])), part(tor(0.17, 0.03, 6, 20), MI, [0, 1.12, -0.52]), part(rb(0.5, 0.07, 0.31, 0.03), CO, [0, 1.38, -0.34]), rod([0.2, 1.4, -0.36], [0.26, 1.9, -0.4], 0.014, GR), part(tor(0.27, 0.06, 8, 22), GR, [0, 1.33, 0], [H, 0, 0])], [part(bx(0.07, 0.05, 0.02), MI, [-0.08, 1.08, 0.262]), part(bx(0.07, 0.05, 0.02), CO, [0.08, 1.08, 0.262]), part(sp(0.035, 8, 6), CO, [0.26, 1.92, -0.4])]));
  const head = new T.Group(); head.position.set(0, 1.62, 0); body.add(head);
  head.add(solid([part(sp(0.38, 24, 18), WH), part(sp(0.33, 24, 16), DK, [0, -0.01, 0.12], [0, 0, 0], [1, 0.82, 0.92]), part(tor(0.3, 0.035, 8, 28), CO, [0, -0.01, 0.2], [0, 0, 0], [1.02, 0.86, 1]), ...[-1, 1].map(s => part(cy(0.12, 0.12, 0.08, 14), CO, [s * 0.37, 0, 0], [0, 0, H]))], [...[-1, 1].map(s => part(sp(0.055, 10, 8), '#ffffff', [s * 0.1, 0.02, 0.4], [0, 0, 0], [0.8, 1.35, 0.5]))]));
  const limb = (x, y, L) => { const p = new T.Group(); p.position.set(x, y, 0); p.add(solid(L)); body.add(p); return p; };
  const leg = [part(cap(0.15, 0.32), WH, [0, -0.24, 0]), part(cy(0.17, 0.17, 0.07, 14), CO, [0, -0.3, 0]), part(rb(0.29, 0.2, 0.44, 0.08), IK, [0, -0.58, 0.05])], legs = [limb(-0.18, 0.7, leg), limb(0.18, 0.7, leg)];
  const arm = [part(cap(0.12, 0.34), WH, [0, -0.24, 0]), part(cy(0.135, 0.135, 0.07, 14), CO, [0, -0.2, 0]), part(sp(0.15, 12, 9), IK, [0, -0.52, 0])], arms = [limb(-0.41, 1.24, arm), limb(0.41, 1.24, arm)];
  return { g, body, head, legs, arms };
}
// ----- robots araignées ------------------------------------------------------
export const spiderBody = () => merge([part(cy(0.62, 0.7, 0.85, 8), WH), part(cy(0.72, 0.72, 0.1, 8), IK, [0, -0.36, 0]), part(cy(0.64, 0.64, 0.09, 8), CO, [0, 0.3, 0]), part(cy(0.5, 0.58, 0.12, 8), IK, [0, 0.47, 0]), part(cy(0.2, 0.24, 0.14, 12), MI, [0, 0.58, 0]), part(rb(0.6, 0.42, 0.16, 0.08), IK, [0, 0.02, 0.62]), rod([0.3, 0.5, -0.2], [0.34, 1.05, -0.24], 0.02, GR), part(sp(0.05, 8, 6), CO, [0.34, 1.08, -0.24])]);
export const spiderEyes = () => merge([-1, 1].map(s => part(sp(0.075, 10, 8), MI, [s * 0.14, 0.04, 0.7], [0, 0, 0], [0.8, 1.3, 0.4])));
export const spiderSeg = () => merge([part(cy(0.115, 0.115, 1, 8), DK), part(cy(0.13, 0.13, 0.3, 8), MI, [0, 0.05, 0])]);
export const spiderFoot = () => merge([part(rb(0.72, 0.11, 0.72, 0.04), WH, [0, 0.21, 0]), part(rb(0.66, 0.16, 0.66, 0.05), CO, [0, 0.08, 0]), part(cy(0.13, 0.22, 0.2, 10), IK, [0, 0.33, 0])]);
// ----- petits objets ----------------------------------------------------------
export const rockGeo = (seed, det = 0) => { const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.82 + 0.2 * Math.sin(x * 4.1 + seed) * Math.cos(z * 3.7 + y * 2.3 + seed) + 0.1 * Math.sin(y * 9 + seed); p.setXYZ(i, x * q, y * q * 0.85, z * q); } g.computeVertexNormals(); return part(g, '#ffffff'); };
export const gemGeo = () => merge([part(new T.OctahedronGeometry(0.3), MI, [0, 0.32, 0], [0, 0.4, 0], [0.8, 1.5, 0.8]), part(new T.OctahedronGeometry(0.2), '#8ff5dc', [0.24, 0.16, 0.08], [0, 0, -0.5], [0.7, 1.3, 0.7]), part(new T.OctahedronGeometry(0.17), '#17b993', [-0.2, 0.13, 0.1], [0, 0, 0.6], [0.7, 1.3, 0.7])]);
export const capsuleGeo = () => merge([part(cy(0.2, 0.2, 0.42, 14), W2), part(cy(0.235, 0.235, 0.09, 14), IK, [0, -0.22, 0]), part(cy(0.235, 0.235, 0.09, 14), CO, [0, 0.22, 0]), part(cy(0.08, 0.08, 0.1, 8), WH, [0, 0.3, 0])]);
export const goods = () => [capsuleGeo(),
  merge([part(cy(0.2, 0.2, 0.42, 14), WH), part(cy(0.235, 0.235, 0.09, 14), IK, [0, -0.22, 0]), part(cy(0.235, 0.235, 0.09, 14), MI, [0, 0.22, 0])]),
  merge([part(rb(0.5, 0.36, 0.36, 0.09), '#7fe6ff'), part(rb(0.3, 0.05, 0.18, 0.02), '#e9fbff', [0, 0.18, 0])]),
  merge([part(sp(0.27, 18, 12), '#9ff0ff', [0, 0, 0], [0, 0, 0], [1, 0.5, 1]), part(tor(0.28, 0.05, 8, 22), CO, [0, 0, 0], [H, 0, 0])]),
  merge([part(bx(0.52, 0.1, 0.52), IK), part(bx(0.26, 0.09, 0.26), MI, [0, 0.08, 0]), ...[-0.17, 0, 0.17].flatMap(q => [part(bx(0.64, 0.04, 0.05), '#ffd46a', [0, 0, q]), part(bx(0.05, 0.04, 0.64), '#ffd46a', [q, 0, 0])])]),
  merge([part(rb(0.3, 0.32, 0.3, 0.05), WH), part(bx(0.95, 0.03, 0.26), '#3b6df0'), part(cy(0.13, 0.03, 0.1, 12), CO, [0, 0.22, 0])])];
// ----- la base -----------------------------------------------------------------
export function makePad() {
  const p = [part(cy(5.9, 6.2, 0.16, 8), IK, [0, 0.01, 0]), part(cy(5.6, 5.6, 0.18, 8), '#dfe2ec', [0, 0.02, 0]), part(tor(4.5, 0.07, 6, 48), CO, [0, 0.11, 0], [H, 0, 0], [1, 1, 0.4])];
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; p.push(rod([Math.sin(a) * 1.8, 0.112, Math.cos(a) * 1.8], [Math.sin(a) * 5.5, 0.112, Math.cos(a) * 5.5], 0.025, GR, 4), part(cy(0.12, 0.16, 0.5, 8), IK, [Math.sin(a) * 5.75, 0.3, Math.cos(a) * 5.75])); }
  return solid(p, Array.from({ length: 8 }, (_, i) => part(sp(0.12, 10, 8), MI, [Math.sin(i / 8 * 6.283) * 5.75, 0.6, Math.cos(i / 8 * 6.283) * 5.75])));
}
export function makeCollector() { // l'entonnoir géant où l'on vide son bac
  const g = new T.Group(); g.add(solid([part(cy(1.35, 1.6, 0.5, 10), IK, [0, 0.3, 0]), part(cy(1.05, 1.2, 1.1, 20), WH, [0, 1, 0]), part(cy(1.12, 1.12, 0.14, 20), CO, [0, 0.72, 0]), part(lathe([[0.75, 1.5], [1.65, 2.45], [1.72, 2.5], [1.62, 2.56], [0.7, 1.62]], 28), WH), part(tor(1.66, 0.1, 10, 34), CO, [0, 2.5, 0], [H, 0, 0]), part(cy(0.8, 0.7, 0.05, 20), DK, [0, 1.72, 0]), ...[0, 1, 2, 3].map(k => rod([Math.sin(k * H + 0.78) * 1.3, 0.4, Math.cos(k * H + 0.78) * 1.3], [Math.sin(k * H + 0.78) * 1.5, 2.35, Math.cos(k * H + 0.78) * 1.5], 0.07, GR)), part(rb(0.95, 0.72, 0.16, 0.07), IK, [0, 1.12, 1.12], [-0.12, 0, 0])], [part(bx(0.78, 0.54, 0.02), '#1d2b7a', [0, 1.12, 1.215], [-0.12, 0, 0]), part(cy(0.12, 0.12, 0.03, 14), '#ffd34d', [-0.2, 1.12, 1.23], [H - 0.12, 0, 0]), part(bx(0.26, 0.07, 0.02), '#ffffff', [0.14, 1.18, 1.225], [-0.12, 0, 0]), part(bx(0.18, 0.07, 0.02), MI, [0.1, 1.05, 1.235], [-0.12, 0, 0])]));
  const fan = new T.Group(); fan.position.y = 1.78; fan.add(solid([0, 1, 2, 3, 4].map(k => part(rb(0.24, 0.05, 0.72, 0.02), GR, [Math.sin(k * 1.257) * 0.36, 0, Math.cos(k * 1.257) * 0.36], [0, k * 1.257, 0.5])), null, false)); g.add(fan); return { g, fan };
}
export function makeWall() { // mur d'équipement : les outils accrochés
  const g = new T.Group(); g.add(solid([part(rb(3.3, 2.1, 0.14, 0.06), IK, [0, 1.6, 0]), part(rb(3.46, 0.14, 0.24, 0.04), CO, [0, 2.68, 0]), ...[-1, 1].map(s => part(cy(0.08, 0.08, 2.7, 10), GR, [s * 1.66, 1.35, 0])), ...[1.15, 1.95].map(y => part(rb(3.1, 0.07, 0.3, 0.02), CO, [0, y - 0.22, 0.12])),
    part(cap(0.035, 0.5), WH, [-1.2, 2.2, 0.14], [0, 0, 0.6]), part(rb(0.4, 0.13, 0.16, 0.05), CO, [-0.45, 2.15, 0.15]), part(bx(0.36, 0.1, 0.12), WH, [-0.45, 2.04, 0.15]), part(cap(0.03, 0.6), MI, [0.35, 2.2, 0.14], [0, 0, -0.5]), part(rb(0.5, 0.14, 0.12, 0.03), WH, [1.1, 2.25, 0.15]), part(bx(0.44, 0.16, 0.1), MI, [1.1, 2.1, 0.15]), part(rb(0.6, 0.35, 0.24, 0.06), WH, [-0.95, 1.2, 0.16]), part(cy(0.18, 0.18, 0.7, 14), CO, [0.1, 1.24, 0.18], [0, 0, H]), part(tor(0.17, 0.06, 8, 18), DK, [1, 1.22, 0.18]), part(tor(0.17, 0.06, 8, 18), DK, [1.42, 1.22, 0.18])])); return g;
}
export function makeTree() { // petit sapin de décembre
  const g = new T.Group(), P = [part(cy(0.12, 0.15, 0.5, 8), '#7a4b32', [0, 0.25, 0])], L = [], cs = [CO, '#ffd34d', '#ff8ad0', '#5aa2ff', '#ffffff'];
  for (let i = 0; i < 4; i++) P.push(part(new T.ConeGeometry(0.95 - i * 0.2, 0.85, 14), i % 2 ? '#1fa27a' : '#188a68', [0, 0.8 + i * 0.48, 0]));
  for (let i = 0; i < 22; i++) { const t = i / 22, a = i * 2.4, r = 0.9 - t * 0.66; L.push(part(sp(0.075, 8, 6), cs[i % 5], [Math.cos(a) * r, 0.55 + t * 1.75, Math.sin(a) * r])); } L.push(part(new T.OctahedronGeometry(0.2), '#ffd34d', [0, 2.8, 0]));
  for (const [x, z, s, c, d] of [[0.9, 0.5, 0.4, CO, WH], [0.5, 1, 0.3, MI, CO], [-0.7, 0.85, 0.36, WH, CO]]) P.push(part(rb(s, s, s, 0.03), c, [x, s / 2, z]), part(bx(s * 1.03, s * 1.03, s * 0.2), d, [x, s / 2, z])); g.add(solid(P, L)); return g;
}
export const BELT = { x0: -8.5, x1: 9, z: -5.6, y: 1, at: [-5.6, -2.7, 0.3, 3.3, 6.3] }; // tapis roulant et position des machines
export function makeBelt(tex) {
  const g = new T.Group(), L = BELT.x1 - BELT.x0, c = (BELT.x0 + BELT.x1) / 2; const top = new T.Mesh(new T.PlaneGeometry(L, 0.78).rotateX(-H), new T.MeshLambertMaterial({ map: tex })); top.position.set(c, BELT.y, BELT.z); top.receiveShadow = true; g.add(top);
  const p = [part(rb(L, 0.2, 0.74, 0.05), DK, [c, BELT.y - 0.12, BELT.z]), ...[-1, 1].map(s => part(rb(L + 0.1, 0.24, 0.1, 0.04), WH, [c, BELT.y, BELT.z + s * 0.45])), ...[-1, 1].map(s => part(bx(L, 0.05, 0.03), CO, [c, BELT.y, BELT.z + s * 0.512]))]; for (let x = BELT.x0 + 0.6; x < BELT.x1; x += 2.9) for (const s of [-1, 1]) p.push(part(cy(0.07, 0.1, 1, 8), GR, [x, 0.45, BELT.z + s * 0.4]));
  p.push(part(cy(0.55, 0.75, 1.1, 14), IK, [BELT.x1 + 0.4, 0.55, BELT.z]), part(cy(0.5, 0.5, 2.4, 18, true), WH, [BELT.x1 + 0.4, 2.7, BELT.z]), ...[1.7, 2.7, 3.8].map(y => part(tor(0.53, 0.08, 8, 22), CO, [BELT.x1 + 0.4, y, BELT.z], [H, 0, 0])), rod([-1, 1.2, -0.9], [BELT.x0 + 1.6, 1.7, BELT.z + 0.2], 0.2, GR, 12), part(rb(1, 1, 1, 0.14), WH, [BELT.x0 + 0.9, 1.75, BELT.z]), part(rb(1.04, 0.16, 1.04, 0.05), CO, [BELT.x0 + 0.9, 1.45, BELT.z])); g.add(solid(p)); return g;
}
export function makeMachine(i) { // chaque machine enjambe le tapis ; m : partie mobile
  const g = new T.Group(), m = new T.Group(), arch = (h, w = 1.7) => [...[-1, 1].map(s => part(rb(w, h, 0.42, 0.1), WH, [0, h / 2, s * 0.78])), part(rb(w * 1.02, 0.14, 0.46, 0.04), IK, [0, 0.12, 0.78]), part(rb(w * 1.02, 0.14, 0.46, 0.04), IK, [0, 0.12, -0.78])]; let P = arch(1.9), L = [];
  if (i === 0) { P.push(part(lathe([[0.55, 1.75], [1, 2.75], [1.06, 2.75], [0.62, 1.7]], 4), CO, [0, 0, 0], [0, H / 2, 0]), part(rb(1.7, 0.4, 1.9, 0.1), IK, [0, 1.8, 0])); for (const s of [-1, 1]) { const r = new T.Group(); r.position.set(s * 0.32, 2.42, 0); r.add(solid([part(cy(0.24, 0.24, 1.1, 10), GR, [0, 0, 0], [H, 0, 0]), ...Array.from({ length: 12 }, (_, k) => part(bx(0.13, 0.13, 0.2), W2, [Math.cos(k * 1.05) * 0.27, Math.sin(k * 1.05) * 0.27, -0.42 + (k % 4) * 0.28], [0, 0, k * 1.05]))])); r.userData.v = -s * 5; m.add(r); } }
  if (i === 1) { P.push(part(cy(0.92, 1, 1.1, 22), WH, [0, 2.3, 0]), part(cy(0.62, 0.92, 0.4, 22), IK, [0, 3.03, 0]), part(cy(0.24, 0.24, 0.9, 12), GR, [0.2, 3.5, 0]), part(tor(0.5, 0.13, 10, 26), IK, [0, 2.3, 0.9]), part(cy(0.98, 0.98, 0.12, 22), CO, [0, 1.85, 0]), rod([0.75, 2.9, 0.4], [1.05, 1, 0.7], 0.08, CO)); L.push(part(cy(0.46, 0.46, 0.06, 22), '#ff8a1f', [0, 2.3, 0.94], [H, 0, 0]), part(cy(0.28, 0.28, 0.07, 18), '#ffd96a', [0.04, 2.24, 0.945], [H, 0, 0]), part(bx(0.6, 0.12, 0.02), '#ff8a1f', [0, 1.5, 1])); P.push(...[-0.2, 0.2].map(q => part(bx(0.05, 0.86, 0.04), DK, [q, 2.3, 0.99]))); }
  if (i === 2) { P = arch(2.7, 1.5); P.push(part(rb(1.6, 0.5, 2, 0.12), IK, [0, 2.85, 0]), part(cy(0.3, 0.3, 0.5, 14), CO, [0, 3.3, 0])); L.push(part(bx(0.8, 0.12, 0.02), MI, [0, 2.88, 1.01])); const r = new T.Group(); r.add(solid([part(cy(0.16, 0.16, 1.2, 12), GR, [0, 0.7, 0]), part(cy(0.5, 0.5, 0.24, 20), CO, [0, 0.05, 0])])); r.position.y = 1.7; r.userData.press = 1; m.add(r); }
  if (i === 3) { P.push(part(cy(1.05, 1.1, 0.3, 24), IK, [0, 1.95, 0]), part(tor(0.98, 0.1, 8, 30), CO, [0, 2.12, 0], [H, 0, 0]), part(cy(0.25, 0.4, 0.3, 14), WH, [0, 2.2, 0])); L.push(part(cy(0.05, 0.05, 0.9, 8), MI, [0, 2.6, 0]), part(bx(0.7, 0.3, 0.02), MI, [0, 1.35, 1])); const d = new T.Mesh(new T.SphereGeometry(0.98, 22, 12, 0, 6.29, 0, H), mats.glass); d.position.y = 2.12; g.add(d); const r = new T.Group(); r.add(solid([part(tor(0.55, 0.05, 6, 26), WH, [0, 0, 0], [0.5, 0, 0]), part(tor(0.42, 0.05, 6, 24), CO, [0, 0, 0], [H, 0.4, 0]), part(sp(0.15, 12, 9), MI)])); r.position.y = 2.65; r.userData.v2 = 2; m.add(r); }
  if (i === 4) { P = arch(1.7, 1.9); P.push(part(rb(2, 0.35, 2, 0.1), IK, [0, 1.85, 0]), part(cy(0.3, 0.36, 0.4, 14), CO, [-0.6, 2.2, 0]), part(lathe([[0.36, 2.05], [0.42, 2.6], [0.36, 3.3], [0.18, 3.8], [0, 4]], 20), WH, [0.45, 0, 0]), part(cy(0.425, 0.425, 0.14, 20), CO, [0.45, 2.65, 0]), ...[0, 1, 2].map(k => part(bx(0.05, 0.5, 0.4), IK, [0.45 + Math.sin(k * 2.094) * 0.45, 2.25, Math.cos(k * 2.094) * 0.45], [0, k * 2.094, 0]))); L.push(part(sp(0.13, 12, 8), MI, [0.45, 3.2, 0.33], [0, 0, 0], [1, 1, 0.4]), part(bx(1, 0.1, 0.02), CO, [0, 1.86, 1.01])); const r = new T.Group(); r.position.set(-0.6, 2.45, 0); r.add(solid([rod([0, 0, 0], [-0.1, 0.7, 0.3], 0.09, WH), rod([-0.1, 0.7, 0.3], [0.45, 1, 0.6], 0.08, WH), part(sp(0.13, 10, 8), CO, [-0.1, 0.7, 0.3]), part(cy(0.03, 0.12, 0.2, 8), IK, [0.5, 1.02, 0.62], [0, 0, -1.2])])); r.userData.sway = 1; m.add(r); }
  g.add(solid(P, L.length ? L : null), m); g.position.set(BELT.at[i], 0, BELT.z); return { g, m };
}
// ----- monde ouvert ---------------------------------------------------------------
export const relayGeo = () => merge([part(cy(1.5, 1.7, 0.18, 8), IK, [0, 0.05, 0]), part(cy(0.62, 0.8, 0.9, 14), WH, [0, 0.55, 0]), part(lathe([[0.45, 0.95], [1, 1.5], [1.05, 1.54], [0.97, 1.58], [0.4, 1.02]], 18), WH), part(tor(1.01, 0.07, 6, 22), CO, [0, 1.54, 0], [H, 0, 0]), part(cy(0.72, 0.72, 0.1, 14), CO, [0, 0.4, 0]), rod([0, 1, -1], [0, 4, -1], 0.06, GR), part(rb(0.9, 0.42, 0.08, 0.04), IK, [0, 3.3, -1]), rod([0, 0.1, -1], [0, 1, -1], 0.1, IK)]);
export const relayGlow = () => merge([part(sp(0.17, 10, 8), MI, [0, 4.1, -1]), part(bx(0.74, 0.27, 0.02), MI, [0, 3.3, -0.95]), part(bx(0.74, 0.27, 0.02), MI, [0, 3.3, -1.05]), part(cy(0.55, 0.55, 0.04, 16), '#1d2b7a', [0, 1.1, 0])]);
export const wreckGeos = () => [ // satellite, rover, capsule
  merge([part(rb(1, 0.9, 1, 0.1), '#e8c65a', [0, 0.55, 0], [0.3, 0.2, 0.25]), part(rb(2.4, 0.06, 0.9, 0.02), '#3b6df0', [1.75, 0.9, 0], [0, 0.2, 0.3]), part(rb(1.5, 0.06, 0.9, 0.02), '#3b6df0', [-1.2, 0.25, 0.2], [0.2, 0.1, -0.2]), part(lathe([[0, 0], [0.4, 0.1], [0.65, 0.35]], 16), WH, [0, 1.05, 0.2], [0.5, 0, 0]), part(sp(0.08, 8, 6), CO, [0.1, 1.55, 0.42])]),
  merge([part(rb(1.4, 0.3, 2, 0.08), W2, [0, 0.6, 0], [0, 0, 0.16]), ...[[-0.8, 0.8], [0.8, 0.8], [-0.8, -0.8], [0.8, -0.8]].map(([x, z]) => part(cy(0.38, 0.38, 0.24, 14), DK, [x, 0.4 + x * 0.12, z], [0, 0, H + 0.16])), part(rb(0.6, 0.45, 0.5, 0.06), CO, [0, 0.95, -0.5], [0, 0, 0.16]), rod([0.2, 0.7, 0.5], [0.05, 1.9, 0.5], 0.04, GR), part(lathe([[0, 0], [0.35, 0.08], [0.55, 0.3]], 14), WH, [0.03, 1.85, 0.5], [0.9, 0, 0])]),
  merge([part(lathe([[0, 0], [1.05, 0.15], [1.1, 0.35], [0.4, 1.6], [0, 1.7]], 20), WH, [0, 0, 0], [0.35, 0, 0.2]), part(cy(1.09, 1.12, 0.16, 20), CO, [0, 0.3, 0.03], [0.35, 0, 0.2]), part(cy(0.24, 0.24, 0.06, 14), IK, [0, 0.95, 0.98], [1.2, 0, 0]), part(rb(0.5, 0.6, 0.06, 0.03), W2, [1.3, 0.1, 0.7], [H, 0, 0.4])])];
