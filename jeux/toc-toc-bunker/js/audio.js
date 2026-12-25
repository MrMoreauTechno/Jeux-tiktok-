// Sons et musique fabriqués en direct avec WebAudio : aucun fichier à télécharger.
let ctx, sons, musique, bruitBuf, reglage = { sons: true, musique: true }, note = 0, prochain = 0, nuit = false;
export function debloque() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
      sons = ctx.createGain(); musique = ctx.createGain(); sons.connect(comp); musique.connect(comp); regle(reglage);
      bruitBuf = ctx.createBuffer(1, ctx.sampleRate * .5, ctx.sampleRate); const d = bruitBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
export function regle(r) { reglage = r; if (sons) { sons.gain.value = r.sons ? .5 : 0; musique.gain.value = r.musique ? .16 : 0; } }
export const pause = s => { if (ctx) (s ? ctx.suspend() : ctx.resume()).catch(() => {}); };
function ton(f, d, type = 'sine', v = .3, vers = f, retard = 0, sortie = sons) { const t = ctx.currentTime + retard, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(vers, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(sortie); o.start(t); o.stop(t + d + .02); }
function bruit(d, v, f) { const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain(), q = ctx.createBiquadFilter(); s.buffer = bruitBuf; q.type = 'lowpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(q); q.connect(g); g.connect(sons); s.start(t); s.stop(t + d); }
const GAMME = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], hz = n => 392 * 2 ** (n / 12);
const BANQUE = {
  pop: n => { ton(hz(GAMME[n % 11]), .16, 'triangle', .4); ton(hz(GAMME[n % 11]) * 2, .09, 'sine', .14); },
  sonnette: () => { [659, 523].forEach((f, i) => { ton(f, .9, 'sine', .42, f, i * .42); ton(f * 2, .6, 'sine', .14, f * 2, i * .42); }); },
  clic: () => ton(520, .06, 'triangle', .2, 700),
  non: () => ton(220, .14, 'triangle', .28, 160),
  niveau: () => [523, 659, 784].forEach((f, i) => ton(f, .2, 'triangle', .28, f, i * .06)),
  sous: () => [988, 1319].forEach((f, i) => ton(f, .16, 'square', .08, f, i * .07)),
  creuse: () => { bruit(.45, .6, 900); ton(90, .4, 'sine', .4, 45); },
  bienvenue: () => [392, 523, 659, 784, 1047].forEach((f, i) => ton(f, .4, 'triangle', .28, f, i * .09)),
  coeur: () => { ton(660, .14, 'sine', .3, 880); ton(880, .22, 'sine', .25, 1100, .1); },
  boum: () => { bruit(.3, .7, 1400); ton(120, .3, 'sine', .5, 50); },
  pioche: () => { bruit(.08, .5, 4000); ton(900, .1, 'triangle', .2, 500); },
  alarme: () => [0, .3, .6].forEach(r => ton(440, .24, 'sawtooth', .14, 620, r)),
};
export function joue(nom, n = 0) { if (ctx?.state === 'running' && reglage.sons) try { BANQUE[nom](n); } catch {} }
const ACCORDS = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [-5, -1, 2, 5]];
export function ambiance(estNuit) { // petite boucle douce, jouée note par note
  nuit = estNuit; if (ctx?.state !== 'running' || !reglage.musique || document.hidden) return; if (prochain < ctx.currentTime) prochain = ctx.currentTime + .05;
  while (prochain < ctx.currentTime + .4) { const a = ACCORDS[(note >> 3) % 4], r = prochain - ctx.currentTime, f = n => 261.6 * 2 ** (n / 12) * (nuit ? .75 : 1); if (note % 8 === 0) { a.slice(0, 3).forEach(n => ton(f(n) / 2, 2.6, 'triangle', .22, f(n) / 2, r, musique)); ton(f(a[0]) / 4, 1.6, 'sine', .5, f(a[0]) / 4, r, musique); } if (Math.random() < .62) { const n = a[Math.random() * 4 | 0] + (Math.random() < .4 ? 12 : 0); ton(f(n), .7, 'sine', .3, f(n), r, musique); } note++; prochain += nuit ? .42 : .36; }
}
