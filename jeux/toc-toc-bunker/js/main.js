// Interface : relie les règles (jeu.js), la vue (scene.js) et les panneaux HTML.
import { PRODUITS, METIERS, RARETES, ESPECES, CARACTERES, CONFIDENCES, MERCIS, COMBOS, PLANS, CHAPITRES, DOMAINES, domaineDe, objectif } from './data.js';
import * as J from './jeu.js';
import { creeScene, court } from './scene.js';
import { dessine, mix } from './perso.js';
import { ICONES, image } from './icones.js';
import { busteP, estPeint, precharge } from './peintures.js';
import * as M from './mods.js';
import * as A from './audio.js';

const $ = id => document.getElementById(id), ic = n => ICONES[n];
let g = J.charger() || J.nouvelle(), lance = false, feuille = null, choisi = 0, tenu = null, reflet = {}, efface = 0, message = '';
const options = (() => { try { return { sons: true, musique: true, ...JSON.parse(localStorage.getItem('toc-toc-bunker-options')) }; } catch { return { sons: true, musique: true }; } })();
A.regle(options);
const scene = creeScene($('c'), () => g, action);
Object.keys(ICONES).forEach(image);

/* ---------- petits outils ---------- */
const pluriel = (n, s) => `${n} ${s}${n > 1 ? 's' : ''}`, maj = s => s[0].toUpperCase() + s.slice(1);
function info(texte, icone) { const d = document.createElement('div'); d.className = 'info'; d.innerHTML = (icone ? ic(icone) : '') + '<span></span>'; d.lastChild.textContent = texte; $('bulles').append(d); while ($('bulles').children.length > 2) $('bulles').firstChild.remove(); setTimeout(() => d.remove(), 3600); }
function ecrit(id, html) { if (reflet[id] !== html) { reflet[id] = html; $(id).innerHTML = html; } }
const portraits = new Map();
function portrait(L, enfant) { // buste dessiné une fois par personnage
  let t = portraits.get(L); if (t) return t;
  t = document.createElement('canvas'); t.width = 420; t.height = 540; const c = t.getContext('2d'), k = L.homme ? '#6f8fb0' : L.marque, G = c.createLinearGradient(0, 0, 0, 540);
  G.addColorStop(0, mix(k, '#2b1d3a', .35)); G.addColorStop(1, mix(k, '#ffffff', .45)); c.fillStyle = G; c.fillRect(0, 0, 420, 540); c.fillStyle = '#ffffff26'; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(210, 250); c.arc(210, 250, 520, i * .698, i * .698 + .3); c.fill(); }
  const mod = M.modDe(L);
  if (mod) { const h = Math.min(mod.height, mod.height * .42 + mod.width * .1), e = 436 / h; c.drawImage(mod, 0, 0, mod.width, h, 210 - mod.width * e / 2, 104, mod.width * e, 436); portraits.set(L, t); return t; }
  if (estPeint(L)) { const im = busteP(L, () => { portraits.delete(L); portraitPret(L); }); if (im) { const h = L.tenue.startsWith('enfant') ? 370 : 560, l = h * im.width / im.height; c.drawImage(im, 210 - l / 2, 104, l, h); } portraits.set(L, t); return t; }
  if (enfant) { c.translate(210, 1150); c.scale(1.62, 1.62); } else { c.translate(210, 1115); c.scale(1.47, 1.47); }
  dessine(c, L, { buste: true }); portraits.set(L, t); if (portraits.size > 60) portraits.delete(portraits.keys().next().value); return t;
}
function portraitPret(L) { document.querySelectorAll('[data-p]').forEach(d => { if (personne(+d.dataset.p)?.L === L) { d.querySelector('canvas')?.remove(); poseImages(d.parentNode); } }); }
function poseImages(racine) { racine.querySelectorAll('[data-p]').forEach(d => { const p = personne(+d.dataset.p); if (!p || d.querySelector('canvas')) return; const s = portrait(p.L, p.ne !== undefined), t = document.createElement('canvas'); t.width = s.width; t.height = d.dataset.large ? s.width * .88 : s.height; const y = d.dataset.large ? 88 : 0; t.getContext('2d').drawImage(s, 0, -y); t.style.objectFit = 'cover'; t.style.objectPosition = d.dataset.large ? '50% 60%' : '50% 20%'; d.append(t); }); }
const personne = id => g.salles.map(s => s?.p).find(p => p?.id === id) || g.porte?.choix.find(p => p.id === id) || J.tousEnfants(g).find(e => e.id === id);
const cout = (d, stock = true) => Object.entries(d).map(([p, q]) => `<span style="${stock && (g.stock[p] || 0) < q ? 'color:var(--rouge)' : ''}">${ic(p)}${court(q)}</span>`).join('');
const bouton = (a, texte, ok = true, classe = '') => `<button class="bouton ${classe}" data-a="${a}" ${ok ? '' : 'aria-disabled="true"'}>${texte}</button>`;
const ageDe = p => `${court(p.age)} ans`;

/* ---------- panneaux ---------- */
const FEUILLES = {
  salle() {
    const i = feuille.i, s = g.salles[i]; if (!s) return fermer(), ['', ''];
    const p = s.p, m = METIERS[p.metier], f = J.force(g, i), duree = m.duree / J.vitesse(g, i), c = J.coutNiveau(g, i), combo = J.comboDe(g, i), R = RARETES[p.rarete], conf = J.niveauConfiance(p), heros = p.metier === 'heros';
    let h = `<div class="pile"><div class="fiche"><div class="portrait" data-p="${p.id}" style="--k:${R.couleur}"></div><div><div class="nom">${p.nom}</div><div class="doux">${heros ? 'Le premier habitant du bunker' : `${maj(m.nom)} · ${ESPECES[p.L.sp].nom}<br>${ageDe(p)} · ${CARACTERES[p.caractere].nom}`}</div>${heros ? '' : `<span class="rare" style="--k:${R.couleur}">${R.nom}</span><div class="coeurs" aria-label="Confiance ${conf} sur 5">${[1, 2, 3, 4, 5].map(n => `<span class="${n > conf ? 'vide' : ''}">${ic('coeur')}</span>`).join('')}</div>${conf < 5 ? `<div class="jauge"><i style="width:${(p.confiance - J.CONFIANCE[conf - 1]) / (J.CONFIANCE[conf] - J.CONFIANCE[conf - 1]) * 100}%"></i></div>` : ''}`}</div></div>`;
    if (message) h += `<div class="dit">${message}</div>`;
    h += `<div class="bloc"><h3>Niveau ${s.niveau}</h3><div class="prod">${m.sort ? `${m.entre ? Object.entries(m.entre).map(([q, n]) => `<span>${ic(q)}${court(n * f)}</span>`).join('') + '→' : ''}${Object.entries(m.sort).map(([q, n]) => `<span>${ic(q)}${court(n * f)}</span>`).join('')}<span>en ${duree < 10 ? duree.toFixed(1).replace('.', ',') : Math.round(duree)} s</span>` : m.defense ? `<span>${ic('bouclier')}+${Math.round(m.defense * f)} en défense</span>` : m.moral ? `<span>${ic('coeur')}Tout le bunker va ${Math.round(m.moral * f * 100)} % plus vite</span>` : m.remise ? `<span>${ic('boulon')}Tout coûte ${Math.round(Math.min(.5, m.remise * f) * 100)} % moins cher</span>` : `<span>${ic('etoile')}Visiteuses rares +${Math.round(m.chance * f * 100)} %</span>`}</div>${combo ? `<div class="doux">Duo « ${combo[2]} » : +50 %</div>` : ''}${s.manque ? `<div style="color:var(--rouge)">Il manque : ${PRODUITS[s.manque].nom}</div>` : ''}${[5, 10, 20, 35, 50].find(n => n > s.niveau) ? `<div class="doux">Vitesse doublée au niveau ${[5, 10, 20, 35, 50].find(n => n > s.niveau)}</div>` : ''}</div>`;
    h += bouton('niveau', `Améliorer <span class="prod">${ic('boulon')}${court(c)}</span>`, g.boulons >= c, 'large');
    if (!heros) {
      const attente = Math.ceil(p.bavarde - g.t), n = Math.min(J.capacite(g) / 2, 3 + conf * 2), a = g.aide === i;
      h += `<div class="duo">${bouton('parler', attente > 0 ? `Discuter <small>${attente} s</small>` : 'Discuter', attente <= 0, 'clair')}${conf < 5 ? bouton('offrir', `Offrir ${ic(p.aime)}${n}`, (g.stock[p.aime] || 0) >= n, 'clair') : bouton('parler', 'Confiance totale', false, 'clair')}${bouton('aider', a ? 'Arrêter d’aider' : 'Aider : vitesse ×2', true, 'clair')}${bouton('deplacer', 'Changer de place', g.salles.filter(Boolean).length > 1, 'clair')}</div>`;
      h += blocEquipe(i, s) + blocFamille(i, p, conf);
    } else h += `<div class="duo">${bouton('deplacer', 'Changer de place', g.salles.filter(Boolean).length > 1, 'clair')}</div>`;
    return [m.salle, h + '</div>'];
  },
  histoire() {
    const k = feuille.k, c = CHAPITRES[k];
    return [c.titre, `<div class="pile"><div class="doux">Chapitre ${k + 1}</div>${c.texte.map(t => `<p style="font-size:19px">${t}</p>`).join('')}${k ? `<div class="prod"><span>${ic('etoile')}+2</span></div>` : ''}${bouton('fermer', k ? 'Continuer' : 'Commencer', true, 'large')}</div>`];
  },
  equipe() {
    const i = feuille.i, l = g.salles.map((s, k) => k).filter(k => J.peutRejoindre(g, i, k)).sort((a, b) => J.apport(g, i, b) - J.apport(g, i, a));
    return ['Qui vient aider ?', `<p class="doux">Pendant ce temps, sa propre salle tourne à moitié. Elle peut rentrer quand tu veux.</p>${l.map(k => { const p = g.salles[k].p; return `<div class="rang"><div class="portrait" data-p="${p.id}" style="flex:none;width:54px;height:66px;border-width:2px;border-radius:12px;--k:${RARETES[p.rarete].couleur}"></div><div><b>${p.nom}</b><div class="doux">${maj(METIERS[p.metier].nom)}</div></div>${bouton('rejoint:' + k, `+${Math.round(J.apport(g, i, k) * 100)} %`)}</div>`; }).join('') || '<div class="bloc">Personne n’est disponible pour l’instant. Accueille d’autres habitantes.</div>'}<div style="margin-top:12px">${bouton('retour', 'Retour', true, 'clair large')}</div>`];
  },
  radio() {
    const l = g.commandes;
    return ['Radio', `<div class="pile"><p class="doux">D’autres abris ont besoin de toi. Ils paient mieux que la vente directe.</p>${l.length ? l.map(k => `<div class="bloc"><h3>${k.de}</h3><div class="prod">${cout(k.d)}</div><div style="display:flex;gap:9px;margin-top:9px">${bouton('livrer:' + k.id, `Livrer <span class="prod">${ic('boulon')}${court(k.boulons)}${k.etoiles ? ic('etoile') + k.etoiles : ''}</span>`, J.peutPayer(g, k.d), 'large')}${bouton('jeter:' + k.id, 'Refuser', true, 'clair')}</div></div>`).join('') : '<div class="bloc">Rien pour l’instant. Un appel arrive bientôt.</div>'}</div>`];
  },
  stock() {
    const l = Object.keys(PRODUITS).filter(p => g.produit[p]), cap = J.capacite(g);
    return ['Réserve', `<p class="doux">Au-delà de ${court(cap)}, le surplus part tout seul à la vente.</p>${l.map(p => { const n = Math.floor(g.stock[p] || 0), v = Math.floor(n / 2); return `<div class="rang">${ic(p)}<div>${maj(PRODUITS[p].nom)} <b>${court(n)}</b><div class="jauge"><i style="width:${Math.min(100, n / cap * 100)}%"></i></div></div>${bouton('vendre:' + p, `Vendre ${court(v)} <span class="prod">${ic('boulon')}${court(v * J.prix(g, p))}</span>`, v > 0, 'clair')}</div>`; }).join('') || '<div class="bloc">Ta réserve est vide : ramasse les bulles au-dessus des salles.</div>'}`];
  },
  abri() {
    return ['Plans de l’abri', `<p class="doux">Les étoiles viennent des objectifs, des rencontres, des duos de salles et des événements.</p>${Object.entries(PLANS).map(([k, p]) => { const n = J.plan(g, k), c = p.cout(n), fini = n >= p.max; return `<div class="rang"><div><b>${p.nom}</b> ${n ? `<span class="doux">niveau ${n}</span>` : ''}<div class="doux">${p.texte}</div></div>${bouton('plan:' + k, fini ? 'Terminé' : `${ic('etoile')}${c}`, !fini && g.etoiles >= c)}</div>`; }).join('')}`];
  },
  carnet() {
    const fam = Object.entries(DOMAINES).map(([, d]) => { const n = g.salles.reduce((t, s) => t + (s?.p.famille && d.metiers.includes(s.p.metier) ? s.p.famille.enfants.length : 0), 0); return n ? `<div class="rang"><div><b>${d.nom}</b><div class="doux">${maj(d.texte)} : +${n * 6} %</div></div></div>` : ''; }).join('');
    const possede = new Set(g.metiers.concat('heros'));
    const ch = CHAPITRES[Math.max(0, g.chapitre - 1)], suite = CHAPITRES[g.chapitre], pop = J.population(g);
    return ['Carnet', `<div class="bloc"><h3>Chapitre ${Math.max(1, g.chapitre)} : ${ch.titre}</h3><p class="doux">Ta petite humanité : ${pluriel(pop, 'personne')}.${suite ? ` Prochain chapitre à ${suite.n}.` : ''}</p>${suite ? `<div class="jauge"><i style="width:${pop / suite.n * 100}%"></i></div>` : ''}</div><h3 class="titre">Duos de salles ${g.combos.length}/${COMBOS.length}</h3><p class="doux">Deux salles face à face sur le même étage peuvent former un duo : +50 % pour les deux.</p><div class="album">${COMBOS.map(([a, b, nom]) => g.combos.includes(nom) ? `<div><b>${nom}</b>${METIERS[a].salle} + ${METIERS[b].salle}</div>` : `<div class="non"><b>?</b>${possede.has(a) && possede.has(b) ? METIERS[a].salle + ' + …' : 'À découvrir'}</div>`).join('')}</div>${fam ? `<h3 class="titre">Bonus de famille</h3>${fam}` : ''}<h3 class="titre">Peuples rencontrés ${g.especes.length}/${Object.keys(ESPECES).length}</h3><div class="album">${Object.entries(ESPECES).map(([k, e]) => g.especes.includes(k) ? `<div><b>${e.nom}</b><span style="color:${mix(RARETES[e.rarete].couleur, '#2b1d3a', .4)}">${RARETES[e.rarete].nom}</span></div>` : `<div class="non"><b>?</b>${RARETES[e.rarete].nom}</div>`).join('')}</div>`];
  },
  menu() {
    return ['Menu', `<div class="pile">${bouton('sons', options.sons ? 'Sons : oui' : 'Sons : non', true, 'clair large')}${bouton('musique', options.musique ? 'Musique : oui' : 'Musique : non', true, 'clair large')}${M.POSSIBLE ? bouton('mods', 'Mods : changer les personnages', true, 'clair large') : ''}<a class="bouton clair large" href="../../index.html">Retour aux jeux</a>${efface ? `<div class="bloc"><h3>Tout effacer ?</h3><p class="doux">Ton bunker et ses ${pluriel(J.habitantes(g).length, 'habitante')} disparaîtront pour de bon.</p><div class="duo" style="margin-top:9px">${bouton('garder', 'Garder', true, 'clair')}${bouton('effacer2', 'Effacer')}</div></div>` : bouton('effacer', 'Recommencer à zéro', true, 'clair large')}<p class="doux">La partie se sauvegarde toute seule sur cet appareil.</p></div>`];
  },
  mods() {
    const rang = (cle, nom, note) => `<div class="rang"><div><b>${nom}</b><div class="doux">${M.aMod(cle) ? 'Ton image' : note}</div></div>${M.aMod(cle) ? bouton('modOte:' + cle, 'Remettre', true, 'clair') : ''}${bouton('modMet:' + cle, 'Choisir')}</div>`;
    return ['Mods', `<div class="pile"><div class="bloc"><p>Mets tes propres images à la place des personnages.</p><p class="doux">PNG à fond transparent, un seul personnage debout, de face et en entier. Idéal : 460 × 920 pixels. Tes images restent sur cet ordinateur.</p><div style="margin-top:9px">${bouton('modModele', 'Télécharger le modèle', true, 'clair large')}</div></div>${feuille.erreur ? `<p role="alert" style="color:var(--rouge);font-weight:700">${feuille.erreur}</p>` : ''}<div>${rang('heros', 'L’homme', 'Image du jeu')}${rang(M.TOUTES, 'Toutes les femmes', 'Images du jeu')}${Object.keys(METIERS).filter(m => m !== 'heros').map(m => rang(m, maj(METIERS[m].nom), M.aMod(M.TOUTES) ? 'Comme toutes les femmes' : 'Image du jeu')).join('')}</div>${M.nombre() ? bouton('modTout', 'Remettre toutes les images du jeu', true, 'clair large') : ''}${bouton('menu', 'Retour', true, 'clair large')}</div>`];
  },
  absence() {
    const r = feuille.r, h = Math.floor(r.duree / 3600), m = Math.floor(r.duree % 3600 / 60);
    return ['Pendant ton absence', `<div class="pile"><p>Tes habitantes ont travaillé ${h ? h + ' h ' : ''}${m || !h ? Math.max(1, m) + ' min' : ''}</p><div class="prod" style="font-size:21px">${r.boulons ? `<span>${ic('boulon')}+${court(r.boulons)}</span>` : ''}${Object.entries(r.gagne).map(([p, q]) => `<span>${ic(p)}+${court(q)}</span>`).join('') || (r.boulons ? '' : 'Rien de plus cette fois.')}</div>${bouton('fermer', 'Merci tout le monde !', true, 'large')}</div>`];
  },
};
function blocEquipe(i, s) {
  if (s.va) { const h = g.salles[J.salleDe(g, s.va)]; return `<div class="bloc"><h3>Équipe</h3><p class="doux">${s.p.nom} aide ${h.p.nom} : ${METIERS[h.p.metier].salle}. Ici, la production tourne à moitié.</p><div style="margin-top:9px">${bouton('rentre:' + feuille.i, 'La faire rentrer', true, 'clair large')}</div></div>`; }
  const e = J.equipe(g, i), n = J.placesEquipe(g, i);
  return `<div class="bloc"><h3>Équipe ${e.length + 1}/${n + 1}</h3><p class="doux">${e.length ? `Ensemble, elles produisent +${Math.round(J.bonusEquipe(g, i) * 100)} %.` : 'Fais venir une autre habitante pour booster cette salle.'}${n < 2 ? ' Une troisième place s’ouvre au niveau 10.' : ''}</p>${e.map(k => { const p = g.salles[k].p; return `<div class="rang"><div class="portrait" data-p="${p.id}" style="flex:none;width:54px;height:66px;border-width:2px;border-radius:12px;--k:${RARETES[p.rarete].couleur}"></div><div><b>${p.nom}</b><div class="doux">${maj(METIERS[p.metier].nom)}, +${Math.round(J.apport(g, i, k) * 100)} %</div></div>${bouton('rentre:' + k, 'Rentrer', true, 'clair')}</div>`; }).join('')}${e.length < n ? `<div style="margin-top:9px">${bouton('equipe', 'Ajouter à l’équipe', true, 'large')}</div>` : ''}</div>`;
}
function blocFamille(i, p, conf) {
  const F = p.famille, d = DOMAINES[domaineDe(p.metier)];
  if (!F) return `<div class="bloc"><h3>Famille</h3><p class="doux">${conf >= 4 ? `${p.nom} et toi pouvez décider ensemble de fonder une famille. Chaque enfant donnera +6 % : ${d.texte}.` : 'À 4 cœurs de confiance, vous pourrez fonder une famille.'}</p>${conf >= 4 ? `<div style="margin-top:9px">${bouton('famille', 'Lui en parler', true, 'large')}</div>` : ''}</div>`;
  const n = F.enfants.length, c = J.coutEnfant(g, i);
  return `<div class="bloc"><h3>${d.nom}</h3><p class="doux">${maj(d.texte)} : +${n * 6} % grâce à ${n > 1 ? `ses ${n} enfants` : n ? 'son enfant' : 'ses futurs enfants'}.</p>${n ? `<div class="enfants">${F.enfants.map((e, k) => `<div><div class="portrait" data-p="${e.id}" style="--k:#e6c48e"></div><b>${e.nom}</b><br>${e.role === 'metier' ? 'Apprend le métier : +30 %' : e.role === 'explo' ? 'Aide un autre abri' : J.ageEnfant(g, e) + ' ans'}${e.pret && !e.role ? `<div class="pile" style="gap:7px;margin-top:6px">${bouton(`metier:${k}`, 'Métier')}${bouton(`explo:${k}`, 'Partir aider')}</div>` : ''}</div>`).join('')}${'<div></div>'.repeat(3 - n)}</div>` : ''}${F.attente ? '<p style="margin-top:8px">La chambre est prête. Un enfant rejoindra la famille demain matin.</p>' : n < J.ENFANTS_MAX ? `<div style="margin-top:9px">${bouton('enfant', `Préparer une chambre <span class="prod">${ic('boulon')}${court(c)}</span>`, g.boulons >= c, 'large')}</div><p class="doux" style="margin-top:7px">Une bouche de plus à nourrir, et 3 enfants au maximum.</p>` : ''}</div>`;
}
function ouvrir(nom, extra = {}) { message = ''; efface = 0; feuille = { nom, ...extra }; reflet.corps = null; $('voile').classList.add('on'); $('corps').scrollTop = 0; peint(); $('feuille').style.animation = 'none'; void $('feuille').offsetWidth; $('feuille').style.animation = ''; }
function fermer() { if (feuille?.nom === 'histoire' && !feuille.k) info('Touche la bulle au-dessus de ton lit', 'eau'); feuille = null; tenu = null; $('voile').classList.remove('on'); }
function peint() {
  if (!feuille) return; const [titre, html] = FEUILLES[feuille.nom](); if (!feuille) return;
  $('titre').textContent = titre; if (reflet.corps === html) return;
  const actif = document.activeElement?.dataset?.a; ecrit('corps', html); poseImages($('corps')); if (actif) [...$('corps').querySelectorAll('[data-a]')].find(b => b.dataset.a === actif)?.focus({ preventScroll: true });
}

/* ---------- la porte ---------- */
function peintPorte() {
  const P = g.porte; if (!P) return fermePorte();
  choisi = Math.min(choisi, P.choix.length - 1); const v = P.choix[choisi], R = RARETES[v.rarete], m = METIERS[v.metier], E = ESPECES[v.L.sp];
  const parle = P.type === 'arrivee' ? CARACTERES[v.caractere].bonjour : 'Je ne fais que passer. On fait affaire ?';
  $('porte').innerHTML = `<h2>${P.type === 'echange' ? 'Une voyageuse de passage' : P.choix.length > 1 ? 'Qui veux-tu accueillir ?' : 'Toc toc !'}</h2>${P.choix.length > 1 ? `<div class="choix">${P.choix.map((x, k) => `<button data-a="choix:${k}" data-p="${x.id}" aria-pressed="${k === choisi}" aria-label="${x.nom}, ${METIERS[x.metier].nom}"></button>`).join('')}</div>` : ''}
  <div class="carte" style="--k:${R.couleur}"><div class="grand" data-p="${v.id}" data-large="1"><span class="rare">${R.nom}</span></div><div class="texte"><div><div class="nom">${v.nom}</div><div class="doux">${E.nom} · ${ageDe(v)} · ${CARACTERES[v.caractere].nom}</div></div><div class="dit">« ${parle} »</div>${P.type === 'arrivee' ? `<div class="prod"><b>${maj(m.nom)}</b>${m.sort ? `<span style="font-weight:600;font-size:16px">${m.entre ? Object.keys(m.entre).map(ic).join('') + '→' : 'produit'}</span>${Object.keys(m.sort).map(ic).join('')}` : `<span style="font-weight:600;font-size:16px">${m.defense ? 'protège la porte' : m.moral ? 'accélère tout le bunker' : m.remise ? 'baisse tous les prix' : 'attire des visiteuses rares'}</span>`}${R.bonus > 1 ? `<span style="font-size:16px">+${Math.round((R.bonus - 1) * 100)} %</span>` : ''}</div>${bouton('accueillir', 'Accueillir', true, 'large')}` : `<div class="prod"><span>Elle veut</span>${cout(P.demande)}<span>et donne</span>${P.offre.etoiles ? `<span>${ic('etoile')}${P.offre.etoiles}</span>` : `<span>${ic('boulon')}${court(P.offre.boulons)}</span>`}</div>${bouton('echanger', 'Échanger', J.peutPayer(g, P.demande), 'large')}`}${J.habitantes(g).length ? bouton('refuser', 'Pas cette fois', true, 'clair large') : ''}</div></div>`;
  $('porte').classList.add('on'); poseImages($('porte'));
}
function fermePorte() { $('porte').classList.remove('on'); choisi = 0; }

/* ---------- actions ---------- */
let chapitre = 0, notes = 0, tNote = 0;
function action(a, d) { // venues de la scène
  if (a === 'touche') { A.debloque(); return; }
  if (!lance) return;
  if (a === 'ramasse') { const n = performance.now(); notes = n - tNote < 900 ? notes + 1 : 0; tNote = n; A.joue('pop', notes); scene.envole(d.i, d); maz(); }
  else if (a === 'arrive') { const p = $('pr'); p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); }
  else if (a === 'salle') { if (mode >= 0) return finDeplacer(d); A.joue('clic'); scene.viseSalle(d, .26); ouvrir('salle', { i: d }); }
  else if (a === 'porte') { A.joue('clic'); peintPorte(); }
  else if (a === 'creuser') { if (J.creuser(g)) { A.joue('creuse'); scene.creuse(d); info('Salle creusée ! Quelqu’un va sonner.'); sauve(); } else { A.joue('non'); info(`Il manque ${court(J.coutCreuser(g) - g.boulons)} boulons`, 'boulon'); } maz(); }
  else if (a === 'libre') info('Place libre : quelqu’un va bientôt sonner');
  else if (a === 'repare') { A.joue(d ? 'niveau' : 'pioche'); }
  else if (a === 'boum') A.joue('boum'); else if (a === 'pioche') A.joue('pioche');
}
let mode = -1;
function finDeplacer(j) { const i = mode; if (j !== i && g.salles[j]) { const c = J.deplacer(g, i, j); A.joue('niveau'); scene.fete(j); if (c) duo(c); sauve(); } mode = -1; scene.deplacer(-1); $('mode').classList.remove('on'); }
const duo = c => { info(`Nouveau duo : ${c[2]} ! +50 % et 3 étoiles`, 'etoile'); A.joue('bienvenue'); };
function ameliore() { const i = feuille?.i; if (feuille?.nom !== 'salle') return false; const ok = J.ameliorer(g, i); if (ok) { const n = g.salles[i].niveau; A.joue('niveau'); scene.fete(i); if ([5, 10, 20, 35, 50].includes(n)) { info(`Niveau ${n} : vitesse doublée !`, 'etoile'); A.joue('bienvenue'); } } else A.joue('non'); maz(); peint(); return ok; }
const ACTIONS = {
  jouer() { A.debloque(); lance = true; $('debut').classList.add('off'); document.body.classList.add('joue'); A.joue('clic'); if (retour) { ouvrir('absence', { r: retour }); retour = null; }  mesure(); },
  fermer, annuler() { mode = -1; scene.deplacer(-1); $('mode').classList.remove('on'); },
  nav(n) { feuille?.nom === n ? fermer() : ouvrir(n); A.joue('clic'); },
  porte() { scene.vise(-60); peintPorte(); A.joue('clic'); },
  choix(k) { choisi = +k; peintPorte(); A.joue('clic'); },
  accueillir() {
    const r = J.accueillir(g, choisi); if (!r) return; fermePorte(); A.joue('bienvenue');
    scene.dessine(0); if (r.neuve) { scene.creuse(r.i); A.joue('creuse'); } else scene.fete(r.i); scene.arriver(r.p.id); scene.viseSalle(r.i); info(`${r.p.nom} s’installe : ${METIERS[r.p.metier].salle}`, 'gens');
    if (r.neuf && g.especes.length > 1) info(`Nouveau peuple : ${ESPECES[r.p.L.sp].nom}`, 'etoile'); if (r.combo) setTimeout(duo, 900, r.combo); maz(); sauve();
  },
  refuser() { J.refuser(g); fermePorte(); info('Elle repassera peut-être un jour.'); },
  echanger() { if (J.echanger(g)) { fermePorte(); A.joue('sous'); info('Affaire conclue !'); } else A.joue('non'); },
  niveau: ameliore,
  parler() { const p = g.salles[feuille.i].p, r = J.parler(g, feuille.i); if (!r) return A.joue('non'); confiance(p, r); if (!r.monte) { const T = [...METIERS[p.metier].phrases, ...ESPECES[p.L.sp].phrases, ...CARACTERES[p.caractere].phrases, ...(J.niveauConfiance(p) >= 2 ? MERCIS : [])].filter(x => message !== `« ${x} »`); message = `« ${T[Math.random() * T.length | 0]} »`; } },
  offrir() { const p = g.salles[feuille.i].p, r = J.offrir(g, feuille.i); if (!r) { A.joue('non'); info(`Il te faut plus de ${PRODUITS[p.aime].nom}`, p.aime); return; } confiance(p, r); if (!r.monte) message = '« Oh, merci ! C’est exactement ce que j’aime. »'; },
  aider() { J.aider(g, feuille.i); info(g.aide ? `Tu pars aider : ${METIERS[g.salles[feuille.i].p.metier].salle}` : 'Tu rentres chez toi'); },
  deplacer() { if (g.salles.filter(Boolean).length < 2) return; mode = feuille.i; scene.deplacer(mode); $('mode').classList.add('on'); fermer(); },
  equipe() { ouvrir('equipe', { i: feuille.i }); }, retour() { ouvrir('salle', { i: feuille.i }); },
  rejoint(k) { const i = feuille.i, p = g.salles[k].p; if (J.rejoindre(g, i, +k)) { A.joue('bienvenue'); info(`${p.nom} rejoint l’équipe : ${METIERS[g.salles[i].p.metier].salle}`, 'gens'); ouvrir('salle', { i }); sauve(); } },
  rentre(k) { J.rentrer(g, +k); A.joue('clic'); sauve(); },
  famille() { const i = feuille.i, p = g.salles[i].p; if (J.fonder(g, i)) { message = `« Une famille, ici, tous ensemble… Oui, avec joie. »`; A.joue('bienvenue'); scene.joie(p.id); info(`${p.nom} et toi fondez une famille`, 'coeur'); sauve(); } },
  enfant() { if (J.preparerEnfant(g, feuille.i)) { A.joue('niveau'); sauve(); } else A.joue('non'); },
  metier(k) { oriente(k, 'metier'); }, explo(k) { oriente(k, 'explo'); },
  livrer(id) { const c = J.livrer(g, +id); if (c) { A.joue('sous'); info(`${c.de} te remercie : +${court(c.boulons)}`, 'boulon'); sauve(); } else A.joue('non'); },
  jeter(id) { J.jeter(g, +id); }, vendre(p) { if (J.vendre(g, p, Math.floor(Math.floor(g.stock[p] || 0) / 2))) A.joue('sous'); },
  plan(n) { if (J.acheterPlan(g, n)) { A.joue('bienvenue'); sauve(); } else A.joue('non'); },
  sons() { options.sons = !options.sons; garde(); }, musique() { options.musique = !options.musique; garde(); },
  mods() { if (M.POSSIBLE) ouvrir('mods'); }, menu() { ouvrir('menu'); },
  modMet(cle) {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/png'; f.id = 'fichierMod'; f.hidden = true; document.body.append(f);
    f.oncancel = () => f.remove();
    f.onchange = async () => { apresMod('Préparation de ton image…'); const e = f.files[0] ? await M.importe(cle, f.files[0]).catch(() => 'Cette image ne s’ouvre pas.') : ''; f.remove(); apresMod(e); if (!e) { A.joue('bienvenue'); info('Ton image est en place', 'etoile'); } else A.joue('non'); };
    f.click();
  },
  modOte(cle) { M.enleve(cle).then(() => apresMod()); }, modTout() { M.enleveTout().then(() => apresMod()); },
  modModele() { M.modele().then(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'modele-toc-toc-bunker.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }); },
  effacer() { efface = 1; }, garder() { efface = 0; }, effacer2() { g = J.nouvelle(); scene.vider(); portraits.clear(); fermer(); sauve(); scene.vise(150); info('Un nouveau bunker commence'); },
  but() { const o = J.reclamer(g); if (o) { A.joue('sous'); info(`Bravo ! ${o.prix ? '+' + o.prix + ' boulons' : '+' + pluriel(o.etoiles, 'étoile')}`, o.prix ? 'boulon' : 'etoile'); maz(); sauve(); } else A.joue('clic'); },
  even() { const e = g.evenement; if (e?.type === 'tempete') { const i = e.cibles.find(k => g.salles[k]?.panne); if (i !== undefined) scene.viseSalle(i); } else scene.vise(-60); fermer(); },
};
function apresMod(erreur = '') { portraits.clear(); if (feuille?.nom === 'mods') { feuille.erreur = erreur; peint(); } }
function oriente(k, role) { const e = g.salles[feuille.i].p.famille.enfants[k]; if (J.orienter(g, feuille.i, k, role)) { portraits.delete(e.L); A.joue('bienvenue'); info(role === 'metier' ? `${e.nom} apprend le métier` : `${e.nom} part aider un autre abri et enverra des colis`, 'etoile'); sauve(); } }
function confiance(p, r) { A.joue('coeur'); scene.joie(p.id); if (r.monte) { message = CONFIDENCES[r.niveau - 2]({ ...p, nomMetier: METIERS[p.metier].nom }); info(r.niveau === 3 ? `${p.nom} dépose maintenant sa production toute seule` : `${p.nom} te fait plus confiance : +10 %`, 'coeur'); A.joue('bienvenue'); sauve(); } }
function garde() { A.regle(options); try { localStorage.setItem('toc-toc-bunker-options', JSON.stringify(options)); } catch {} }
function agit(cle) { const [a, d] = cle.split(':'); ACTIONS[a]?.(d); if (feuille) peint(); }
document.addEventListener('click', e => { if (e.target === $('voile')) return fermer(); const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.a === 'niveau' && repete) { repete = false; return; } agit(b.dataset.a); });
let repete = false; // garder le doigt sur « Améliorer » enchaîne les niveaux
document.addEventListener('pointerdown', e => { A.debloque(); repete = false; const b = e.target.closest?.('[data-a=niveau]'); tenu = b ? { t: performance.now() + 420, id: e.pointerId } : null; if (e.target.closest?.('button')) appui = true; });
let appui = false;
for (const n of ['pointerup', 'pointercancel']) document.addEventListener(n, () => { tenu = null; setTimeout(() => { appui = false; }, 60); });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (feuille) fermer(); else fermePorte(); } });
$('voile').addEventListener('touchmove', e => { if (!e.target.closest('#corps')) e.preventDefault(); }, { passive: false });

/* ---------- barre du haut ---------- */
$('nav').firstElementChild.innerHTML = [['radio', 'radio', 'Radio'], ['stock', 'caisse', 'Réserve'], ['abri', 'plan', 'Abri'], ['carnet', 'carnet', 'Carnet'], ['menu', 'menu', 'Menu']].map(([a, i, t]) => `<button data-a="nav:${a}" id="n-${a}">${ic(i)}${t}<span class="pastille"></span></button>`).join('');
$('sonne').innerHTML = ic('cloche') + 'On sonne !';
const pastille = (n, v) => { const e = $('n-' + n).lastElementChild; if (e.textContent !== v) e.textContent = v; };
function maz() {
  ecrit('pb', ic('boulon') + court(g.boulons)); ecrit('pe', ic('etoile') + court(g.etoiles)); ecrit('pj', `${ic('cloche')}Jour ${g.jour}`);
  ecrit('pg', ic('gens') + (J.habitantes(g).length + 1 + J.tousEnfants(g).filter(e => e.role !== 'explo').length)); ecrit('pr', ic('repas') + court(J.repas(g))); ecrit('po', ic('eau') + court(g.stock.eau || 0)); ecrit('pd', ic('bouclier') + J.defense(g));
  $('pr').classList.toggle('alerte', !!g.faim && J.repas(g) < 1); $('po').classList.toggle('alerte', !!g.faim && g.stock.eau < 1);
  const o = objectif(g), v = Math.min(o.but, Math.floor(o.v(g))), fait = v >= o.but; $('but').classList.toggle('fait', fait);
  ecrit('but', `<span>${fait ? 'Objectif atteint : touche ici' : o.t}</span><b>${fait ? '' : `${v}/${o.but}`} ${o.prix ? ic('boulon') + o.prix : ic('etoile') + o.etoiles}</b><i style="width:${v / o.but * 100}%"></i>`);
  $('sonne').classList.toggle('on', lance && !!g.porte && !$('porte').classList.contains('on') && mode < 0);
  const e = g.evenement; $('even').classList.toggle('on', !!e);
  if (e) ecrit('even', { tempete: () => `Tempête ! Des murs se fissurent<small>Touche 3 fois chaque salle abîmée : encore ${e.cibles.filter(i => g.salles[i]?.panne).length}</small><i style="width:${e.reste / 45 * 100}%"></i>`, raid: () => `Des drones pillards attaquent la porte<small>Touche-les pour les abattre : encore ${e.drones}. Porte : ${Math.ceil(Math.max(0, e.vie) / .6)} %</small><i style="width:${Math.max(0, e.vie) / 60 * 100}%"></i>`, meteorite: () => `Une météorite est tombée devant la porte<small>Touche-la pour la casser : encore ${e.coups}</small><i style="width:${e.reste / 35 * 100}%"></i>` }[e.type]());
  pastille('radio', String(g.commandes.filter(c => J.peutPayer(g, c.d)).length || '')); pastille('abri', Object.entries(PLANS).some(([k, p]) => J.plan(g, k) < p.max && g.etoiles >= p.cout(J.plan(g, k))) ? '!' : '');
}
function mesure() { const h = $('hud'), n = $('nav').getBoundingClientRect(); scene.marges(innerWidth < 700 ? h.getBoundingClientRect().height : 14, innerHeight - n.top); }

/* ---------- ce que le jeu raconte ---------- */
function raconte(k, d) {
  if (k === 'sonne') { A.joue('sonnette'); if (J.habitantes(g).length < 1) scene.vise(-10); }
  else if (k === 'chapitre') chapitre = g.chapitre;
  else if (k === 'commande') { if (g.livrees < 3) info(`${d.de} appelle à la radio`, 'radio'); }
  else if (k === 'livre') { if (d.i !== undefined && Math.random() < .5) scene.fete(d.i); }
  else if (k === 'evenement') { A.joue('alarme'); if (d.type === 'tempete') { scene.secoue(1); } if (!feuille && !$('porte').classList.contains('on')) ACTIONS.even(); }
  else if (k === 'fin-evenement') { const T = { tempete: ['Tout est réparé', 'La tempête s’éloigne, les murs tiennent'], raid: ['Les drones sont en miettes', 'Les drones repartent avec un petit butin'], meteorite: ['Météorite cassée', 'La météorite a refroidi'] }[d.type]; info(`${T[d.gagne ? 0 : 1]}${d.boulons ? ` : +${court(d.boulons)} boulons` : ''}${d.etoiles ? ' et 1 étoile' : ''}${d.perdu ? ` : -${court(d.perdu)} boulons` : ''}`, d.gagne ? 'etoile' : 'bouclier'); A.joue(d.gagne ? 'bienvenue' : 'non'); }
  else if (k === 'enfant') { info(`${d.e.nom} rejoint la famille de ${d.mere.nom}`, 'coeur'); A.joue('bienvenue'); scene.viseSalle(d.i); sauve(); }
  else if (k === 'cadeau') { info(`${d.p.nom} te remercie : ${court(d.q)} ${PRODUITS[d.produit].nom}${d.et ? ' et une étoile' : ''}`, 'coeur'); A.joue('coeur'); scene.joie(d.p.id); }
  else if (k === 'grand') { info(`${d.e.nom} a 18 ans et peut choisir sa voie`, 'etoile'); }
  else if (k === 'retour' && Math.random() < .35) info(`${d.e.nom} envoie ${court(d.q)} ${PRODUITS[d.p].nom}${d.et ? ' et une étoile' : ''}`, d.p);
}

/* ---------- boucle ---------- */
let retour = null, avant = performance.now(), reste = 0, tH = 0, tS = 0, lent = 0, images = 0, qualite = 2.5;
const sauve = () => J.sauver(g);
function rentre() { const s = (Date.now() - g.vu) / 1000; if (s > 90 && J.habitantes(g).length) { const r = J.absence(g, s); if (s > 240 && (r.boulons || Object.keys(r.gagne).length)) return r; } return null; }
retour = rentre();
function boucle(n) {
  requestAnimationFrame(boucle); const brut = (n - avant) / 1000; avant = n; const dt = Math.min(.1, Math.max(0, brut)); if (document.hidden) return;
  if (chapitre && !feuille && mode < 0 && !$('porte').classList.contains('on') && !g.evenement) { if (chapitre > 1) A.joue('bienvenue'); ouvrir('histoire', { k: chapitre - 1 }); chapitre = 0; }
  if (lance && feuille?.nom !== 'histoire') { reste += dt; while (reste >= .1) { reste -= .1; J.avancer(g, .1, raconte); } }
  if (tenu && n > tenu.t) { repete = true; tenu.t = n + 110; if (!ameliore()) tenu = null; }
  scene.dessine(dt);
  if ((tH += dt) > .2) { tH = 0; maz(); if (feuille && !appui) peint(); if (lance) A.ambiance(J.nuit(g)); if (!g.porte && $('porte').classList.contains('on')) fermePorte(); }
  if ((tS += dt) > 5) { tS = 0; if (lance) sauve(); }
  if (brut < .25) { lent += brut; if (++images === 90) { if (lent / 90 > .0215 && qualite > 1.25) { qualite = Math.max(1.25, Math.min(qualite, devicePixelRatio) - .35); scene.qualite(qualite); } lent = images = 0; } } // téléphone à la peine : on baisse la finesse
}
document.addEventListener('visibilitychange', () => { A.pause(document.hidden); if (document.hidden) { if (lance) sauve(); } else { avant = performance.now(); if (lance) { const r = rentre(); if (r && !$('porte').classList.contains('on')) ouvrir('absence', { r }); } } });
addEventListener('pagehide', () => { if (lance) sauve(); });
addEventListener('resize', () => { scene.taille(); mesure(); });
new ResizeObserver(() => scene.taille()).observe($('c')); new ResizeObserver(mesure).observe($('hud'));
scene.taille(); maz(); mesure(); document.fonts?.ready.then(mesure); requestAnimationFrame(boucle);
if (location.hash.startsWith('#test')) window.TTB = { J, scene, get g() { return g; }, set g(v) { g = v; }, maz, action, agit, raconte };

precharge(g);
M.chargeMods().then(oui => { if (oui) apresMod(); });
