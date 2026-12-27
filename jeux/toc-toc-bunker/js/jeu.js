// Règles du jeu, sans affichage : tout l'état tient dans un objet simple qui se sauvegarde en JSON.
import { PRODUITS, METIERS, RARETES, ESPECES, CARACTERES, COMBOS, PLANS, domaineDe, PRENOMS, CHAPITRES, objectif } from './data.js';
import { PERSONNAGES, peinteLibre, peintEnfant, adopte } from './peintures.js';
import { mix, COIFFES, FRANGE_NOMS } from './perso.js';

export const JOUR = 150, NUIT = 105; // durée d'une journée en secondes, et moment où la nuit tombe
export const RESERVE = 60, TAMPON = 8, CONFIANCE = [0, 3, 9, 20, 40], VERSION = 1;
const hasard = (a, b) => a + Math.random() * (b - a), entier = (a, b) => Math.floor(hasard(a, b + 1)), un = t => t[Math.floor(Math.random() * t.length)];
function pondere(liste, poids) { let r = Math.random() * liste.reduce((s, x) => s + poids(x), 0); for (const x of liste) if ((r -= poids(x)) < 0) return x; return liste[liste.length - 1]; }

export function nouvelle() {
  const heros = { id: 1, metier: 'heros', nom: 'Toi', age: 34, rarete: 0, confiance: 0, L: { homme: true, sp: 'humaine', peau: '#f3cba6', peau2: '#f3cba6', poil: '#5a3a26', poil2: '#5a3a26', oeil: '#4a90d0', marque: '#ffffff', tenue: 'heros', peint: 'heros-1' } };
  return {
    v: VERSION, t: 0, jour: 1, heure: 20, boulons: 25, etoiles: 0, stock: { eau: 10, ble: 0 }, id: 1, cid: 0,
    salles: [salle(heros)], // une case creusée sans habitante vaut null
    plans: {}, combos: [], especes: [], metiers: [], produit: {}, commandes: [], aide: 0, faim: 0, mange: 0, bu: 0,
    porte: null, sonne: 6, evenement: null, prochain: 0, obj: 0, chapitre: 0, paroles: 0, livrees: 0, vu: Date.now(),
  };
}
const salle = p => ({ p, niveau: 1, avance: 0, tampon: 0, panne: 0 });

/* ---------- calculs ---------- */
export const habitantes = g => g.salles.filter(s => s && s.p.metier !== 'heros');
export const libre = g => g.salles.indexOf(null);
export const voisine = i => i ^ 1; // les salles vont par deux : 0-1, 2-3, 4-5…
export const plan = (g, n) => g.plans[n] || 0;
export const capacite = g => (RESERVE + 10 * habitantes(g).length) * 2 ** plan(g, 'reserve');
export const niveauConfiance = p => CONFIANCE.filter(x => p.confiance >= x).length;
export function comboDe(g, i) {
  const a = g.salles[i], b = g.salles[voisine(i)];
  return a && b ? COMBOS.find(([x, y]) => (x === a.p.metier && y === b.p.metier) || (y === a.p.metier && x === b.p.metier)) : undefined;
}
// Totaux du bunker, recalculés une fois par pas de temps ou après une action : le jeu reste fluide avec des centaines de salles
const totaux = new WeakMap();
export const change = g => { totaux.delete(g); };
function total(g) {
  let T = totaux.get(g); if (T && T.t === g.t && T.n === g.salles.length) return T;
  totaux.set(g, T = { t: g.t, n: g.salles.length, equipes: new Map(), enfants: {}, liste: [], cumuls: {} });
  const place = new Map(); g.salles.forEach((s, i) => { if (s) place.set(s.p.id, i); });
  g.salles.forEach((s, i) => {
    if (s?.va) { const h = place.get(s.va); if (h === undefined) delete s.va; else T.equipes.set(h, [...(T.equipes.get(h) || []), i]); }
    if (s?.p.famille) { const d = domaineDe(s.p.metier); T.enfants[d] = (T.enfants[d] || 0) + s.p.famille.enfants.length; T.liste.push(...s.p.famille.enfants); }
  });
  for (const cle of ['moral', 'defense', 'remise', 'chance']) T.cumuls[cle] = g.salles.reduce((n, s, i) => n + (s && METIERS[s.p.metier][cle] ? METIERS[s.p.metier][cle] * force(g, i) : 0), 0);
  return T;
}
const cumul = (g, cle) => total(g).cumuls[cle];
/* ---------- équipes ----------
   Une habitante peut prêter main-forte dans une autre salle (s.va = id de celle qui y travaille).
   Sa propre salle tourne alors à moitié. Rien n'est déplacé : elle peut rentrer quand on veut. */
export const equipe = (g, i) => total(g).equipes.get(i) || [];
export const placesEquipe = (g, i) => g.salles[i].p.metier === 'heros' ? 0 : g.salles[i].niveau >= 10 ? 2 : 1;
export const apport = (g, i, k) => (domaineDe(g.salles[i].p.metier) === domaineDe(g.salles[k].p.metier) ? .6 : .4) + (niveauConfiance(g.salles[k].p) >= 3 ? .1 : 0);
export const bonusEquipe = (g, i) => { const e = equipe(g, i); return e.reduce((n, k) => n + apport(g, i, k), 0) + (e.length >= 2 ? .2 : 0); };
export const peutRejoindre = (g, i, k) => i !== k && !!g.salles[k] && !!g.salles[i] && g.salles[k].p.metier !== 'heros' && !g.salles[k].va && !g.salles[i].va && !equipe(g, k).length && equipe(g, i).length < placesEquipe(g, i);
export function rejoindre(g, i, k) { if (!peutRejoindre(g, i, k)) return false; g.salles[k].va = g.salles[i].p.id; if (g.aide === k) g.aide = 0; change(g); return true; }
export function rentrer(g, k) { if (g.salles[k]) delete g.salles[k].va; change(g); }
export const salleDe = (g, id) => g.salles.findIndex(s => s?.p.id === id);

const enfantsDuDomaine = (g, d) => total(g).enfants[d] || 0;
export const tousEnfants = g => total(g).liste;
export function force(g, i) { // puissance d'une salle, hors vitesse
  const s = g.salles[i];
  const d = domaineDe(s.p.metier), aides = s.p.famille ? s.p.famille.enfants.filter(e => e.role === 'metier').length : 0;
  return (s.va ? .5 : 1) * (1 + bonusEquipe(g, i)) * (1 + (s.niveau - 1) * .5) * (1 + .06 * (d ? enfantsDuDomaine(g, d) : 0)) * (1 + .3 * aides) * RARETES[s.p.rarete].bonus * (1 + (niveauConfiance(s.p) - 1) * .1) * (comboDe(g, i) ? 1.5 : 1);
}
export const vitesse = (g, i) => 2 ** [5, 10, 20, 35, 50].filter(n => g.salles[i].niveau >= n).length * (g.aide === i && i ? 2 : 1) * (1 + Math.min(1, cumul(g, 'moral') + .01 * tousEnfants(g).filter(e => !e.role).length)) * (g.faim ? .5 : 1);
export const defense = g => Math.round(10 + 15 * plan(g, 'porte') + cumul(g, 'defense'));
export const remise = g => 1 - Math.min(.5, cumul(g, 'remise'));
export const prix = (g, p) => PRODUITS[p].prix * (1 + .15 * plan(g, 'marche'));
export const coutCreuser = g => { const n = g.salles.length; return Math.round(20 * 2.05 ** Math.min(n - 1, 8) * 1.52 ** Math.max(0, Math.min(n, 30) - 9) * 1.25 ** Math.max(0, Math.min(n, 60) - 30) * 1.1 ** Math.max(0, n - 60) * remise(g)); };
export const coutNiveau = (g, i) => { const s = g.salles[i], m = METIERS[s.p.metier]; return Math.round((14 + m.palier ** 1.7 * 9) * 1.42 ** (s.niveau - 1) * remise(g)); };
export const heuresAbsence = g => 4 + 2 * plan(g, 'veilleuse');
export const nuit = g => g.heure >= NUIT;

/* ---------- visiteuses : chacune est tirée au sort et unique ---------- */
export function visiteuse(g, metierVoulu) {
  const n = habitantes(g).length, chance = 1 + cumul(g, 'chance') + .5 * plan(g, 'sonnette');
  const nb = m => g.salles.filter(s => s && s.p.metier === m).length;
  const possibles = Object.keys(METIERS).filter(m => m !== 'heros' && METIERS[m].palier <= n);
  const metier = metierVoulu || pondere(possibles, m => 1 / (1 + 6 * nb(m) ** 2) * (g.metiers.includes(m) ? 1 : 3) * (peinteLibre(g, m) ? 8 : 1));
  const peinte = peinteLibre(g, metier), P = PERSONNAGES[peinte];
  const rarete = P ? ESPECES[P.sp].rarete : n < 2 ? 0 : RARETES.indexOf(pondere(RARETES, r => r.poids * (r === RARETES[0] ? 1 : chance)));
  const sp = P ? P.sp : pondere(Object.keys(ESPECES).filter(e => ESPECES[e].rarete <= rarete), e => ESPECES[e].poids * (g.especes.includes(e) ? 1 : 2) * (1 + ESPECES[e].rarete));
  const E = ESPECES[sp], poil = un(E.poils), marques = ['#5fd0ff', '#ff9ec4', '#ffd34d', '#7ee0a0', '#c79bff', '#ff8a5c'];
  const age = P?.age ? P.age : P && E.rarete === 0 ? entier(30, 44) : entier(...E.ages), marque = un(marques), pris = new Set(g.salles.filter(Boolean).map(s => s.p.nom));
  const suites = ['l’Ancienne', 'du Nord', 'des Dunes', 'la Rousse', 'du Matin', 'Belle-Étoile', 'des Brumes', 'du Rivage', 'la Douce', 'des Collines', 'du Grand Pont', 'la Vaillante', 'des Neiges', 'du Verger'].flatMap(x => E.noms.map(y => `${y} ${x}`)).filter(x => !pris.has(x));
  const noms = E.noms.filter(x => !pris.has(x));
  const L = {
    sp, peau: un(E.peaux), poil, poil2: un([mix(poil, '#ffffff', .45), marque, mix(poil, '#1c1230', .4)]), oeil: un(['#4a90d0', '#4fae5a', '#a8662a', '#8a5ad0', '#2fa7a0', '#d0982a', '#c8485a', '#6b7a8c']),
    marque, tenue: metier, coiffe: un(COIFFES), frange: un(FRANGE_NOMS), meche: Math.random() < .3, rousseur: Math.random() < .25, grain: Math.random() < .2, lunettes: Math.random() < .12, taille: +hasard(.93, 1.08).toFixed(3), largeur: un([.92, 1, 1, 1.1, 1.2, 1.3]), rides: E.rarete === 0 && age > 52,
  };
  if (sp === 'humaine' && age > 50) L.poil = un(['#c9c6d0', '#9a97a4', '#e6e2ea']);
  L.peau2 = sp === 'dragonne' ? mix(L.poil, '#ffffff', .15) : mix(L.peau, L.marque, .5);
  if (P) Object.assign(L, P.L, { peau2: P.L.peau, poil2: P.L.poil, taille: 1, largeur: 1, lunettes: false, rides: false, peint: peinte });
  const aimables = Object.keys(PRODUITS).filter(p => PRODUITS[p].repas || ['relique', 'tissu', 'herbe'].includes(p));
  return { id: ++g.id, metier, nom: noms.length ? un(noms) : un(suites.length ? suites : E.noms), age, rarete, caractere: un(Object.keys(CARACTERES)), aime: un(aimables), jours: entier(3, 90), confiance: 0, bavarde: 0, L };
}
function sonner(g) {
  const premiers = ['agricultrice', 'boulangere', 'mineuse', 'puisatiere'], n = habitantes(g).length;
  if (libre(g) >= 0 || !n) {
    const choix = [], nb = n < 3 ? 1 : n < 8 ? 2 : 3;
    for (let k = 0; k < 40 && choix.length < nb; k++) { const v = visiteuse(g, premiers[n]); if (!choix.some(c => c.metier === v.metier || c.nom === v.nom || c.L.sp === v.L.sp)) choix.push(v); if (premiers[n]) break; }
    g.porte = { type: 'arrivee', choix };
  } else { // plus de place : une voyageuse de passage propose un échange
    const connus = Object.keys(PRODUITS).filter(p => (g.produit[p] || 0) > 10), p = un(connus.length ? connus : ['eau']), qte = Math.max(4, Math.min(Math.round(capacite(g) * .6), Math.round(40 + g.jour * 12) / PRODUITS[p].prix | 0));
    const etoiles = Math.random() < .5;
    g.porte = { type: 'echange', choix: [visiteuse(g)], demande: { [p]: qte }, offre: etoiles ? { etoiles: entier(1, 2) } : { boulons: Math.round(qte * prix(g, p) * hasard(2.5, 4)) } };
  }
}
export function accueillir(g, k = 0) {
  const v = g.porte?.type === 'arrivee' && g.porte.choix[k]; if (!v) return null;
  let i = libre(g); const neuve = i < 0; if (i < 0 && !habitantes(g).length) i = g.salles.push(null) - 1; if (i < 0) return null;
  g.salles[i] = salle(v); g.porte = null; change(g);
  const neuf = !g.especes.includes(v.L.sp); if (neuf) g.especes.push(v.L.sp);
  const neufM = !g.metiers.includes(v.metier); if (neufM) g.metiers.push(v.metier);
  g.etoiles += (neuf ? 1 : 0) + (neufM ? 1 : 0) + v.rarete;
  return { i, neuve, p: v, neuf, neufM, combo: decouvre(g) };
}
export function echanger(g) { const e = g.porte; if (e?.type !== 'echange' || !paie(g, e.demande)) return false; g.boulons += e.offre.boulons || 0; g.etoiles += e.offre.etoiles || 0; g.porte = null; return true; }
export function refuser(g) { g.porte = null; }

/* ---------- actions ---------- */
export const peutPayer = (g, d) => Object.entries(d).every(([p, q]) => (g.stock[p] || 0) >= q);
function paie(g, d) { if (!peutPayer(g, d)) return false; for (const p in d) g.stock[p] -= d[p]; return true; }
function decouvre(g) { let neuf = null; for (let i = 0; i < g.salles.length; i += 2) { const c = comboDe(g, i); if (c && !g.combos.includes(c[2])) { g.combos.push(c[2]); g.etoiles += 3; neuf = c; } } return neuf; }
function range(g, p, q) { // le surplus part directement à la vente
  g.produit[p] = (g.produit[p] || 0) + q;
  const place = Math.max(0, capacite(g) - (g.stock[p] || 0)), garde = Math.min(q, place);
  g.stock[p] = (g.stock[p] || 0) + garde; const gain = (q - garde) * prix(g, p); g.boulons += gain; return gain;
}
export function ramasser(g, i) {
  const s = g.salles[i], m = s && METIERS[s.p.metier]; if (!s?.tampon || !m.sort) return null;
  const q = {}; for (const p in m.sort) { q[p] = s.tampon * m.sort[p]; } s.tampon = 0;
  let vendu = 0; for (const p in q) vendu += range(g, p, q[p]);
  return { q, vendu };
}
export function creuser(g) { const c = coutCreuser(g); if (g.boulons < c || libre(g) >= 0) return false; g.boulons -= c; g.salles.push(null); g.sonne = Math.min(g.sonne, 8); return true; }
export function ameliorer(g, i) { const c = coutNiveau(g, i); if (g.boulons < c) return false; g.boulons -= c; g.salles[i].niveau++; change(g); return true; }
export function acheterPlan(g, n) { const k = plan(g, n), c = PLANS[n].cout(k); if (k >= PLANS[n].max || g.etoiles < c) return false; g.etoiles -= c; g.plans[n] = k + 1; change(g); return true; }
export function vendre(g, p, q) { q = Math.min(q, g.stock[p] || 0); g.stock[p] -= q; const gain = q * prix(g, p); g.boulons += gain; return gain; }
export function deplacer(g, a, b) { [g.salles[a], g.salles[b]] = [g.salles[b], g.salles[a]]; change(g); if (g.aide === a) g.aide = b; else if (g.aide === b) g.aide = a; return decouvre(g); }
export function aider(g, i) { g.aide = g.aide === i ? 0 : i; }
function gagneConfiance(p, n) { const a = niveauConfiance(p); p.confiance += n; const b = niveauConfiance(p); return { niveau: b, monte: b > a }; }
export function parler(g, i) { const p = g.salles[i].p; if (g.t < p.bavarde) return null; p.bavarde = g.t + 60; g.paroles++; return gagneConfiance(p, 1); }
export function offrir(g, i) { const p = g.salles[i].p, n = Math.min(capacite(g) / 2, 3 + niveauConfiance(p) * 2); if (niveauConfiance(p) >= 5 || !paie(g, { [p.aime]: n })) return null; return gagneConfiance(p, 2); }

/* ---------- familles ----------
   Un père, plusieurs familles. Seules les habitantes arrivées adultes par la porte peuvent en fonder une :
   les enfants vivent dans une liste à part (famille.enfants) et, une fois grands, ils choisissent un métier ou l'exploration, rien d'autre. */
export const ENFANTS_MAX = 3, MAJEUR = 18;
export const ageEnfant = (g, e) => Math.floor(4 + (g.jour - e.ne) * 1.5);
export const peutFonder = (g, i) => i > 0 && !g.salles[i].p.famille && niveauConfiance(g.salles[i].p) >= 4;
export function fonder(g, i) { if (!peutFonder(g, i)) return false; g.salles[i].p.famille = { depuis: g.jour, attente: false, enfants: [] }; change(g); return true; }
export const coutEnfant = (g, i) => Math.round((150 + coutCreuser(g) * .05) * (1 + g.salles[i].p.famille.enfants.length));
export function preparerEnfant(g, i) { const f = g.salles[i].p.famille; if (!f || f.attente || f.enfants.length >= ENFANTS_MAX || g.boulons < coutEnfant(g, i)) return false; g.boulons -= coutEnfant(g, i); f.attente = true; return true; }
export function orienter(g, i, k, role) { const e = g.salles[i].p.famille.enfants[k]; if (e.role || ageEnfant(g, e) < MAJEUR) return false; e.role = role; e.L = { ...e.L, tenue: role === 'metier' ? 'apprenti' : 'explorateur', jeune: e.L.homme }; change(g); return true; }
function matin(g, dit) {
  g.salles.forEach((s, i) => { const e = s ? equipe(g, i) : []; if (e.length) for (const k of [i, ...e]) g.salles[k].p.confiance++; }); // travailler ensemble rapproche
  const amies = g.salles.filter(s => s && s.p.metier !== 'heros' && niveauConfiance(s.p) >= 3);
  if (amies.length && Math.random() < .5) { // petit cadeau de remerciement
    const s = un(amies), sort = METIERS[s.p.metier].sort, p = sort ? Object.keys(sort)[0] : s.p.aime, et = Math.random() < .2 ? 1 : 0, q = Math.max(3, Math.ceil(capacite(g) * .08));
    range(g, p, q); g.etoiles += et; dit('cadeau', { p: s.p, produit: p, q, et });
  }
  g.salles.forEach((s, i) => {
    const f = s?.p.famille; if (!f) return;
    if (f.attente) {
      f.attente = false; const garcon = Math.random() < .5, M = s.p.L, pris = tousEnfants(g).map(e => e.nom), noms = PRENOMS[garcon ? 'garcon' : 'fille'];
      const libres = noms.filter(n => !pris.includes(n));
      const e = { id: ++g.id, nom: un(libres.length ? libres : noms), garcon, ne: g.jour, role: null, L: { sp: M.sp, peau: Math.random() < .6 ? M.peau : mix(M.peau, g.salles[0]?.p.L.peau || M.peau, .5), peau2: M.peau2, poil: Math.random() < .7 ? M.poil : mix(M.poil, '#5a3a26', .5), poil2: M.poil2, oeil: Math.random() < .5 ? M.oeil : '#4a90d0', marque: M.marque, homme: garcon, jeune: true, coiffe: un(['carre', 'court', 'demi', 'queue']), frange: un(['droite', 'cote', 'meches']), tenue: un(['enfant', 'enfant2']), rousseur: Math.random() < .4, ...peintEnfant(g, s.p, garcon) } };
      f.enfants.push(e); change(g); dit('enfant', { i, e, mere: s.p });
    }
    f.enfants.forEach((e, k) => {
      if (!e.role && !e.pret && ageEnfant(g, e) >= MAJEUR) { e.pret = true; dit('grand', { i, k, e, mere: s.p }); }
      if (e.role === 'explo') { const p = pondere(Object.keys(PRODUITS).filter(x => g.produit[x] > 0), () => 1), q = Math.ceil(capacite(g) * .12); range(g, p, q); const et = Math.random() < .25 ? 1 : 0; g.etoiles += et; dit('retour', { e, p, q, et }); }
    });
  });
}
export function reclamer(g) { const o = objectif(g); if (o.v(g) < o.but) return null; g.boulons += o.prix || 0; g.etoiles += o.etoiles || 0; g.obj++; return o; }

/* ---------- commandes radio ---------- */
function commande(g) {
  const faits = Object.keys(PRODUITS).filter(p => (g.produit[p] || 0) >= 4); if (!faits.length) return null;
  const d = {}, n = Math.min(faits.length, entier(1, 3)); let val = 0;
  while (Object.keys(d).length < n) { const p = pondere(faits, x => PRODUITS[x].prix ** .4); if (d[p]) continue; d[p] = Math.max(2, Math.min(Math.round(capacite(g) * .8), Math.round(hasard(3, 7) * (1 + habitantes(g).length * .22)))); val += d[p] * prix(g, p); }
  return { id: ++g.cid, d, boulons: Math.round(val * hasard(1.9, 2.6)), etoiles: Math.random() < .22 ? 1 : 0, de: un(['Abri 12', 'La Tour Nord', 'Le Phare', 'Station Boréale', 'Village des Dunes', 'Abri 88', 'Le Vieux Métro', 'La Serre Bleue']) };
}
export function livrer(g, id) { const k = g.commandes.findIndex(c => c.id === id), c = g.commandes[k]; if (!c || !paie(g, c.d)) return null; g.boulons += c.boulons; g.etoiles += c.etoiles; g.commandes.splice(k, 1); g.radio = 12; g.livrees++; return c; }
export function jeter(g, id) { g.commandes = g.commandes.filter(c => c.id !== id); g.radio = 25; }

/* ---------- événements ---------- */
function lancer(g) {
  const n = g.salles.length, type = un(n < 5 ? ['meteorite', 'tempete'] : ['meteorite', 'tempete', 'raid', 'raid']);
  if (type === 'tempete') { const cibles = g.salles.map((s, i) => s ? i : -1).filter(i => i >= 0).sort(() => Math.random() - .5).slice(0, 1 + Math.ceil(n / 4)); for (const i of cibles) g.salles[i].panne = 3; g.evenement = { type, reste: 45, cibles }; }
  if (type === 'raid') g.evenement = { type, reste: 40, drones: 4 + Math.floor(n * .7), vie: 60, total: 4 + Math.floor(n * .7), tir: 0 };
  if (type === 'meteorite') g.evenement = { type, reste: 35, coups: 12 };
}
export function reparer(g, i) { const s = g.salles[i]; if (!s?.panne) return false; s.panne--; return s.panne === 0; }
export function abattre(g) { const e = g.evenement; if (e?.type !== 'raid' || !e.drones) return false; e.drones--; return true; }
export function casser(g) { const e = g.evenement; if (e?.type !== 'meteorite' || !e.coups) return false; e.coups--; range(g, 'ferraille', 1 + Math.floor(habitantes(g).length / 3)); return true; }
function suivreEvenement(g, dt, dit) {
  const e = g.evenement; e.reste -= dt;
  const fin = r => { g.evenement = null; g.prochain = g.jour + entier(2, 3); dit('fin-evenement', { type: e.type, ...r }); };
  const prime = Math.round(coutCreuser(g) * .12 + 15);
  if (e.type === 'tempete') { if (e.cibles.every(i => !g.salles[i]?.panne)) { g.boulons += prime; g.etoiles++; fin({ gagne: true, boulons: prime, etoiles: 1 }); } else if (e.reste <= 0) { for (const i of e.cibles) if (g.salles[i]) g.salles[i].panne = 0; fin({ gagne: false }); } }
  else if (e.type === 'raid') {
    e.tir += dt * defense(g) / 60; while (e.tir >= 1 && e.drones) { e.tir--; e.drones--; dit('tir'); }
    e.vie -= e.drones * dt * .45;
    if (!e.drones) { g.boulons += prime * 1.5 | 0; g.etoiles++; fin({ gagne: true, boulons: prime * 1.5 | 0, etoiles: 1 }); }
    else if (e.vie <= 0 || e.reste <= 0) { const perdu = Math.min(g.boulons * .08, prime * 2) | 0; g.boulons -= perdu; fin({ gagne: false, perdu }); }
  } else if (!e.coups) { g.etoiles++; fin({ gagne: true, etoiles: 1 }); } else if (e.reste <= 0) fin({ gagne: false });
}

/* ---------- temps ---------- */
function produire(g, dt, seul, dit) {
  for (let i = 0; i < g.salles.length; i++) {
    const s = g.salles[i]; if (!s || s.panne) continue;
    const m = METIERS[s.p.metier]; if (!m.sort) { s.avance = (s.avance + dt / m.duree) % 1; continue; }
    s.manque = null;
    if (s.tampon >= TAMPON * force(g, i)) { if (!(seul || niveauConfiance(s.p) >= 3)) continue; }
    let av = s.avance + dt / m.duree * vitesse(g, i), cycles = Math.floor(av);
    if (cycles) {
      const f = force(g, i);
      if (m.entre) for (const p in m.entre) { let c = (g.stock[p] || 0) / (m.entre[p] * f) + 1e-6; if (c < cycles) { if (c < .2) c = 0; cycles = c; s.manque = c < 1 ? p : null; } } // un cycle peut être partiel
      if (!cycles) av = Math.min(av, 1); else av %= 1;
      if (cycles) { if (m.entre) for (const p in m.entre) g.stock[p] = Math.max(0, g.stock[p] - m.entre[p] * f * cycles); s.tampon += f * cycles; if (seul || niveauConfiance(s.p) >= 3) { const r = ramasser(g, i); dit('livre', { i, ...r }); } else dit('pret', { i }); }
    }
    s.avance = av;
  }
}
export const bouches = g => habitantes(g).length + 1 + tousEnfants(g).reduce((n, e) => n + (e.role === 'explo' ? 0 : e.role ? 1 : .5), 0);
function nourrir(g, dt) {
  const n = bouches(g); g.mange += n * dt / 38; g.bu += n * dt / 45;
  const bu = Math.min(g.bu, g.stock.eau || 0); g.stock.eau -= bu; g.bu -= bu;
  while (g.mange > 0) { // on mange d'abord ce qu'on a en plus grande quantité
    const p = Object.keys(PRODUITS).filter(x => PRODUITS[x].repas && g.stock[x] > 0).sort((a, b) => g.stock[b] * PRODUITS[b].repas - g.stock[a] * PRODUITS[a].repas)[0]; if (!p) break;
    const q = Math.min(g.stock[p], g.mange / PRODUITS[p].repas); g.stock[p] -= q; g.mange -= q * PRODUITS[p].repas; if (g.mange < 1e-9) g.mange = 0;
  }
  g.mange = Math.min(g.mange, 3); g.bu = Math.min(g.bu, 3);
  g.faim = habitantes(g).length > 0 && (g.mange >= 2 || g.bu >= 2) ? 1 : g.mange < 1 && g.bu < 1 ? 0 : g.faim;
}
export const population = g => habitantes(g).length + 1 + tousEnfants(g).length;
export const chapitreAtteint = g => CHAPITRES.filter(c => population(g) >= c.n).length;
export const repas = g => Object.keys(PRODUITS).reduce((s, p) => s + (PRODUITS[p].repas || 0) * (g.stock[p] || 0), 0);

export function avancer(g, dt, dit = () => {}) {
  g.t += dt; g.heure += dt;
  if (g.heure >= JOUR) { g.heure -= JOUR; g.jour++; dit('jour'); matin(g, dit); }
  produire(g, dt, false, dit); nourrir(g, dt);
  if (chapitreAtteint(g) > g.chapitre) { g.chapitre++; if (g.chapitre > 1) g.etoiles += 2; dit('chapitre'); }
  g.radio = (g.radio ?? 20) - dt; if (g.radio <= 0 && g.commandes.length < 3) { const c = commande(g); g.radio = 30; if (c) { g.commandes.push(c); dit('commande', c); } }
  if (!g.porte) { // la première place libre fait venir quelqu'un vite ; sinon, une visite par nuit
    if (libre(g) >= 0 || !habitantes(g).length) { g.sonne -= dt; if (g.sonne <= 0) { sonner(g); g.sonne = 25; dit('sonne'); } }
    else if (nuit(g) && g.visite !== g.jour) { g.visite = g.jour; sonner(g); dit('sonne'); }
  }
  if (g.evenement) suivreEvenement(g, dt, dit);
  else if (g.jour >= Math.max(3, g.prochain) && g.heure > 30 && g.heure < NUIT && habitantes(g).length > 2) { lancer(g); dit('evenement', g.evenement); }
}
export function absence(g, secondes) { // production pendant que le jeu était fermé
  const duree = Math.min(secondes, heuresAbsence(g) * 3600), avant = { ...g.stock }, b = g.boulons, pas = Math.max(1, duree / 1500);
  if (g.evenement) { for (const s of g.salles) if (s) s.panne = 0; g.evenement = null; g.prochain = g.jour + 1; }
  for (let t = 0; t < duree; t += pas) { produire(g, pas, true, () => {}); nourrir(g, pas); }
  g.boulons = b + (g.boulons - b) * .12; // le surplus part à petit prix, pour que revenir jouer garde du sens
  const gagne = {}; for (const p in g.stock) { const d = Math.floor(g.stock[p] - (avant[p] || 0)); if (d > 0) gagne[p] = d; }
  return { duree, gagne, boulons: Math.floor(g.boulons - b) };
}

/* ---------- sauvegarde ---------- */
export const CLE = 'toc-toc-bunker-1';
export function sauver(g) { g.vu = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(g)); return true; } catch { return false; } }
export function charger() { try { const g = JSON.parse(localStorage.getItem(CLE)); return g?.v === VERSION && Array.isArray(g.salles) && g.salles[0] ? adopte({ ...nouvelle(), ...g, chapitre: g.chapitre ?? chapitreAtteint(g) }) : null; } catch { return null; } }
