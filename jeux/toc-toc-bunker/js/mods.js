// Mods (ordinateur seulement) : le joueur remplace l'image du héros ou des habitantes adultes par les siennes.
// Tout reste dans son navigateur (IndexedDB) : rien n'est envoyé. Les enfants ne sont pas modifiables.
import { METIERS } from './data.js';

export const POSSIBLE = !!globalThis.matchMedia?.('(hover: hover) and (pointer: fine)').matches && !!globalThis.indexedDB;
export const TOUTES = 'femmes'; // image par défaut de toutes les habitantes sans mod à elles
const POIDS = 5e6, COTE = 4096, HAUT = 920;
const images = new Map(); // clé (heros, femmes ou métier) -> { im, url }
const valide = cle => cle === TOUTES || cle in METIERS;

const base = () => new Promise((ok, non) => { const r = indexedDB.open('toc-toc-bunker-mods', 1); r.onupgradeneeded = () => r.result.createObjectStore('images'); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
async function avec(mode, f) {
  const b = await base();
  try { return await new Promise((ok, non) => { const t = b.transaction('images', mode), r = f(t.objectStore('images')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => non(t.error); }); } finally { b.close(); }
}
async function pose(cle, blob) {
  const url = URL.createObjectURL(blob), im = new Image(); im.src = url;
  try { await im.decode(); } catch (e) { URL.revokeObjectURL(url); throw e; }
  retire(cle); images.set(cle, { im, url });
}
function retire(cle) { const m = images.get(cle); if (m) { URL.revokeObjectURL(m.url); images.delete(cle); } }

export async function chargeMods() {
  if (!POSSIBLE) return false;
  try {
    const cles = await avec('readonly', s => s.getAllKeys()), blobs = await avec('readonly', s => s.getAll());
    await Promise.all(cles.map((c, i) => valide(c) && blobs[i] instanceof Blob ? pose(c, blobs[i]).catch(() => {}) : 0));
  } catch { /* navigation privée : pas de mods gardés */ }
  return images.size > 0;
}
export const aMod = cle => images.has(cle);
export const nombre = () => images.size;
export function modDe(L) { // image du joueur pour ce personnage, ou null
  if (!images.size) return null;
  if (L.homme) return L.tenue === 'heros' ? images.get('heros')?.im : null;
  return L.tenue !== 'heros' && L.tenue in METIERS ? (images.get(L.tenue) || images.get(TOUTES))?.im : null; // les enfants ont d'autres tenues
}

const SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];
export async function importe(cle, fichier) { // renvoie un message d'erreur, ou '' si l'image est en place
  if (!valide(cle)) return 'Personnage inconnu.';
  if (fichier.size > POIDS) return 'Image trop lourde : 5 Mo au maximum.';
  const tete = new DataView(await fichier.slice(0, 24).arrayBuffer());
  if (tete.byteLength < 24 || SIGNATURE.some((o, i) => tete.getUint8(i) !== o)) return 'Il faut une image PNG.';
  if (Math.max(tete.getUint32(16), tete.getUint32(20)) > COTE) return `Image trop grande : ${COTE} pixels au maximum par côté.`;
  let im; try { im = await createImageBitmap(new Blob([fichier], { type: 'image/png' })); } catch { return 'Cette image ne s’ouvre pas.'; }
  // cadrage : on enlève le vide autour du personnage
  const t = document.createElement('canvas'), k = Math.min(1, HAUT * 1.5 / Math.max(im.width, im.height)); t.width = Math.max(1, Math.round(im.width * k)); t.height = Math.max(1, Math.round(im.height * k));
  const c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, t.width, t.height); im.close();
  const d = c.getImageData(0, 0, t.width, t.height).data; let x0 = t.width, y0 = t.height, x1 = -1, y1 = -1, vides = 0;
  for (let y = 0, i = 3; y < t.height; y++) for (let x = 0; x < t.width; x++, i += 4) if (d[i] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; } else vides++;
  if (x1 < 0) return 'Cette image est vide.';
  if (vides < t.width * t.height * .05) return 'Le fond doit être transparent.';
  const l = x1 - x0 + 1, h = y1 - y0 + 1; if (h < 100) return 'Personnage trop petit : 100 pixels de haut au minimum.';
  if (l > h * 1.2) return 'Il faut un seul personnage, debout et en entier.';
  const e = Math.min(1, HAUT / h), s = document.createElement('canvas'); s.width = Math.round(l * e); s.height = Math.round(h * e); s.getContext('2d').drawImage(t, x0, y0, l, h, 0, 0, s.width, s.height);
  const blob = await (await fetch(s.toDataURL('image/png'))).blob(); if (!blob) return 'Cette image ne s’ouvre pas.';
  await pose(cle, blob);
  try { await avec('readwrite', b => b.put(blob, cle)); } catch { return 'Image en place, mais ton navigateur ne peut pas la garder pour la prochaine fois.'; }
  return '';
}
export async function enleve(cle) { retire(cle); try { await avec('readwrite', b => b.delete(cle)); } catch { /* rien à enlever */ } }
export async function enleveTout() { for (const c of [...images.keys()]) retire(c); try { await avec('readwrite', b => b.clear()); } catch { /* rien à enlever */ } }

export function modele() { // gabarit à télécharger : 460 x 920, fond transparent
  const t = document.createElement('canvas'); t.width = 460; t.height = 920; const c = t.getContext('2d');
  c.fillStyle = 'rgba(77,184,236,.35)'; c.strokeStyle = '#2b1d3a'; c.lineWidth = 3;
  const forme = f => { c.beginPath(); f(); c.fill(); c.stroke(); };
  forme(() => c.ellipse(230, 82, 58, 74, 0, 0, 7)); forme(() => c.roundRect(150, 170, 160, 280, 40));
  for (const x of [100, 320]) forme(() => c.roundRect(x, 180, 40, 290, 20)); for (const x of [158, 236]) forme(() => c.roundRect(x, 456, 66, 456, 22));
  c.setLineDash([12, 9]); c.strokeRect(2, 2, 456, 916); c.setLineDash([]); c.fillStyle = '#2b1d3a'; c.font = '700 21px system-ui,sans-serif'; c.textAlign = 'center';
  c.fillText('Tête en haut', 230, 88); c.fillText('De face,', 230, 290); c.fillText('fond transparent', 230, 318); c.fillText('Pieds en bas', 230, 900);
  return new Promise(ok => t.toBlob(ok, 'image/png'));
}
