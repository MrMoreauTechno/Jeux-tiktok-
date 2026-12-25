// Sons fabriqués en direct avec WebAudio : aucun fichier à télécharger.
let ctx, out, noiseBuf, muted = false;
const last = {};
export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      out = ctx.createGain(); out.gain.value = muted ? 0 : 0.5;
      const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : 0.5; }
export function suspend(s) { if (ctx) (s ? ctx.suspend() : ctx.resume()).catch(() => {}); }
function tone(f, dur, type = 'sine', vol = 0.3, to = f, delay = 0) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur);
}
const bank = {
  pick: n => tone(300 + Math.min(n, 40) * 16, 0.09, 'triangle', 0.35, 420 + Math.min(n, 40) * 20),
  drop: () => tone(260, 0.08, 'triangle', 0.3, 170),
  cash: n => tone(880 + (n % 12) * 60, 0.1, 'square', 0.07, 1300 + (n % 12) * 60),
  pay: n => tone(500 + (n % 24) * 28, 0.06, 'square', 0.06),
  poof: () => noise(0.22, 0.28, 900),
  slurp: n => tone(180 + (n % 30) * 14, 0.09, 'sine', 0.3, 420 + (n % 30) * 20),
  crack: () => { noise(0.12, 0.5, 2600); tone(120, 0.5, 'sawtooth', 0.12, 60); },
  burst: () => { noise(0.5, 0.7, 700); noise(0.45, 0.4, 2200); tone(90, 0.5, 'sine', 0.5, 40); },
  step: () => noise(0.05, 0.05, 500),
  build: () => { noise(0.4, 0.3, 1800); [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, 'triangle', 0.3, f, i * 0.07)); },
  open: () => { noise(0.5, 0.5, 400); [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.4, 'triangle', 0.3, f, i * 0.09)); },
};
export function play(name, n = 0, gap = 0.035) {
  if (!ctx || muted || ctx.state !== 'running') return;
  if (ctx.currentTime - (last[name] ?? -1) < gap) return;
  last[name] = ctx.currentTime; bank[name](n);
}
