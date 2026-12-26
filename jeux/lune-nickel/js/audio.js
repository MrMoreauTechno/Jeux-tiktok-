// Sons fabriqués en direct avec WebAudio : aucun fichier à télécharger.
let ctx, out, buf, brush, music, on = { fx: true, mus: true }; const last = {};
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = on.fx ? 0.55 : 0; const c = ctx.createDynamicsCompressor(); out.connect(c); c.connect(ctx.destination);
      buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = buf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.value = 1800; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(out); s.start(); brush = { f, g };
      music = ctx.createGain(); music.gain.value = on.mus ? 0.5 : 0; music.connect(c); pads();
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function set(k, v) { on[k] = v; if (!ctx) return; if (k === 'fx') out.gain.value = v ? 0.55 : 0; else music.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.3); }
export function suspend(s) { if (ctx) (s ? ctx.suspend() : ctx.resume()).catch(() => {}); }
// Frottement continu : v de 0 à 1 selon la vitesse, size de 0 à 1 selon l'outil, phase pour le va-et-vient
export function sweep(v, size, phase) { if (!ctx) return; const t = ctx.currentTime; brush.g.gain.setTargetAtTime(v * (0.1 + 0.1 * size) * (0.65 + 0.35 * Math.sin(phase)), t, 0.03); brush.f.frequency.setTargetAtTime(2600 - size * 1900 + 500 * Math.sin(phase), t, 0.03); }
function tone(f, dur, type = 'sine', vol = 0.3, to = f, delay = 0, dst = out) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur); }
function noise(dur, vol, a, b = a) { const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur); }
let chord = 0; const CH = [[110, 164.8, 220, 277.2], [92.5, 138.6, 220, 277.2], [146.8, 220, 293.7, 370], [123.5, 185, 246.9, 329.6]];
function pads() { // nappe d'ambiance très douce
  if (ctx.state === 'running' && on.mus) { const t = ctx.currentTime; for (const f of CH[chord++ % 4]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.004); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.055, t + 3); g.gain.linearRampToValueAtTime(0, t + 9.5); o.connect(g); g.connect(music); o.start(t); o.stop(t + 9.6); } for (let i = 0; i < 3; i++) tone(CH[(chord - 1) % 4][1 + (Math.random() * 3 | 0)] * 4, 1.8, 'sine', 0.03, CH[0][0], 1 + i * 2.2 + Math.random(), music); }
  setTimeout(pads, 7000);
}
const pent = n => 440 * 2 ** ([0, 2, 4, 7, 9][n % 5] / 12 + Math.floor(n / 5) % 3);
const bank = {
  tick: n => tone(pent(n), 0.07, 'triangle', 0.13), cash: n => { tone(pent(n) * 2, 0.12, 'square', 0.045); tone(pent(n) * 3, 0.16, 'sine', 0.08); },
  full: () => { tone(330, 0.14, 'triangle', 0.3); tone(247, 0.22, 'triangle', 0.3, 247, 0.13); }, no: () => tone(170, 0.14, 'square', 0.07, 120),
  buy: () => { noise(0.3, 0.25, 3000, 600); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.28, f, i * 0.07)); },
  jump: () => { noise(0.35, 0.22, 500, 2400); tone(160, 0.35, 'sine', 0.22, 330); }, land: () => { noise(0.4, 0.55, 1500, 200); tone(95, 0.35, 'sine', 0.5, 42); },
  jet: () => noise(0.16, 0.2, 900, 500),
  gem: n => { const f = pent(Math.min(n, 14)); tone(f, 0.12, 'triangle', 0.18, f * 1.5); tone(f * 2, 0.3, 'sine', 0.14, f * 2, 0.05); },
  vac: () => { noise(2.6, 0.55, 260, 4200); tone(55, 2.5, 'sawtooth', 0.07, 390); tone(110, 2.5, 'sine', 0.22, 780); },
  beam: () => { tone(220, 1, 'sawtooth', 0.06, 1320); tone(440, 1.1, 'sine', 0.2, 1760); noise(0.9, 0.12, 700, 5000); },
  wave: () => { noise(1.6, 0.7, 4200, 200); tone(70, 1.4, 'sine', 0.6, 32); [392, 494, 587, 784, 988, 1175].forEach((f, i) => tone(f, 0.7, 'triangle', 0.24, f, 0.25 + i * 0.1)); },
};
export function play(name, n = 0, gap = 0.04) { if (!ctx || !on.fx || ctx.state !== 'running' || ctx.currentTime - (last[name] ?? -1) < gap) return; last[name] = ctx.currentTime; bank[name](n); }
