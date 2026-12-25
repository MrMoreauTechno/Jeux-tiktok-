// Le sol lunaire : relief, couche de poussière qui s'enlève en vrai, ciel.
import * as T from '../lib/three.module.min.js';
import { seeded, edge } from './eco.js';

export const N = 1024, W = 128, PER = N / W, C = 128, CELL = N / C; // 8 points de poussière par mètre ; cases de 1 m pour les robots et la carte
const HALF = W / 2, THICK = 0.17;
export const PAD = 6.6; // rayon de la base

// ----- relief ---------------------------------------------------------------
const AX = (() => { const a = []; for (let i = -62; i <= 62; i++) a.push(i); let s = 2; for (let x = 62; x < 420;) { x += s; s *= 1.34; a.push(x); a.unshift(-x); } return a; })();
const O = AX.indexOf(-62), NA = AX.length;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
function noise2(seed) {
  const r = seeded(seed), p = new Float32Array(4096); for (let i = 0; i < 4096; i++) p[i] = r();
  const at = (x, y) => p[((x & 63) + (y & 63) * 64)];
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v - 0.5; };
}
export class Ground {
  constructor(R, scene) {
    this.R = R; this.d = new Uint8Array(N * N); this.cs = new Int32Array(C * C); this.cd = new Uint8Array(C * C); this.inside = new Uint8Array(C * C); this.rects = []; this.cDirty = false;
    const tex = (d, n) => { const t = new T.DataTexture(d, n, n, T.RedFormat); t.magFilter = t.minFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
    this.tex = tex(this.d, N); this.ctex = tex(this.cd, C);
    this.u = { uM: { value: this.tex }, uC: { value: this.ctex }, uT: { value: grain() }, uDust: { value: new T.Color() }, uFloor: { value: new T.Color() }, uSun: { value: new T.Vector3(0, 1, 0) }, uZ: { value: new T.Vector3() }, uTime: { value: 0 }, uFade: { value: 1 } };
    this.geo = new T.BufferGeometry(); this.pos = new Float32Array(NA * NA * 3); this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3));
    const ix = []; for (let j = 0; j < NA - 1; j++) for (let i = 0; i < NA - 1; i++) { const a = j * NA + i, b = a + 1, c = a + NA, d = c + 1; ix.push(a, c, b, b, c, d); }
    this.geo.setIndex(ix); this.mat = this.material(4); this.m = new T.Mesh(this.geo, this.mat); this.m.receiveShadow = true; this.m.frustumCulled = false; scene.add(this.m);
  }
  // steps : finesse des rebords de poussière (0 = à plat, pour les petits téléphones)
  setDetail(steps) { if (this.steps === steps) return; const old = this.mat; this.m.material = this.mat = this.material(steps); old.dispose(); }
  material(steps) {
    this.steps = steps; const m = new T.MeshLambertMaterial();
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform sampler2D uM,uC,uT; uniform vec3 uDust,uFloor,uSun,uZ; uniform float uTime,uFade;
        float dustAt(vec2 p,float far){vec2 u=p*${(1 / W).toFixed(8)}+.5;float c=texture2D(uC,u).r;return far>.99?c:mix(texture2D(uM,u).r,c,far);}`)
        .replace('#include <map_fragment>', `
        vec2 P=vW.xz;vec3 V=vW-cameraPosition;float D=length(V);V/=D;
        float px=max(length(dFdx(P)),length(dFdy(P))),far=smoothstep(.16,.55,px);
        vec4 t1=texture2D(uT,P*.17),t2=texture2D(uT,P*.041+.37);
        float nz=((t1.b-.5)*.3+(t2.b-.5)*.35)*(1.-far),m=dustAt(P,far)+nz,aa=clamp(fwidth(m),.03,.45),k=smoothstep(.5-aa,.5+aa,m);
        float ao=texture2D(uC,P*${(1 / W).toFixed(8)}+.5).r;
        vec3 dust=uDust*(.66+.46*t1.b+.4*t2.b)*(1.-.12*(1.-ao)); vec3 fl=uFloor*(.97+.06*t2.b);
        float wall=0.,shade=0.;
        ${steps ? `if(k<.99&&far<.95){
          vec2 o=V.xz*min(1./max(-V.y,.1),5.5)*${THICK};
          for(int i=1;i<=${steps};i++){float f=float(i)/${steps}.;if(dustAt(P+o*f,far)+nz>.5){wall=1.2-f;break;}}
          vec2 q=P+o,l=uSun.xz/uSun.y*${THICK};
          shade=max(smoothstep(.35,.6,dustAt(q+l*.4,far)+nz),smoothstep(.35,.6,dustAt(q+l*.9,far)+nz));
          fl=mix(fl,fl*vec3(.5,.5,.62),shade*.85);
          if(wall>0.)fl=uDust*mix(.5,1.05,clamp(wall,0.,1.));
        }` : 'shade=smoothstep(.2,.5,m)*.8;fl=mix(fl,uDust*.6,shade);'}
        fl*=1.-.16*ao*(1.-step(.001,wall));
        diffuseColor.rgb=mix(fl,dust,k); float clean=(1.-k)*(1.-step(.001,wall))*(1.-shade);`)
        .replace('#include <normal_fragment_maps>', `
        vec2 g=((t1.rg-.5)*1.5+(t2.rg-.5)*.8)*k*(1.-far*.7);
        ${steps > 2 ? 'if(far<.9){float e=.09;g+=vec2(dustAt(P+vec2(e,0.),far)-m+nz,dustAt(P+vec2(0.,e),far)-m+nz)*-1.1*(1.-far)*smoothstep(.5,.75,m)*k;}' : ''}
        normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);`)
        .replace('#include <opaque_fragment>', `
        vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz); float sp=pow(max(dot(reflect(V,nw),uSun),0.),46.),fr=pow(1.-max(-dot(V,nw),0.),4.);
        outgoingLight+=clean*(vec3(1.,.97,.9)*sp*.32+vec3(.45,.6,1.)*fr*.1);
        float th=atan(P.y,P.x),ed=uZ.x*(1.+.06*sin(3.*th+uZ.y)+.04*sin(5.*th+uZ.z)),rd=length(P)-ed;
        float ln=smoothstep(.13+px,.05,abs(rd))*step(.3,fract(th*ed*.32-uTime*.25));
        outgoingLight=mix(outgoingLight*(1.-.35*smoothstep(0.,3.,rd)),vec3(.12,.95,.7),ln*.9);
        outgoingLight*=uFade;
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'sol' + steps; return m;
  }
  build(z) {
    this.z = z; const n = noise2(z.seed), n2 = noise2(z.seed + 1), r = seeded(z.seed + 2), H = this.H = new Float32Array(NA * NA);
    const cr = []; for (let i = 0; i < 3 + z.R / 9; i++) { const a = r() * 6.283, d = 13 + r() * z.R; cr.push([Math.cos(a) * d, Math.sin(a) * d, 2.4 + r() * 4.5]); }
    for (let j = 0; j < NA; j++) for (let i = 0; i < NA; i++) {
      const x = AX[i], y = AX[j], d = Math.hypot(x, y), o = j * NA + i;
      let h = n(x / 17, y / 17) * 2.3 + n2(x / 6 + 9, y / 6) * 0.42;
      for (const [cx, cy, R] of cr) { const q = Math.hypot(x - cx, y - cy) / R; if (q < 2) h += q < 1 ? -(1 - q * q) * R * 0.17 : 0; h += Math.exp(-(((q - 1.05) / 0.3) ** 2)) * R * 0.05; }
      h *= smooth(8, 15, d);
      const e = smooth(z.R * 1.15 + 3, z.R * 1.15 + 75, d); if (e > 0) h += e * 0.8 * (6 + 34 * Math.abs(n2(x / 62 + 3, y / 62)) + 30 * (n(x / 95 + 7, y / 95) + 0.35) + n(x / 24, y / 24) * 7);
      H[o] = h; this.pos.set([x, h, y], o * 3);
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.computeVertexNormals();
    this.u.uDust.value.setHSL(z.dust[0] / 360, z.dust[1], z.dust[2]); this.u.uFloor.value.set(z.floor); this.u.uZ.value.set(z.R, z.a, z.b);
    // rochers et cristaux
    this.rocks = []; for (let i = 0; i < 5 + z.R / 5; i++) { const a = r() * 6.283, d = 11 + r() * (z.R - 13), s = 0.5 + r() * 1.1; this.rocks.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: s, a: r() * 6 }); }
    this.gems = []; for (let i = 0; i < z.crystals; i++) { const a = r() * 6.283, d = 9 + r() * (z.R * 0.9 - 9); const x = Math.cos(a) * d, y = Math.sin(a) * d; this.gems.push({ x, z: Math.hypot(x, y - 8) < 6 ? -y : y, a: r() * 6 }); }
    this.fill();
  }
  fill(bits) { // bits : sauvegarde de la poussière restante, sur une grille de 256 x 256
    const { d, z } = this, B = 256, b = (i, j) => { const o = Math.min(B - 1, Math.max(0, j)) * B + Math.min(B - 1, Math.max(0, i)); return bits[o >> 3] >> (o & 7) & 1; };
    d.fill(255);
    if (bits) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) / 4 - 0.5, y = (j + 0.5) / 4 - 0.5, a = Math.floor(x), c = Math.floor(y), u = x - a, v = y - c; d[j * N + i] = 255 * ((b(a, c) * (1 - u) + b(a + 1, c) * u) * (1 - v) + (b(a, c + 1) * (1 - u) + b(a + 1, c + 1) * u) * v); }
    const disc = (x, y, r) => { const cx = (x + HALF) * PER, cy = (y + HALF) * PER, q = r * PER; for (let j = Math.floor(cy - q - 1); j <= cy + q + 1; j++) for (let i = Math.floor(cx - q - 1); i <= cx + q + 1; i++) { if (i < 0 || j < 0 || i >= N || j >= N) continue; const v = 255 * Math.min(1, Math.max(0, Math.hypot(i + 0.5 - cx, j + 0.5 - cy) - q + 0.5)); if (v < d[j * N + i]) d[j * N + i] = v; } };
    disc(0, 0, PAD); for (const o of this.rocks) disc(o.x, o.z, o.r * 0.95);
    this.total = this.left = 0;
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) {
      let s = 0; for (let y = 0; y < CELL; y++) { const o = (j * CELL + y) * N + i * CELL; for (let x = 0; x < CELL; x++) s += d[o + x]; }
      const o = j * C + i, x = i + 0.5 - HALF, y = j + 0.5 - HALF; this.cs[o] = s; this.cd[o] = s / 64; this.inside[o] = Math.hypot(x, y) < edge(z, x, y) - 0.9 ? 1 : 0;
      if (this.inside[o]) { this.left += s; this.total += Math.hypot(x, y) > PAD ? 64 * 255 : 0; }
    }
    this.tex.needsUpdate = this.ctex.needsUpdate = true; this.rects.length = 0;
  }
  bits() { const B = 256, o = new Uint8Array(B * B / 8); for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) if (this.d[(j * 4 + 2) * N + i * 4 + 2] > 127) o[(j * B + i) >> 3] |= 1 << (i & 7); return o; }
  get pct() { return 1 - this.left / this.total; }
  height(x, y) { // même découpe en triangles que le relief affiché
    const X = Math.min(123.999, Math.max(0, x + 62)), Y = Math.min(123.999, Math.max(0, y + 62)), i = X | 0, j = Y | 0, u = X - i, v = Y - j, o = (j + O) * NA + i + O, H = this.H, b = H[o + 1], c = H[o + NA];
    return u + v < 1 ? H[o] + (b - H[o]) * u + (c - H[o]) * v : H[o + NA + 1] + (c - H[o + NA + 1]) * (1 - u) + (b - H[o + NA + 1]) * (1 - v);
  }
  dust(x, y) { const i = ((x + HALF) * PER) | 0, j = ((y + HALF) * PER) | 0; return i < 0 || j < 0 || i >= N || j >= N ? 1 : this.d[j * N + i] / 255; }
  floor(x, y) { return this.height(x, y) - (1 - this.dust(x, y)) * THICK; }
  // Nettoie un rectangle orienté (centre, direction, demi-largeur, demi-profondeur). Renvoie la surface nettoyée en m².
  sweep(x, y, fx, fy, hw, hd, max = 1e9) {
    const cx = (x + HALF) * PER, cy = (y + HALF) * PER, a = hw * PER, b = hd * PER, ex = Math.abs(fy) * a + Math.abs(fx) * b + 1, ey = Math.abs(fx) * a + Math.abs(fy) * b + 1;
    const x0 = Math.max(0, Math.floor(cx - ex)), x1 = Math.min(N - 1, Math.ceil(cx + ex)), y0 = Math.max(0, Math.floor(cy - ey)), y1 = Math.min(N - 1, Math.ceil(cy + ey)); if (x0 > x1 || y0 > y1) return 0;
    const { d, cs, inside } = this; let sum = 0, lost = 0; max *= 64 * 255;
    for (let j = y0; j <= y1 && sum < max; j++) for (let i = x0; i <= x1; i++) {
      const o = j * N + i, was = d[o]; if (!was) continue; const dx = i + 0.5 - cx, dy = j + 0.5 - cy, p = a + 0.5 - Math.abs(dx * fy - dy * fx), q = b + 0.5 - Math.abs(dx * fx + dy * fy); if (p <= 0 || q <= 0) continue;
      const now = 255 * (1 - Math.min(1, p) * Math.min(1, q)) | 0; if (now >= was) continue; d[o] = now; const c = (j >> 3) * C + (i >> 3); cs[c] -= was - now; sum += was - now; if (inside[c]) lost += was - now;
    }
    if (sum) { this.left -= lost; this.rects.push([x0, y0, x1 - x0 + 1, y1 - y0 + 1]); this.cDirty = true; }
    return sum / 16320;
  }
  ring(x, y, r) { // onde de choc : nettoie tout un disque
    const cx = (x + HALF) * PER, cy = (y + HALF) * PER, q = r * PER, d = this.d, y0 = Math.max(0, Math.floor(cy - q)), y1 = Math.min(N - 1, Math.ceil(cy + q)); let sum = 0;
    for (let j = y0; j <= y1; j++) { const h = Math.sqrt(Math.max(0, q * q - (j + 0.5 - cy) ** 2)), i1 = Math.min(N - 1, cx + h | 0); for (let i = Math.max(0, cx - h | 0); i <= i1; i++) { const o = j * N + i, v = d[o]; if (!v) continue; d[o] = 0; const c = (j >> 3) * C + (i >> 3); this.cs[c] -= v; sum += v; if (this.inside[c]) this.left -= v; } }
    if (sum) { const x0 = Math.max(0, Math.floor(cx - q)); this.rects.push([x0, y0, Math.min(N, Math.ceil(cx + q) + 1) - x0, y1 - y0 + 1]); this.cDirty = true; } return sum / 16320;
  }
  flush(coarse) { // n'envoie à la carte graphique que les zones modifiées
    if (this.rects.length) {
      const R = this.R, gl = R.getContext(), t = R.properties.get(this.tex).__webglTexture;
      if (t && !this.whole) {
        R.state.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, N);
        for (const [x, y, w, h] of this.rects) { gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.UNSIGNED_BYTE, this.d); }
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
      } else this.tex.needsUpdate = true;
      this.rects.length = 0;
    }
    if (coarse && this.cDirty) { this.cDirty = false; for (let i = 0; i < C * C; i++) this.cd[i] = this.cs[i] >> 6; this.ctex.needsUpdate = true; }
  }
  // Case poussiéreuse la plus proche ; busy éloigne les robots les uns des autres
  nearest(x, y, min = 0.25, busy) {
    let best = null, bd = 1e9; const lim = min * 16320;
    for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { const o = j * C + i; if (!this.inside[o] || this.cs[o] < lim) continue; const a = i + 0.5 - HALF, b = j + 0.5 - HALF; let d = Math.hypot(a - x, b - y); if (busy) for (const t of busy) { const e = Math.hypot(a - t.x, b - t.z); if (e < 9) d += (9 - e) * 2.5; } if (d < bd) { bd = d; best = { x: a, z: b, d }; } }
    return best;
  }
}
// Grain de la poussière : cailloux et petits trous, en relief (rouge, vert) et en clarté (bleu)
function grain() {
  const n = 512, r = seeded(4), h = new Float32Array(n * n), add = (cx, cy, q, f) => { const R = Math.ceil(q * 1.5); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const o = ((cy + j + n) % n) * n + (cx + i + n) % n, t = Math.hypot(i, j) / q; h[o] += f(t); } };
  for (let i = 0; i < 260; i++) { const q = 5 + r() * r() * 26; add(r() * n | 0, r() * n | 0, q, t => (t < 1 ? -(1 - t * t) * 0.32 : 0) + Math.exp(-(((t - 1.05) / 0.2) ** 2)) * 0.12); }
  for (let i = 0; i < 1500; i++) { const q = 1.6 + r() * r() * 7; add(r() * n | 0, r() * n | 0, q, t => (t < 1 ? Math.sqrt(1 - t * t) * q * 0.055 : 0)); }
  for (let i = 0; i < n * n; i++) h[i] += (r() - 0.5) * 0.07;
  const d = new Uint8Array(n * n * 4), at = (x, y) => h[((y + n) % n) * n + (x + n) % n], cl = v => Math.max(0, Math.min(255, v));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) d.set([cl(128 + (at(x + 1, y) - at(x - 1, y)) * 260), cl(128 + (at(x, y + 1) - at(x, y - 1)) * 260), cl(128 + h[y * n + x] * 190), 255], (y * n + x) * 4);
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// ----- ciel -----------------------------------------------------------------
export function sky(scene) {
  const g = new T.Group(), r = seeded(8), p = [], c = [], col = new T.Color();
  for (let i = 0; i < 900; i++) { const a = r() * 6.283, y = r() * 1.02 - 0.02, q = Math.sqrt(1 - y * y); p.push(Math.cos(a) * q * 600, y * 600, Math.sin(a) * q * 600); col.setHSL(r() < 0.3 ? 0.08 : 0.6, 0.5, 0.45 + r() * r() * 0.55); c.push(col.r, col.g, col.b); }
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(p, 3)); s.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.add(new T.Points(s, new T.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, depthWrite: false })));
  const cv = (n, f) => { const e = document.createElement('canvas'); e.width = e.height = n; f(e.getContext('2d'), n); const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; return t; };
  const sprite = (t, x, y, z, s2, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(s2, s2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, ...o })); m.position.set(x, y, z); m.lookAt(0, 0, 0); g.add(m); return m; };
  const neb = cv(256, (x, n) => { for (let i = 0; i < 46; i++) { const a = n / 2 + (r() - 0.5) * 150, b = n / 2 + (r() - 0.5) * 70, q = 18 + r() * 46, k = x.createRadialGradient(a, b, 0, a, b, q); k.addColorStop(0, `hsla(${215 + r() * 50},80%,45%,.09)`); k.addColorStop(1, 'transparent'); x.fillStyle = k; x.fillRect(0, 0, n, n); } });
  sprite(neb, -260, 190, -480, 620, { blending: T.AdditiveBlending }); sprite(neb, 420, 240, 260, 640, { blending: T.AdditiveBlending });
  const earth = cv(384, (x, n) => { // la Terre : continents et nuages en bruit, éclairés sur une sphère
    const nz = [noise2(31), noise2(32)], fb = (f, a, b) => f(a, b) + f(a * 2.1 + 7, b * 2.1) * 0.5 + f(a * 4.3, b * 4.3 + 5) * 0.27 + f(a * 9, b * 9) * 0.13, im = x.createImageData(n, n), h = n / 2, q = h - 22;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i + 0.5 - h) / q, v = (j + 0.5 - h) / q, d = Math.hypot(u, v), o = (j * n + i) * 4; if (d >= 1) { const g = Math.max(0, 1 - (d - 1) * 9); im.data.set([95, 170, 255, 150 * g * g * smooth(1.1, -0.7, u + v)], o); continue; }
      const w = Math.sqrt(1 - d * d), lo = Math.atan2(u, w) * 2.1 + 21, la = Math.asin(v) * 2.3 + 14, e = fb(nz[0], lo, la), cl = smooth(0.06, 0.34, fb(nz[1], lo * 1.3 + la * 0.5, la * 2.2)), ice = smooth(0.8, 0.9, Math.abs(v) + e * 0.12);
      let c = e > 0.04 ? (e > 0.26 || Math.abs(v) < 0.2 && e > 0.13 ? [196, 172, 108] : [72, 146, 78]) : e > -0.03 ? [58, 160, 214] : [24, 88, 184]; c = c.map((k, z) => k + ([244, 249, 255][z] - k) * Math.max(cl * 0.9, ice)); const li = 0.05 + 1.12 * Math.max(0, Math.min(1, (-u * 0.55 - v * 0.42 + w * 0.72) * 1.15)), rim = (1 - w) ** 3 * 0.55;
      im.data.set([c[0] * li + 60 * rim, c[1] * li + 120 * rim, c[2] * li + 200 * rim, 255 * Math.min(1, (1 - d) * q)], o);
    }
    x.putImageData(im, 0, 0);
  });
  sprite(earth, 105, 175, -500, 118);
  g.traverse(o => { o.frustumCulled = false; o.renderOrder = -1; }); scene.add(g); return g;
}
