// Le sol lunaire, sans fin : relief et poussière sont créés autour du joueur au fur et à mesure.
import * as T from '../lib/three.module.min.js';
import { seeded, SEC, look, rich, hash } from './eco.js';

// La poussière est rangée par morceaux de 16 m (8 points par mètre). 4 morceaux = 1 secteur de 32 m.
// Les textures sont « en rouleau » : quand on avance, seule la bande qui entre dans la vue est refaite.
const CH = 16, CT = 128, CC = 16, PER = 8, N = 1024, C = 128, THICK = 0.17, FULLSUM = 16320;
export const PAD = 6.6; // rayon de la base
const key = (x, z) => (x + 32768) * 65536 + (z + 32768), unkey = k => [Math.floor(k / 65536) - 32768, k % 65536 - 32768];
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const FULL = new Uint8Array(CT * CT).fill(255), EMPTY = new Uint8Array(CT * CT), CFULL = new Uint16Array(CC * CC).fill(FULLSUM), CEMPTY = new Uint16Array(CC * CC);
export const sectorOf = v => Math.floor((v + SEC / 2) / SEC);

// ----- relief ---------------------------------------------------------------
const lat = (i, j, s) => hash(i, j, s) - 0.5;
function noise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = lat(i, j, s), q = lat(i, j + 1, s); const t = p + (lat(i + 1, j, s) - p) * u; return t + (q + (lat(i + 1, j + 1, s) - q) * u - t) * v; }
function craters(x, y, cell, r0, r1, deep, s) { // un cratère au plus par case
  let h = 0; const i = Math.floor(x / cell), j = Math.floor(y / cell);
  for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const k = hash(a, b, s); if (k > 0.62) continue; const R = r0 + (r1 - r0) * k / 0.62, dx = x - (a + 0.25 + hash(a, b, s + 1) * 0.5) * cell, dy = y - (b + 0.25 + hash(a, b, s + 2) * 0.5) * cell, q = Math.sqrt(dx * dx + dy * dy) / R; if (q > 1.9) continue; if (q < 1) h -= (1 - q * q) * R * deep; const e = (q - 1.05) / 0.3; h += Math.exp(-e * e) * R * deep * 0.3; }
  return h;
}
export function relief(x, y) {
  const d = Math.hypot(x, y), f = smooth(9, 26, d); if (!f) return 0; const m = Math.max(0, noise(x / 190 + 4, y / 190, 5) - 0.02);
  return f * (noise(x / 210, y / 210, 1) * 20 * smooth(20, 120, d) + noise(x / 46, y / 46, 2) * 4.6 + noise(x / 17, y / 17, 3) * 2 + noise(x / 6, y / 6, 4) * 0.4 + m * 70 * smooth(50, 170, d) * (0.75 + noise(x / 38, y / 38, 6)) + craters(x, y, 36, 2.4, 6.5, 0.17, 10) + craters(x, y, 170, 16, 34, 0.2, 20) * smooth(30, 80, d));
}
export const bend = { k: 1 }; // la Lune est ronde : l'horizon descend. k grandit avec les véhicules géants, pour garder la même courbe à l'écran
export const curve = d => { const q = Math.max(0, d - 56 * bend.k); return q * q / (2200 * bend.k); };

// Texture en rouleau : n cases de côté, une tous les `step` mètres, valide à `half` cases autour du centre
class Roll {
  constructor(n, step, half, make, tex, fmt, type) { Object.assign(this, { n, step, half, make, tex, fmt, type }); this.ch = tex.image.data.length / (n * n); this.r = null; }
  move(up, cx, cz) {
    const { half, step } = this, x0 = Math.round(cx / step) - half, z0 = Math.round(cz / step) - half, x1 = x0 + 2 * half, z1 = z0 + 2 * half, o = this.r; if (o && o[0] === x0 && o[1] === z0) return; this.r = [x0, z0, x1, z1];
    if (!o || x0 > o[2] || x1 < o[0] || z0 > o[3] || z1 < o[1]) { this.box(up, x0, z0, x1, z1); return; }
    if (z0 < o[1]) this.box(up, x0, z0, x1, o[1] - 1); if (z1 > o[3]) this.box(up, x0, o[3] + 1, x1, z1); const a = Math.max(z0, o[1]), b = Math.min(z1, o[3]); if (x0 < o[0]) this.box(up, x0, a, o[0] - 1, b); if (x1 > o[2]) this.box(up, o[2] + 1, a, x1, b);
  }
  box(up, x0, z0, x1, z1) { const m = this.n - 1, d = this.tex.image.data; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.make(x, z, d, ((z & m) * this.n + (x & m)) * this.ch); this.send(up, x0, z0, x1, z1); }
  send(up, x0, z0, x1, z1) { const m = this.n - 1; for (let z = z0; z <= z1;) { const h = Math.min(z1 - z + 1, this.n - (z & m)); for (let x = x0; x <= x1;) { const w = Math.min(x1 - x + 1, this.n - (x & m)); up(this.tex, this.tex.image.data, this.n, x & m, z & m, w, h, this.fmt, this.type, x & m, z & m); x += w; } z += h; } }
}

export class Ground {
  constructor(R, scene) {
    this.R = R; const gl = this.gl = R.getContext(); this.chunks = new Map(); this.secs = new Map(); this.done = new Set(); this.gemGot = new Map(); this.lv = new Map(); this.best = 0; this.slots = new Array(64).fill(null); this.queue = []; this.touched = new Set(); this.p = [0, 0]; this.wide = 0;
    const tex = (d, n, f, t, filter) => { const x = new T.DataTexture(d, n, n, f, t); x.magFilter = x.minFilter = filter; x.wrapS = x.wrapT = T.RepeatWrapping; x.unpackAlignment = 1; x.needsUpdate = true; R.initTexture(x); return x; };
    this.tex = tex(new Uint8Array(N * N).fill(255), N, T.RedFormat, T.UnsignedByteType, T.LinearFilter); this.ctex = tex(new Uint8Array(C * C).fill(255), C, T.RedFormat, T.UnsignedByteType, T.LinearFilter); this.tex.image.data = null; // la poussière vit dans les morceaux
    const h0 = tex(new Float32Array(256 * 256), 256, T.RedFormat, T.FloatType, T.NearestFilter), h1 = tex(new Float32Array(128 * 128), 128, T.RedFormat, T.FloatType, T.NearestFilter), far = tex(new Uint8Array(256 * 256 * 4), 256, T.RGBAFormat, T.UnsignedByteType, T.LinearFilter), h2 = tex(new Float32Array(128 * 128), 128, T.RedFormat, T.FloatType, T.NearestFilter), far2 = tex(new Uint8Array(256 * 256 * 4), 256, T.RGBAFormat, T.UnsignedByteType, T.LinearFilter);
    const col = [0, 0, 0]; this.h0 = new Roll(256, 1, 74, (x, z, d, o) => { d[o] = relief(x, z); }, h0, gl.RED, gl.FLOAT); this.h1 = new Roll(128, 8, 50, (x, z, d, o) => { d[o] = relief(x * 8, z * 8); }, h1, gl.RED, gl.FLOAT);
    this.far = new Roll(256, 4, 100, (x, z, d, o) => { look(x * 4 + 2, z * 4 + 2, col); d[o] = col[0] * 255; d[o + 1] = col[1] * 255; d[o + 2] = col[2] * 255; d[o + 3] = this.avg(x, z); }, far, gl.RGBA, gl.UNSIGNED_BYTE);
    // vue très large des véhicules géants : relief tous les 32 m, couleur et poussière tous les 16 m, jusqu'à 1,5 km
    this.h2 = new Roll(128, 32, 50, (x, z, d, o) => { d[o] = relief(x * 32, z * 32); }, h2, gl.RED, gl.FLOAT);
    this.far2 = new Roll(256, 16, 100, (x, z, d, o) => { look(x * 16 + 8, z * 16 + 8, col); d[o] = col[0] * 255; d[o + 1] = col[1] * 255; d[o + 2] = col[2] * 255; d[o + 3] = this.avg2(x, z); }, far2, gl.RGBA, gl.UNSIGNED_BYTE);
    this.u = { uM: { value: this.tex }, uC: { value: this.ctex }, uT: { value: grain() }, uF: { value: far }, uH0: { value: h0 }, uH1: { value: h1 }, uH2: { value: h2 }, uF2: { value: far2 }, uK: { value: 1 }, uFade: { value: new T.Vector2(270, 372) }, uWide: { value: 0 }, uSun: { value: new T.Vector3(0, 1, 0) }, uCen: { value: new T.Vector2() }, uPl: { value: new T.Vector2() }, uSec: { value: new T.Vector4(0, 0, 0, 0) }, uTime: { value: 0 } };
    // trois grilles en un seul maillage : 1 m près du joueur, 8 m jusqu'à l'horizon, 32 m pour les véhicules géants (y = numéro de la grille)
    const v = [], ix = [], grid = (n, s, y, hole) => { const o = v.length / 3; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) v.push(i * s, y, j * s); const w = 2 * n + 1; for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) { if (hole && i >= -hole && i < hole && j >= -hole && j < hole) continue; const a = o + (j + n) * w + i + n, b = a + 1, c = a + w, d = c + 1; ix.push(a, c, b, b, c, d); } }; grid(64, 1, 0); grid(48, 8, 1, 8); this.small = ix.length; grid(48, 32, 2, 11);
    this.geo = new T.BufferGeometry(); this.geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); this.geo.setIndex(ix); this.geo.setDrawRange(0, this.small); this.mat = this.material(4); this.m = new T.Mesh(this.geo, this.mat); this.m.receiveShadow = true; this.m.frustumCulled = false; scene.add(this.m);
    this.up = (t, data, W, sx, sy, w, h, fmt, type, x, y) => { R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(t).__webglTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, sx); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, sy); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, fmt, type, data); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); };
  }
  // steps : finesse des rebords de poussière (0 = à plat, pour les petits téléphones)
  setDetail(steps) { if (this.steps === steps) return; const old = this.mat; this.m.material = this.mat = this.material(steps); old.dispose(); }
  material(steps) {
    this.steps = steps; const m = new T.MeshLambertMaterial();
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        varying vec3 vW;uniform highp sampler2D uH0,uH1,uH2;uniform vec2 uCen,uPl;uniform float uK,uWide;
        float h0(ivec2 p){return texelFetch(uH0,p&255,0).r;} float h1(ivec2 p){return texelFetch(uH1,p&127,0).r;} float h2(ivec2 p){return texelFetch(uH2,p&127,0).r;}
        float s2(vec2 w){vec2 q=w/32.;ivec2 i=ivec2(floor(q));vec2 f=fract(q);return mix(mix(h2(i),h2(i+ivec2(1,0)),f.x),mix(h2(i+ivec2(0,1)),h2(i+1),f.x),f.y);}
        vec3 m2(vec2 w){return normalize(vec3(s2(w-vec2(32.,0.))-s2(w+vec2(32.,0.)),64.,s2(w-vec2(0.,32.))-s2(w+vec2(0.,32.))));}
        vec3 n0(ivec2 p){return normalize(vec3(h0(p-ivec2(1,0))-h0(p+ivec2(1,0)),2.,h0(p-ivec2(0,1))-h0(p+ivec2(0,1))));}
        vec3 n1(ivec2 p){return normalize(vec3(h1(p-ivec2(1,0))-h1(p+ivec2(1,0)),16.,h1(p-ivec2(0,1))-h1(p+ivec2(0,1))));}`)
        .replace('#include <beginnormal_vertex>', `
        vec2 wp=position.xz+uCen;float gh;vec3 objectNormal;
        if(position.y<.5){ivec2 p=ivec2(floor(wp+.5));gh=h0(p);objectNormal=n0(p);float b=smoothstep(46.,63.5,max(abs(position.x),abs(position.z)));
          if(b>0.){vec2 q=wp/8.;ivec2 i=ivec2(floor(q));vec2 f=fract(q);gh=mix(gh,mix(mix(h1(i),h1(i+ivec2(1,0)),f.x),mix(h1(i+ivec2(0,1)),h1(i+1),f.x),f.y),b);objectNormal=normalize(mix(objectNormal,mix(mix(n1(i),n1(i+ivec2(1,0)),f.x),mix(n1(i+ivec2(0,1)),n1(i+1),f.x),f.y),b));}
        }else if(position.y<1.5){ivec2 p=ivec2(floor(wp/8.+.5));gh=h1(p);objectNormal=n1(p);float b=uWide*smoothstep(290.,380.,max(abs(position.x),abs(position.z)));if(b>0.){gh=mix(gh,s2(wp),b);objectNormal=normalize(mix(objectNormal,m2(wp),b));}
        }else{gh=s2(wp)-.4;objectNormal=m2(wp);}`)
        .replace('#include <begin_vertex>', 'float cd=max(0.,distance(wp,uPl)-56.*uK);vec3 transformed=vec3(wp.x,gh-cd*cd/(2200.*uK),wp.y);')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvW=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vW; uniform sampler2D uM,uC,uT,uF,uF2; uniform vec2 uFade; uniform float uWide; uniform vec3 uSun; uniform vec2 uPl; uniform vec4 uSec; uniform float uTime;
        float dustAt(vec2 p,float far){vec2 u=p*${1 / 128};float c=texture2D(uC,u).r;return far>.99?c:mix(texture2D(uM,u).r,c,far);}`)
        .replace('#include <map_fragment>', `
        vec2 P=vW.xz;vec3 V=vW-cameraPosition;float D=length(V);V/=D;
        float px=max(length(dFdx(P)),length(dFdy(P))),far=smoothstep(.16,.55,px);
        vec4 t1=texture2D(uT,P*.17),t2=texture2D(uT,P*.041+.37),fa=texture2D(uF,P*${1 / 1024});
        vec2 ap=abs(P-uPl);if(uWide>0.)fa=mix(fa,texture2D(uF2,P/4096.),smoothstep(350.,385.,max(ap.x,ap.y)));float rim=smoothstep(44.,53.,max(ap.x,ap.y));
        vec3 uDust=fa.rgb*fa.rgb,uFloor=mix(vec3(.9,.91,.95),uDust/max(max(uDust.r,uDust.g),uDust.b),.1);
        float nz=((t1.b-.5)*.3+(t2.b-.5)*.35)*(1.-far),m=mix(dustAt(P,far)+nz,fa.a,rim),aa=clamp(fwidth(m),.03,.45),k=smoothstep(.5-aa,.5+aa,m);
        float ao=mix(texture2D(uC,P*${1 / 128}).r,fa.a,rim);
        vec3 dust=uDust*(.66+.46*t1.b+.4*t2.b)*(1.-.12*(1.-ao)); vec3 fl=uFloor*(.97+.06*t2.b);
        float wall=0.,shade=0.;
        ${steps ? `if(k<.99&&far<.95&&rim<.5){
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
        ${steps > 2 ? 'if(far<.9&&rim<.5){float e=.09;g+=vec2(dustAt(P+vec2(e,0.),far)-m+nz,dustAt(P+vec2(0.,e),far)-m+nz)*-1.1*(1.-far)*smoothstep(.5,.75,m)*k;}' : ''}
        normal=normalize(normal-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz);`)
        .replace('#include <opaque_fragment>', `
        vec3 nw=normalize((vec4(normal,0.)*viewMatrix).xyz); float sp=pow(max(dot(reflect(V,nw),uSun),0.),46.),fr=pow(1.-max(-dot(V,nw),0.),4.);
        outgoingLight+=clean*(vec3(1.,.97,.9)*sp*.32+vec3(.45,.6,1.)*fr*.1);
        if(uSec.w>0.){vec2 e=abs(P-uSec.xy);float b=max(e.x,e.y),ln=smoothstep(.12+px,.04,abs(b-uSec.z+.15))*step(.35,fract((P.x+P.y)*.25-uTime*.3));outgoingLight=mix(outgoingLight,vec3(.12,.95,.7),ln*.85*uSec.w);}
        outgoingLight*=1.-smoothstep(uFade.x,uFade.y,length(ap));
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'sol2-' + steps; return m;
  }

  // ----- secteurs ------------------------------------------------------------
  // Contenu fixe d'un secteur : rochers, épave. Toujours le même pour un même endroit.
  things(sx, sz) {
    const k = key(sx, sz); this.cache ??= new Map(); let t = this.cache.get(k); if (t) return t; if (this.cache.size > 4000) this.cache.clear();
    const r = seeded(hash(sx, sz, 77) * 1e9 | 0), X = sx * SEC, Z = sz * SEC, home = !sx && !sz, put = (m, a) => { for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * (SEC - 7), z = (r() - 0.5) * (SEC - 7); if (Math.hypot(x, z) > m && !a.some(o => Math.hypot(o.x - X - x, o.z - Z - z) < 3.4)) return { x: X + x, z: Z + z, a: r() * 6 }; } return null; };
    const rocks = [], all = []; let wreck = null; for (let i = 0; i < 1 + r() * 3.4; i++) { const o = put(home ? 11 : 6, all); if (o) { o.r = 0.5 + r() ** 2 * 1.4; rocks.push(o); all.push(o); } }
    for (let i = 0; i < (home ? 5 : 1 + r() * 2.6); i++) { const o = put(home ? 10.5 : 4, all); if (o) all.push(o); } // écarte l'épave du centre et des rochers
    if (!home && r() < 0.09) { wreck = put(7, all); if (wreck) { wreck.kind = Math.floor(r() * 3); wreck.r = 1.3; } }
    t = { rocks, wreck, d: Math.max(Math.abs(sx), Math.abs(sz)) }; this.cache.set(k, t); return t;
  }
  ringDone(d) { for (let i = -d; i <= d; i++) if (!this.isDone(i, -d) || !this.isDone(i, d) || !this.isDone(-d, i) || !this.isDone(d, i)) return false; return true; }
  got(sx, sz) { return this.gemGot.get(key(sx, sz)) || 0; }
  // Rang du butin d'un secteur : celui du joueur, figé dès qu'on touche au secteur
  level(sx, sz) { return this.lv.get(key(sx, sz)) ?? this.best; }
  lock(sx, sz) { const k = key(sx, sz); if (!this.lv.has(k)) this.lv.set(k, this.best); }
  take(sx, sz, bit) { this.lock(sx, sz); this.gemGot.set(key(sx, sz), this.got(sx, sz) | 1 << bit); }
  // Secteur fini par un véhicule géant : tout est ramassé, on n'en garde que le nom
  wipe(sx, sz) { const k = key(sx, sz); this.lv.delete(k); this.gemGot.delete(k); }
  empty(sx, sz) { const k = key(sx, sz); return this.done.has(k) && !this.lv.has(k); }
  isDone(sx, sz) { return this.done.has(key(sx, sz)); }
  sector(sx, sz) { const k = key(sx, sz); let s = this.secs.get(k); if (!s) { s = { sx, sz, left: 0, total: 0, rich: rich(Math.max(Math.abs(sx), Math.abs(sz))) }; if (!this.done.has(k)) for (let i = 0; i < 4; i++) { const cx = sx * 2 - 1 + (i & 1), cz = sz * 2 - 1 + (i >> 1), c = this.chunk(cx, cz); s.left += c.left; s.total += this.pristine(cx, cz).left; } s.total ||= 1; this.secs.set(k, s); } return s; }
  seen(sx, sz) { const s = this.secs.get(key(sx, sz)); return s ? 1 - s.left / s.total : 0; }
  pct(sx, sz) { return this.isDone(sx, sz) ? 1 : 1 - this.sector(sx, sz).left / this.sector(sx, sz).total; }
  pristine(cx, cz) { // morceau d'origine : plein, sauf sous la base et les rochers
    const sx = Math.floor((cx + 1) / 2), sz = Math.floor((cz + 1) / 2), t = this.things(sx, sz), X = cx * CH, Z = cz * CH, near = (o, r) => o.x + r > X && o.x - r < X + CH && o.z + r > Z && o.z - r < Z + CH, holes = t.rocks.filter(o => near(o, o.r)).map(o => [o.x, o.z, o.r * 0.95]); if (near({ x: 0, z: 0 }, PAD)) holes.push([0, 0, PAD]); if (t.wreck && near(t.wreck, 1.2)) holes.push([t.wreck.x, t.wreck.z, 1]);
    if (!holes.length) return { d: FULL, cs: CFULL, left: 256 * FULLSUM, shared: 1 };
    const d = FULL.slice(); for (const [x, z, r] of holes) { const a = (x - X) * PER, b = (z - Z) * PER, q = r * PER; for (let j = Math.max(0, Math.floor(b - q - 1)); j < Math.min(CT, b + q + 1); j++) for (let i = Math.max(0, Math.floor(a - q - 1)); i < Math.min(CT, a + q + 1); i++) { const v = 255 * Math.min(1, Math.max(0, Math.hypot(i + 0.5 - a, j + 0.5 - b) - q + 0.5)); if (v < d[j * CT + i]) d[j * CT + i] = v; } }
    return this.sum({ d });
  }
  sum(c) { c.cs = new Uint16Array(CC * CC); c.left = 0; for (let j = 0; j < CT; j++) for (let i = 0; i < CT; i++) { const v = c.d[j * CT + i]; c.cs[(j >> 3) * CC + (i >> 3)] += v; c.left += v; } return c; }
  chunk(cx, cz) { const k = key(cx, cz), c = this.chunks.get(k); if (c) return c; if (this.isDone(Math.floor((cx + 1) / 2), Math.floor((cz + 1) / 2))) return { d: EMPTY, cs: CEMPTY, left: 0, shared: 1 }; const p = this.pristine(cx, cz); if (!p.shared) this.chunks.set(k, p); return p; }
  own(cx, cz) { let c = this.chunk(cx, cz); if (c.shared) { c = { d: c.d.slice(), cs: c.cs.slice(), left: c.left }; this.chunks.set(key(cx, cz), c); } c.mod = 1; c.enc = null; return c; }
  avg(x, z) { const cx = x >> 2, cz = z >> 2; if (this.isDone(Math.floor((cx + 1) / 2), Math.floor((cz + 1) / 2))) return 0; const c = this.chunks.get(key(cx, cz)); if (!c) return 255; let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += c.cs[((z & 3) * 4 + j) * CC + (x & 3) * 4 + i]; return s >> 10; }
  avg2(cx, cz) { if (this.isDone(Math.floor((cx + 1) / 2), Math.floor((cz + 1) / 2))) return 0; const c = this.chunks.get(key(cx, cz)); return c ? c.left / (256 * FULLSUM) * 255 : 255; }
  finish(sx, sz) { this.done.add(key(sx, sz)); this.secs.delete(key(sx, sz)); for (let i = 0; i < 4; i++) { const cx = sx * 2 - 1 + (i & 1), cz = sz * 2 - 1 + (i >> 1); this.chunks.delete(key(cx, cz)); this.reload(cx, cz); } }

  // ----- défilement autour du joueur -------------------------------------------
  slot(cx, cz) { return (cz & 7) * 8 + (cx & 7); }
  reload(cx, cz) { const s = this.slots[this.slot(cx, cz)]; if (s && s[0] === cx && s[1] === cz) this.send(cx, cz); this.touched.add(key(cx, cz)); }
  send(cx, cz) { const { gl } = this, c = this.chunk(cx, cz), x = (cx & 7) * CT, z = (cz & 7) * CT; this.up(this.tex, c.d, CT, 0, 0, CT, CT, gl.RED, gl.UNSIGNED_BYTE, x, z); this.sendC(cx, cz, c); }
  sendC(cx, cz, c) { const { gl } = this, d = this.ctex.image.data, x = (cx & 7) * CC, z = (cz & 7) * CC; for (let j = 0; j < CC; j++) for (let i = 0; i < CC; i++) d[(z + j) * C + x + i] = c.cs[j * CC + i] >> 6; this.up(this.ctex, d, C, x, z, CC, CC, gl.RED, gl.UNSIGNED_BYTE, x, z); }
  // Met à jour les vues lointaines pour une liste de morceaux, avec un seul envoi par vue
  farChunks(L) {
    const r = this.far.r, d = this.far.tex.image.data, b = [1e9, 1e9, -1e9, -1e9], add = (o, x0, z0, x1, z1) => { if (x0 < o[0]) o[0] = x0; if (z0 < o[1]) o[1] = z0; if (x1 > o[2]) o[2] = x1; if (z1 > o[3]) o[3] = z1; };
    if (r) for (const [cx, cz] of L) { const x = cx * 4, z = cz * 4; if (x < r[0] || z < r[1] || x + 3 > r[2] || z + 3 > r[3]) continue; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) d[(((z + j) & 255) * 256 + ((x + i) & 255)) * 4 + 3] = this.avg(x + i, z + j); add(b, x, z, x + 3, z + 3); } if (b[2] > -1e9) this.far.send(this.up, ...b);
    const q = this.far2.r; if (!q || !this.wide) return; const e = this.far2.tex.image.data, c = [1e9, 1e9, -1e9, -1e9]; for (const [cx, cz] of L) { if (cx < q[0] || cz < q[1] || cx > q[2] || cz > q[3]) continue; e[((cz & 255) * 256 + (cx & 255)) * 4 + 3] = this.avg2(cx, cz); add(c, cx, cz, cx, cz); } if (c[2] > -1e9) this.far2.send(this.up, ...c);
  }
  // Portée de la vue : r = rayon visible en mètres, k = courbure
  view(r, k) {
    const w = r > 380 ? 1 : 0; bend.k = this.u.uK.value = k; this.u.uFade.value.set(r * 0.72, r); if (w === this.wide) return; this.wide = this.u.uWide.value = w; this.geo.setDrawRange(0, w ? Infinity : this.small); if (w) { this.h2.r = this.far2.r = null; const c = this.u.uCen.value; this.h2.move(this.up, c.x, c.y); this.far2.move(this.up, c.x, c.y); }
  }
  follow(x, z, all) {
    this.p = [x, z]; this.u.uPl.value.set(x, z); const c = this.u.uCen.value, nx = Math.round(x / 8) * 8, nz = Math.round(z / 8) * 8;
    if (all || Math.abs(x - c.x) > 5.5 || Math.abs(z - c.y) > 5.5 || !this.h0.r) { c.set(nx, nz); this.h0.move(this.up, nx, nz); this.h1.move(this.up, nx, nz); this.far.move(this.up, nx, nz); if (this.wide) { this.h2.move(this.up, nx, nz); this.far2.move(this.up, nx, nz); } }
    const cx = Math.round(x / CH) - 4, cz = Math.round(z / CH) - 4;
    if (all || cx !== this.wx || cz !== this.wz) { this.wx = cx; this.wz = cz; this.queue.length = 0; for (let j = cz; j < cz + 8; j++) for (let i = cx; i < cx + 8; i++) { const s = this.slot(i, j), o = this.slots[s]; if (o && o[0] === i && o[1] === j) continue; if (o) { const q = this.chunks.get(key(o[0], o[1])); if (q && !q.mod) this.chunks.delete(key(o[0], o[1])); } this.slots[s] = null; this.queue.push([i, j]); } }
    for (let n = all ? 99 : 3; n-- && this.queue.length;) { const [i, j] = this.queue.pop(); this.slots[this.slot(i, j)] = [i, j]; this.send(i, j); }
  }
  height(x, y) { // même découpe en triangles que le relief affiché
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, r = this.h0.r; let a, b, c, d;
    if (r && i >= r[0] && j >= r[1] && i < r[2] && j < r[3]) { const H = this.h0.tex.image.data, p = (j & 255) * 256, q = ((j + 1) & 255) * 256, s = i & 255, t = (i + 1) & 255; a = H[p + s]; b = H[p + t]; c = H[q + s]; d = H[q + t]; } else { a = relief(i, j); b = relief(i + 1, j); c = relief(i, j + 1); d = relief(i + 1, j + 1); }
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  dust(x, y) { const cx = Math.floor(x / CH), cz = Math.floor(y / CH); return this.chunk(cx, cz).d[((y - cz * CH) * PER | 0) * CT + ((x - cx * CH) * PER | 0)] / 255; }
  floor(x, y) { return this.height(x, y) - (1 - this.dust(x, y)) * THICK; }

  // Nettoie un rectangle orienté (centre, direction, demi-largeur, demi-profondeur). got(secteur, m²) est appelé par morceau touché.
  sweep(x, y, fx, fy, hw, hd, got, max = 1e9) {
    const ex = Math.abs(fy) * hw + Math.abs(fx) * hd + 0.13, ey = Math.abs(fx) * hw + Math.abs(fy) * hd + 0.13, a = hw * PER, b = hd * PER; let tot = 0; max *= FULLSUM;
    for (let cz = Math.floor((y - ey) / CH); cz * CH <= y + ey; cz++) for (let cx = Math.floor((x - ex) / CH); cx * CH <= x + ex; cx++) {
      let c = this.chunk(cx, cz); if (!c.left || tot >= max) continue; if (c.shared || !c.mod) c = this.own(cx, cz);
      const px = (x - cx * CH) * PER, py = (y - cz * CH) * PER, x0 = Math.max(0, Math.floor(px - ex * PER)), x1 = Math.min(CT - 1, Math.ceil(px + ex * PER)), y0 = Math.max(0, Math.floor(py - ey * PER)), y1 = Math.min(CT - 1, Math.ceil(py + ey * PER)), { d, cs } = c; let sum = 0;
      for (let j = y0; j <= y1 && tot + sum < max; j++) for (let i = x0; i <= x1; i++) { const o = j * CT + i, was = d[o]; if (!was) continue; const dx = i + 0.5 - px, dy = j + 0.5 - py, p = a + 0.5 - Math.abs(dx * fy - dy * fx), q = b + 0.5 - Math.abs(dx * fx + dy * fy); if (p <= 0 || q <= 0) continue; const now = 255 * (1 - Math.min(1, p) * Math.min(1, q)) | 0; if (now >= was) continue; d[o] = now; cs[(j >> 3) * CC + (i >> 3)] -= was - now; sum += was - now; }
      if (sum) { tot += sum; this.took(cx, cz, c, sum, x0, y0, x1, y1, got); }
    }
    return tot / FULLSUM;
  }
  // Même chose pour les engins larges : on remplit ligne par ligne, le coût suit la surface nettoyée et pas l'encombrement
  mow(x, y, fx, fy, hw, hd, got) {
    const ex = Math.abs(fy) * hw + Math.abs(fx) * hd, ey = Math.abs(fx) * hw + Math.abs(fy) * hd, a = hw * PER, b = hd * PER, e = 8 * (Math.abs(fx) + Math.abs(fy)); let tot = 0;
    for (let cz = Math.floor((y - ey) / CH); cz * CH <= y + ey; cz++) for (let cx = Math.floor((x - ex) / CH); cx * CH <= x + ex; cx++) {
      const mx = (cx + 0.5) * CH - x, my = (cz + 0.5) * CH - y; if (Math.abs(mx * fy - my * fx) > hw + e || Math.abs(mx * fx + my * fy) > hd + e) continue; let c = this.chunk(cx, cz); if (!c.left) continue; if (c.shared || !c.mod) c = this.own(cx, cz);
      const px = (x - cx * CH) * PER, py = (y - cz * CH) * PER, { d, cs } = c; let sum = 0, u0 = CT, u1 = -1, v0 = CT, v1 = -1;
      for (let j = 0; j < CT; j++) {
        const q = j + 0.5 - py; let lo = -px, hi = CT - 1 - px; const cut = (k, m, h) => { if (Math.abs(k) < 1e-6) { if (Math.abs(m) > h) hi = -1e9; return; } const p = (-h - m) / k, r = (h - m) / k; lo = Math.max(lo, Math.min(p, r)); hi = Math.min(hi, Math.max(p, r)); }; cut(fy, -q * fx, a); cut(fx, q * fy, b); if (hi < lo) continue;
        const i0 = Math.max(0, Math.ceil(lo + px - 0.5)), i1 = Math.min(CT - 1, Math.floor(hi + px + 0.5)); let any = 0; for (let i = i0; i <= i1; i++) { const o = j * CT + i, v = d[o]; if (!v) continue; d[o] = 0; cs[(j >> 3) * CC + (i >> 3)] -= v; sum += v; any = 1; } if (any) { if (i0 < u0) u0 = i0; if (i1 > u1) u1 = i1; if (j < v0) v0 = j; v1 = j; }
      }
      if (sum) { tot += sum; this.took(cx, cz, c, sum, u0, v0, u1, v1, got); }
    }
    return tot / FULLSUM;
  }
  // Oublie les morceaux entamés les plus loin du joueur quand il y en a trop : la poussière y retombe
  trim(max) {
    if (this.chunks.size <= max) return; const L = [], far = k => { const [a, b] = unkey(k); return Math.hypot(a * CH - this.p[0], b * CH - this.p[1]) > 260; }; for (const [k, c] of this.chunks) if (!c.mod && far(k)) this.chunks.delete(k); for (const [k, c] of this.chunks) if (c.mod) { const [a, b] = unkey(k); L.push([Math.hypot(a * CH - this.p[0], b * CH - this.p[1]), a, b]); } if (L.length <= max) return;
    L.sort((a, b) => b[0] - a[0]); for (const [, a, b] of L.slice(0, L.length - Math.floor(max * 0.8))) { this.chunks.delete(key(a, b)); this.secs.delete(key(Math.floor((a + 1) / 2), Math.floor((b + 1) / 2))); this.reload(a, b); }
  }
  took(cx, cz, c, sum, x0, y0, x1, y1, got) {
    c.left -= sum; c.enc = null; const sx = Math.floor((cx + 1) / 2), sz = Math.floor((cz + 1) / 2), s = this.sector(sx, sz); s.left = Math.max(0, s.left - (s.fresh ? sum : 0)); if (!s.fresh) { this.lock(sx, sz); s.fresh = 1; s.left = 0; for (let i = 0; i < 4; i++) s.left += this.chunk(sx * 2 - 1 + (i & 1), sz * 2 - 1 + (i >> 1)).left; }
    const o = this.slots[this.slot(cx, cz)], { gl } = this; if (o && o[0] === cx && o[1] === cz) this.up(this.tex, c.d, CT, x0, y0, x1 - x0 + 1, y1 - y0 + 1, gl.RED, gl.UNSIGNED_BYTE, (cx & 7) * CT + x0, (cz & 7) * CT + y0);
    this.touched.add(key(cx, cz)); got?.(s, sum / FULLSUM);
  }
  // Nettoie un disque ; only : seulement ce secteur (onde de choc de fin de secteur)
  ring(x, y, r, got, only) {
    let tot = 0; const q = r * PER; for (let cz = Math.floor((y - r) / CH); cz * CH <= y + r; cz++) for (let cx = Math.floor((x - r) / CH); cx * CH <= x + r; cx++) {
      if (only && (Math.floor((cx + 1) / 2) !== only.sx || Math.floor((cz + 1) / 2) !== only.sz)) continue; let c = this.chunk(cx, cz); if (!c.left) continue; if (c.shared || !c.mod) c = this.own(cx, cz);
      const px = (x - cx * CH) * PER, py = (y - cz * CH) * PER, y0 = Math.max(0, Math.floor(py - q)), y1 = Math.min(CT - 1, Math.ceil(py + q)), { d, cs } = c; let sum = 0;
      for (let j = y0; j <= y1; j++) { const w = q * q - (j + 0.5 - py) ** 2; if (w <= 0) continue; const h = Math.sqrt(w), i1 = Math.min(CT - 1, Math.floor(px + h)); for (let i = Math.max(0, Math.floor(px - h)); i <= i1; i++) { const o = j * CT + i, v = d[o]; if (!v) continue; d[o] = 0; cs[(j >> 3) * CC + (i >> 3)] -= v; sum += v; } }
      if (sum) { tot += sum; this.took(cx, cz, c, sum, 0, y0, CT - 1, y1, got); }
    } return tot / FULLSUM;
  }
  flush() { if (!this.touched.size) return; const L = []; for (const k of this.touched) { const [cx, cz] = unkey(k), o = this.slots[this.slot(cx, cz)]; if (o && o[0] === cx && o[1] === cz) this.sendC(cx, cz, this.chunk(cx, cz)); L.push([cx, cz]); } this.farChunks(L); this.touched.clear(); }
  // Case poussiéreuse la plus proche dans un secteur ; busy éloigne les robots les uns des autres
  nearest(sx, sz, x, y, min = 0.25, busy) {
    if (this.isDone(sx, sz)) return null; let best = null, bd = 1e9; const lim = min * FULLSUM;
    for (let q = 0; q < 4; q++) { const cx = sx * 2 - 1 + (q & 1), cz = sz * 2 - 1 + (q >> 1), c = this.chunk(cx, cz); if (!c.left) continue; for (let j = 0; j < CC; j++) for (let i = 0; i < CC; i++) { if (c.cs[j * CC + i] < lim) continue; const a = cx * CH + i + 0.5, b = cz * CH + j + 0.5; let d = Math.hypot(a - x, b - y); if (busy) for (const t of busy) { const e = Math.hypot(a - t.x, b - t.z); if (e < 7) d += (7 - e) * 2.5; } if (d < bd) { bd = d; best = { x: a, z: b, d }; } } }
    return best;
  }

  // ----- sauvegarde : secteurs finis + poussière restante (un point tous les 50 cm) des morceaux entamés
  pack() {
    const part = {}; for (const [k, c] of this.chunks) { if (!c.mod) continue; if (!c.enc) { const o = new Uint8Array(128); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (c.d[(j * 4 + 2) * CT + i * 4 + 2] > 127) o[(j * 32 + i) >> 3] |= 1 << (i & 7); c.enc = btoa(String.fromCharCode(...o)); } part[k] = c.enc; }
    const L = Float64Array.from(this.done).sort(), run = []; for (let i = 0; i < L.length;) { let n = 1; while (L[i + n] === L[i] + n) n++; run.push(L[i], n); i += n; } // secteurs finis, rangés par suites
    return { v: 3, run, part, gems: [...this.gemGot], lv: [...this.lv] };
  }
  unpack(s) {
    this.done = new Set(s.done); if (s.run) for (let i = 0; i < s.run.length; i += 2) for (let n = 0; n < s.run[i + 1]; n++) this.done.add(s.run[i] + n); this.gemGot = new Map(s.gems); this.lv = new Map(s.lv || []);
    for (const k in s.part) { const t = atob(s.part[k]), [cx, cz] = unkey(+k), d = this.pristine(cx, cz).d.slice(), b = (i, j) => { i = Math.min(31, Math.max(0, i)); j = Math.min(31, Math.max(0, j)); return t.charCodeAt((j * 32 + i) >> 3) >> (i & 7) & 1; };
      for (let j = 0; j < CT; j++) for (let i = 0; i < CT; i++) { const x = (i + 0.5) / 4 - 0.5, y = (j + 0.5) / 4 - 0.5, a = Math.floor(x), c = Math.floor(y), u = x - a, v = y - c, w = 255 * ((b(a, c) * (1 - u) + b(a + 1, c) * u) * (1 - v) + (b(a, c + 1) * (1 - u) + b(a + 1, c + 1) * u) * v), o = j * CT + i; if (w < d[o]) d[o] = w; }
      const c = this.sum({ d }); c.mod = 1; c.enc = s.part[k]; this.chunks.set(+k, c); }
    for (const k in s.part) { const [cx, cz] = unkey(+k); this.sector(Math.floor((cx + 1) / 2), Math.floor((cz + 1) / 2)); }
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
    const nz = [(a, b) => noise(a, b, 31), (a, b) => noise(a, b, 32)], fb = (f, a, b) => f(a, b) + f(a * 2.1 + 7, b * 2.1) * 0.5 + f(a * 4.3, b * 4.3 + 5) * 0.27 + f(a * 9, b * 9) * 0.13, im = x.createImageData(n, n), h = n / 2, q = h - 22;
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
