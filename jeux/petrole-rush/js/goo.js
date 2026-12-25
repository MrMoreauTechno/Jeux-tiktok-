// Fluide au sol : des particules qui se repoussent, dessinées comme une seule nappe gluante.
import * as T from '../lib/three.module.min.js';
const MAX = 280, RES = 112, SIZE = 13.6, HALF = SIZE / 2, REST = 0.46;
export class Goo {
  constructor(scene) {
    this.n = 0; this.p = new Float32Array(MAX * 5); // x, z, vx, vz, taille
    this.f = new Float32Array(RES * RES); this.d = new Uint8Array(RES * RES); this.tex = new T.DataTexture(this.d, RES, RES, T.RedFormat); this.tex.magFilter = this.tex.minFilter = T.LinearFilter; this.tex.unpackAlignment = 1;
    this.u = { m: { value: this.tex }, a: { value: new T.Color() }, b: { value: new T.Color() }, t: { value: 0 } };
    const mt = new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'varying vec2 u;varying vec2 q;void main(){u=uv;q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D m;uniform vec3 a,b;uniform float t;varying vec2 u,q;
        void main(){float e=1./${RES}.;float f=texture2D(m,u).r;if(f<.16)discard;
          vec2 g=vec2(texture2D(m,u+vec2(e,0)).r-texture2D(m,u-vec2(e,0)).r,texture2D(m,u+vec2(0,e)).r-texture2D(m,u-vec2(0,e)).r);
          g+=.02*vec2(sin(q.x*3.+t*2.+q.y),cos(q.y*3.-t*1.7+q.x));vec3 n=normalize(vec3(-g.x*3.2,.62,-g.y*3.2));vec3 l=normalize(vec3(-.42,.85,.32));
          float d=max(dot(n,l),0.);vec3 h=normalize(l+normalize(vec3(.3,.8,.55)));float s=pow(max(dot(n,h),0.),60.);
          vec3 c=mix(a,b,smoothstep(.1,.95,d))+vec3(1.)*s*.9+b*pow(1.-n.y,2.)*.35;c=mix(vec3(.05,.045,.07),c,smoothstep(.2,.27,f));
          gl_FragColor=vec4(c,smoothstep(.16,.19,f));
          #include <colorspace_fragment>
        }` });
    this.m = new T.Mesh(new T.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), mt); this.m.position.y = 0.075; this.m.renderOrder = 1; this.m.visible = false; scene.add(this.m);
    this.head = new Int32Array(900); this.next = new Int32Array(MAX);
  }
  reset(z, liq) { this.n = 0; this.m.position.z = z; this.u.a.value.set(liq[0]); this.u.b.value.set(liq[1]); this.m.visible = false; }
  add(x, z, vx, vz) { if (this.n >= MAX) return; this.p.set([x, z, vx, vz, 0.75 + Math.random() * 0.5], this.n++ * 5); }
  kill(i) { this.n--; this.p.copyWithin(i * 5, this.n * 5, this.n * 5 + 5); }
  // px, pz : joueur en coordonnées locales ; range : portée d'aspiration ; eat : appelé pour chaque goutte avalée
  step(dt, px, pz, range, blocks, eat) {
    const { p, head, next } = this; if (!this.n) return; head.fill(-1); const C = 0.55, W = 28, ci = i => { const a = Math.min(W - 1, Math.max(0, (p[i * 5] + 7.5) / C | 0)), b = Math.min(W - 1, Math.max(0, (p[i * 5 + 1] + 7.5) / C | 0)); return a + b * W; };
    for (let i = 0; i < this.n; i++) { const c = ci(i); next[i] = head[c]; head[c] = i; }
    for (let i = 0; i < this.n; i++) { const o = i * 5, c = ci(i);
      for (const dc of [-W - 1, -W, -W + 1, -1, 0, 1, W - 1, W, W + 1]) { const cc = c + dc; if (cc < 0 || cc >= W * W) continue; for (let j = head[cc]; j >= 0; j = next[j]) { if (j <= i) continue; const q = j * 5, dx = p[o] - p[q], dz = p[o + 1] - p[q + 1], d2 = dx * dx + dz * dz; if (d2 > REST * REST || d2 < 1e-6) continue;
        const d = Math.sqrt(d2), f = (REST - d) / REST * 42 * dt / d, vs = 2.2 * dt; p[o + 2] += dx * f; p[o + 3] += dz * f; p[q + 2] -= dx * f; p[q + 3] -= dz * f; const ux = (p[q + 2] - p[o + 2]) * vs, uz = (p[q + 3] - p[o + 3]) * vs; p[o + 2] += ux; p[o + 3] += uz; p[q + 2] -= ux; p[q + 3] -= uz; } } }
    const fr = Math.exp(-dt * 1.7);
    for (let i = this.n; i--;) { const o = i * 5; let dx = px - p[o], dz = pz - p[o + 1]; const d = Math.hypot(dx, dz) || 1e-3;
      if (d < 0.5) { eat(p[o], p[o + 1]); this.kill(i); continue; } if (d < range) { const f = (1.25 - d / range) * 62 * dt / d; p[o + 2] += dx * f - dz * f * 0.35; p[o + 3] += dz * f + dx * f * 0.35; }
      p[o + 2] *= fr; p[o + 3] *= fr; p[o] += p[o + 2] * dt; p[o + 1] += p[o + 3] * dt;
      for (const b of blocks) { const ex = p[o] - b.x, ez = p[o + 1] - b.lz, w = b.w + 0.1 - Math.abs(ex), h = b.d + 0.1 - Math.abs(ez); if (w > 0 && h > 0) { if (w < h) { p[o] += Math.sign(ex || 1) * w; p[o + 2] *= -0.3; } else { p[o + 1] += Math.sign(ez || 1) * h; p[o + 3] *= -0.3; } } }
      for (const a of [0, 1]) if (Math.abs(p[o + a]) > 6.45) { p[o + a] = Math.sign(p[o + a]) * 6.45; p[o + 2 + a] *= -0.35; } }
  }
  draw(t) {
    this.m.visible = this.n > 0; if (!this.n) return; this.u.t.value = t; const { f, d, p } = this; f.fill(0); const S = RES / SIZE;
    for (let i = 0; i < this.n; i++) { const o = i * 5, cx = (p[o] + HALF) * S, cz = RES - (p[o + 1] + HALF) * S, r = 5.4 * p[o + 4], r2 = r * r; const x0 = Math.max(0, cx - r | 0), x1 = Math.min(RES - 1, cx + r + 1 | 0), y0 = Math.max(0, cz - r | 0), y1 = Math.min(RES - 1, cz + r + 1 | 0);
      for (let y = y0; y <= y1; y++) { const b = (y + 0.5 - cz) ** 2; for (let x = x0; x <= x1; x++) { const q = 1 - ((x + 0.5 - cx) ** 2 + b) / r2; if (q > 0) f[y * RES + x] += q * q * 0.52; } } }
    for (let i = 0; i < f.length; i++) { const v = f[i]; d[i] = v > 0 ? 255 * (1 - Math.exp(-v * 1.25)) : 0; } this.tex.needsUpdate = true;
  }
}
// Surface du lac : équation d'onde sur une grille, avec tourbillon à l'entrée de la pompe.
export class Waves {
  constructor(nx, nz) { this.nx = nx; this.nz = nz; this.h = new Float32Array(nx * nz); this.v = new Float32Array(nx * nz); }
  reset() { this.h.fill(0); this.v.fill(0); }
  hit(u, w, r, f) { const { nx, nz, v } = this, cx = u * (nx - 1), cz = w * (nz - 1); for (let j = Math.max(0, cz - r | 0); j < Math.min(nz, cz + r + 1); j++) for (let i = Math.max(0, cx - r | 0); i < Math.min(nx, cx + r + 1); i++) { const q = 1 - ((i - cx) ** 2 + (j - cz) ** 2) / (r * r); if (q > 0) v[j * nx + i] += f * q; } }
  step(dt) { const { nx, nz, h, v } = this, k = 95 * dt, da = Math.exp(-dt * 0.85); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i, x = h[c]; v[c] = (v[c] + (h[i ? c - 1 : c] + h[i < nx - 1 ? c + 1 : c] + h[j ? c - nx : c] + h[j < nz - 1 ? c + nx : c] - 4 * x) * k - x * dt * 1.5) * da; } for (let c = 0; c < h.length; c++) h[c] = Math.max(-0.9, Math.min(0.7, h[c] + v[c] * dt)); }
  write(at) { const { nx, nz, h } = this, a = at.array; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const c = j * nx + i; a[c * 3] = h[c]; a[c * 3 + 1] = h[i < nx - 1 ? c + 1 : c] - h[i ? c - 1 : c]; a[c * 3 + 2] = h[j < nz - 1 ? c + nx : c] - h[j ? c - nx : c]; } at.needsUpdate = true; }
}
