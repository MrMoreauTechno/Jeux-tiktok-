// Image « ordinateur » : lueur autour des lumières, léger assombrissement des bords. Utilisée à partir du niveau Ultra.
import * as T from '../lib/three.module.min.js';

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (frag, u) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'varying vec2 v;uniform sampler2D a;' + frag, uniforms: { a: { value: null }, ...u }, depthTest: false, depthWrite: false });

export class Post {
  constructor(R) {
    this.R = R; this.w = 0; this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new T.Scene(); this.s.add(this.q); this.c = new T.Camera();
    this.pick = pass('uniform vec2 p;void main(){vec3 c=(texture2D(a,v+p*vec2(-1.,-1.)).rgb+texture2D(a,v+p*vec2(1.,-1.)).rgb+texture2D(a,v+p*vec2(-1.,1.)).rgb+texture2D(a,v+p).rgb)*.25;float m=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(4.))*smoothstep(1.25,1.9,m),1.);}', { p: { value: new T.Vector2() } });
    this.blur = pass('uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.227;c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316;c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { d: { value: new T.Vector2() } });
    this.mixer = pass(`uniform sampler2D b1,b2;void main(){vec3 c=texture2D(a,v).rgb;float m=max(1.,max(c.r,max(c.g,c.b)));c=mix(c/m,vec3(1.),smoothstep(1.2,4.,m)*.35);
      c+=texture2D(b1,v).rgb*.34+texture2D(b2,v).rgb*.42;vec2 e=v-.5;c*=1.-dot(e,e)*.55;float l=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(l),c,1.1));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;}`, { b1: { value: null }, b2: { value: null } });
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.free(); this.w = w; this.h = h; const o = { type: T.HalfFloatType, depthBuffer: false }, mk = k => new T.WebGLRenderTarget(Math.max(1, w / k | 0), Math.max(1, h / k | 0), o);
    this.main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }); this.a = [mk(4), mk(4)]; this.b = [mk(12), mk(12)];
  }
  free() { if (this.main) for (const t of [this.main, ...this.a, ...this.b]) t.dispose(); this.main = null; this.w = 0; }
  draw(m, to) { this.q.material = m; this.R.setRenderTarget(to); this.R.render(this.s, this.c); }
  render(scene, cam) {
    const { R, pick, blur, mixer } = this, v = R.getDrawingBufferSize(new T.Vector2()); this.size(v.x, v.y); R.setRenderTarget(this.main); R.render(scene, cam); const calls = R.info.render.calls, tri = R.info.render.triangles, sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    pick.uniforms.a.value = this.main.texture; pick.uniforms.p.value.set(1 / v.x, 1 / v.y); this.draw(pick, this.a[0]);
    const go = (src, two, k) => { for (let i = 0; i < k; i++) { blur.uniforms.a.value = (i ? two[0] : src).texture; blur.uniforms.d.value.set(1 / two[0].width, 0); this.draw(blur, two[1]); blur.uniforms.a.value = two[1].texture; blur.uniforms.d.value.set(0, 1 / two[0].height); this.draw(blur, two[0]); } };
    go(this.a[0], this.a, 1); go(this.a[0], this.b, 2); mixer.uniforms.a.value = this.main.texture; mixer.uniforms.b1.value = this.a[0].texture; mixer.uniforms.b2.value = this.b[0].texture; this.draw(mixer, null); R.shadowMap.autoUpdate = sh; this.stats = { calls, tri };
  }
}
