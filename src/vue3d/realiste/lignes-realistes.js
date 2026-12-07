// Lignes de Plans de chantier « réalistes » (demande du 04.12) : une fonction par genre de ligne (clé de STYLES_LIGNE),
// (points [[x, y]…] en m dans le repère du plan, o = l'objet posé) → groupe 3D (x, hauteur, −y).
// Dimensions : celles du dessin 2D (pas des éléments, largeurs) ; hauteurs d'après du matériel courant, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, autocollant, suite } from './matieres.js';
import { groupe, boite, cylindre, barre, dessus, copies, ajouter } from './formes.js';
import { texUsure, texBoisBrut } from './modeles/commun-lot-f.js';
import { matiereSol } from './sols.js';
import barriereLattes from './modeles/barriere-lattes.js';
import { voieFerree3D } from '../modeles/voie-3d.js';

export const LIGNES_REALISTES = {};

/** Morceaux réguliers le long de la polyligne : [{ x, y, angle, l, debut, fin }] de longueur ~ pas (centre du morceau). */
function morceaux(points, pas) {
  const res = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / pas)), a = Math.atan2(by - ay, bx - ax);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n; res.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, angle: a, l: L / n, debut: k === 0, fin: k === n - 1, dernier: i + 2 === points.length && k === n - 1 }); }
  }
  return res;
}
/** Groupe posé au centre d'un morceau, tourné dans son sens (son x = le long de la ligne, son z = à droite de la ligne). */
function poser(parent, m) { const g = new THREE.Group(); g.position.set(m.x, 0, -m.y); g.rotation.y = m.angle; parent.add(g); return g; }
/** Place (pour copies) d'une pièce du morceau m : dx le long de la ligne, y en hauteur, dz en travers ; e = [l, h, p]. */
const place = (m, dx, y, dz, e) => ({ p: [m.x + Math.cos(m.angle) * dx + Math.sin(m.angle) * dz, y, -(m.y + Math.sin(m.angle) * dx) + Math.cos(m.angle) * dz], r: [0, m.angle, 0], e });
const BOITE = new THREE.BoxGeometry(1, 1, 1), ROND = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
const hp = (o) => Math.max(0.5, Math.min(40, Number(o?.hauteurParoi) || 3)); // hauteur des parois (m, 3 au départ)

// ------------------------------------------------------------------ Barrière Heras / clôture de chantier
// Panneaux de 3,50 × 2,00 m : cadre en tube galvanisé, fils verticaux tous les 10 cm, 2 fils horizontaux, plots en béton
// de 70 cm, colliers. o.cloture3d : 'bachee' (bâche verte tendue) ou 'palissade' (panneaux pleins de 2 m).
const COULEUR_OPAQUE = { bachee: '#2f6b3a', palissade: '#8a6a45' };
LIGNES_REALISTES.heras = (points, o = {}) => {
  const g = new THREE.Group(), G = MAT.galva, fils = [], tubes = [];
  if (o.cloture3d === 'palissade') return palissade(points, o.couleurOpaque || COULEUR_OPAQUE.palissade);
  const BACHE = o.cloture3d === 'bachee' ? peinture(o.couleurOpaque || COULEUR_OPAQUE.bachee, { rugosite: 0.85, vernis: 0, carte: texUsure(31, { griffes: 0, taches: 20 }) }) : null;
  for (const m of morceaux(points, 3.5)) {
    const l = m.l - 0.08, h0 = 0.2, h1 = 2.0;
    for (const s of [-1, 1]) tubes.push(place(m, s * (l / 2 - 0.02), (h0 + h1) / 2 - 0.09, 0, [0.042, h1 - h0 + 0.18, 0.042]));
    for (const y of [h0, h1]) fils.push(place(m, 0, y, 0, [l - 0.04, 0.03, 0.03]));
    for (const y of [0.8, 1.4]) fils.push(place(m, 0, y, 0, [l - 0.06, 0.008, 0.008]));
    const n = Math.round(l / 0.1);
    for (let i = 1; i < n; i++) fils.push(place(m, -l / 2 + (i * l) / n, (h0 + h1) / 2, 0, [0.005, h1 - h0, 0.005]));
    const p = poser(g, m);
    if (BACHE) boite(p, l - 0.06, 1.72, 0.006, BACHE, 0, 1.12, 0.026, 0.002);
    // plot en béton à la jonction (un au début de chaque panneau, un de plus au bout de la ligne), collier en haut
    for (const x of m.dernier || m.fin ? [-m.l / 2, m.l / 2] : [-m.l / 2]) {
      const pl = groupe(p, x, 0, 0);
      boite(pl, 0.22, 0.13, 0.7, MAT.beton, 0, 0.065, 0, 0.025);
      for (const s of [-1, 1]) cylindre(pl, 0.03, 0.005, MAT.ombre, 'y', s * 0.06, 0.131, 0, { seg: 10 });
      boite(pl, 0.13, 0.035, 0.05, G, 0, 1.75, 0, 0.008);
    }
  }
  copies(g, BOITE, G, fils); copies(g, ROND, G, tubes);
  return g;
};
/** Palissade pleine : poteaux bois tous les 2,50 m, 2 lisses, planches verticales de 15 cm, 2 m de haut. */
function palissade(points, couleur) {
  const g = new THREE.Group(), P = peinture(couleur, { rugosite: 0.85, vernis: 0, carte: texBoisBrut(3, true), genre2D: 'bois' }), planches = [];
  const h = suite(5);
  for (const m of morceaux(points, 2.5)) {
    const p = poser(g, m);
    boite(p, 0.1, 2.15, 0.1, P, -m.l / 2, 1.075, 0.07, 0.008);
    for (const y of [0.45, 1.65]) boite(p, m.l, 0.1, 0.04, P, 0, y, 0.035, 0.004);
    const n = Math.round(m.l / 0.155);
    for (let i = 0; i < n; i++) planches.push(place(m, -m.l / 2 + (i + 0.5) * (m.l / n), 1.0 + (h() - 0.5) * 0.02, 0, [m.l / n - 0.008, 2.0, 0.022]));
  }
  copies(g, BOITE, P, planches);
  return g;
}
LIGNES_REALISTES.cloture = LIGNES_REALISTES.heras;

// ------------------------------------------------------------------ Filet de protection
// Filet de balisage en plastique (1,00 m de haut) tendu sur des piquets en fer à béton à capuchon, tous les 2,50 m.
const maille = (couleur) => autocollant(`maille|${couleur}`, 128, 128, (g) => {
  g.clearRect(0, 0, 128, 128); g.strokeStyle = couleur; g.lineWidth = 5;
  for (let i = 0; i <= 128; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); }
  g.lineWidth = 9; for (let j = 0; j <= 128; j += 64) { g.beginPath(); g.moveTo(0, j); g.lineTo(128, j); g.stroke(); }
  g.lineWidth = 4; g.beginPath(); g.moveTo(0, 32); g.lineTo(128, 32); g.moveTo(0, 96); g.lineTo(128, 96); g.stroke();
}, { couleur2D: couleur, rugosite: 0.7, transparent: true });
LIGNES_REALISTES.filet = (points) => {
  const g = new THREE.Group(), base = maille('#2f9e55'), FER = peinture('#5d4a3c', { rugosite: 0.8, vernis: 0, metal: 0.4 }), CAP = peinture('#e8452c', { rugosite: 0.5 });
  for (const m of morceaux(points, 2.5)) {
    const p = poser(g, m);
    for (const x of m.dernier || m.fin ? [-m.l / 2, m.l / 2] : [-m.l / 2]) { cylindre(p, 0.008, 1.3, FER, 'y', x, 0.65, 0, { seg: 6 }); cylindre(p, 0.022, 0.05, CAP, 'y', x, 1.31, 0, { seg: 10 }); }
    // le filet pend un peu entre deux piquets : 4 bandes
    const mat = base.clone(); if (mat.map) { mat.map = mat.map.clone(); mat.map.wrapS = mat.map.wrapT = THREE.RepeatWrapping; mat.map.repeat.set(m.l / 0.16, 6); mat.map.needsUpdate = true; } mat.side = THREE.DoubleSide;
    const geo = new THREE.PlaneGeometry(m.l, 1.0, 8, 1), q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) { const t = q.getX(i) / (m.l / 2), creux = (1 - t * t) * 0.05; q.setY(i, q.getY(i) - creux * (q.getY(i) > 0 ? 1 : 0.4)); q.setZ(i, creux * 0.4); }
    geo.computeVertexNormals();
    const f = ajouter(p, geo, mat, 0, 0.72, 0); f.castShadow = false;
  }
  return g;
};

// ------------------------------------------------------------------ Barrière à 2 lattes rouge et blanc
// La barrière réaliste de la bibliothèque (2,00 m), répétée bout à bout.
LIGNES_REALISTES.lattes = (points) => {
  const g = new THREE.Group();
  for (const m of morceaux(points, 2.0)) { const p = poser(g, m), b = barriereLattes.creer(); b.scale.x = m.l / 2.0; p.add(b); }
  return g;
};

// ------------------------------------------------------------------ Glissière béton (GBA)
// Éléments de 4,00 m au profil « New Jersey » (base 60 cm, haut 81 cm, tête 16 cm), chanfreins, 2 passages de fourches,
// anneaux de levage, joint entre éléments.
LIGNES_REALISTES.gba = (points) => {
  const g = new THREE.Group(), B = matiereSol('beton');
  const prof = [[-0.3, 0], [0.3, 0], [0.3, 0.07], [0.13, 0.25], [0.08, 0.79], [0.06, 0.81], [-0.06, 0.81], [-0.08, 0.79], [-0.13, 0.25], [-0.3, 0.07]];
  for (const m of morceaux(points, 4)) {
    const p = poser(g, m), l = m.l - 0.03;
    const s = new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(z, y)));
    const geo = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    geo.translate(0, 0, -l / 2); geo.rotateY(Math.PI / 2);
    ajouter(p, geo, B, 0, 0, 0);
    for (const x of [-l * 0.28, l * 0.28]) { boite(p, 0.35, 0.09, 0.62, MAT.ombre, x, 0.04, 0, 0.004); cylindre(p, 0.035, 0.012, MAT.galva, 'y', x * 0.7, 0.815, 0, { seg: 12 }); }
    for (const sz of [-1, 1]) boite(p, 0.1, 0.06, 0.004, peinture(sz > 0 ? '#f2f2ee' : '#e0531f', { rugosite: 0.3, vernis: 0.5 }), 0, 0.6, sz * 0.105, 0.001).userData.plan = false; // catadioptres
  }
  return g;
};

// ------------------------------------------------------------------ Échafaudage de façade
// Travées de 2,50 m, 0,90 m de large (côté droit de la ligne = la façade), étages de 2,00 m (o.etages, 3 au départ) :
// cadres sur vérins et cales en bois, planchers métalliques, garde-corps (lisse, sous-lisse, plinthe), diagonales,
// échelles intérieures dans une travée, garde-corps de bout.
LIGNES_REALISTES.echafaudage = (points, o = {}) => {
  const g = new THREE.Group(), n = Math.max(1, Math.min(20, Math.round(Number(o.etages) || 3))), hE = 2.0, H = n * hE, P = 0.9;
  const G = MAT.galva, tubes = [], plats = [], plancher = [], plinthes = [], BOIS = peinture('#c9a36b', { rugosite: 0.9, vernis: 0, carte: texBoisBrut(2), genre2D: 'bois' });
  const PLANCHER = peinture('#a9afb4', { rugosite: 0.55, metal: 0.6, carte: texUsure(17, { griffes: 80, taches: 10 }), genre2D: 'metal' });
  const ms = morceaux(points, 2.5);
  ms.forEach((m, k) => {
    const l = m.l, p = poser(g, m);
    for (const x of m.dernier || m.fin ? [-l / 2, l / 2] : [-l / 2]) for (const z of [0, P]) {
      tubes.push(place(m, x, 0.2 + (H + 1.0) / 2, z, [0.048, H + 1.0, 0.048]));
      tubes.push(place(m, x, 0.11, z, [0.03, 0.2, 0.03])); // vérin de pied
      plats.push(place(m, x, 0.035, z, [0.15, 0.008, 0.15])); // platine
      boite(p, 0.3, 0.03, 0.3, BOIS, x, 0.015, z, 0.004); // cale en bois
    }
    for (const x of m.dernier || m.fin ? [-l / 2, l / 2] : [-l / 2]) for (let e = 0; e <= n; e++) { // traverses des cadres
      plats.push(place(m, x, 0.2 + e * hE, P / 2, [0.04, 0.04, P]));
      if (e > 0) plats.push(place(m, x, 0.2 + e * hE - 0.35, P / 2, [0.03, 0.03, P]));
    }
    for (let e = 1; e <= n; e++) {
      const y = 0.2 + e * hE;
      for (let j = 0; j < 3; j++) plancher.push(place(m, 0, y + 0.03, 0.16 + j * 0.29, [l - 0.03, 0.045, 0.28])); // 3 plateaux de 28 cm
      for (const [dy, d] of [[1.0, 0.034], [0.5, 0.03]]) plats.push(place(m, 0, y + dy, 0, [l, d, d])); // lisse et sous-lisse (côté extérieur)
      plinthes.push(place(m, 0, y + 0.13, 0.02, [l - 0.05, 0.15, 0.02])); // plinthe
    }
    for (let e = 0; e < n; e++) { // diagonale (une travée sur deux, côté extérieur)
      if ((k + e) % 2) continue;
      barre(p, [-l / 2, 0.3 + e * hE, -0.03], [l / 2, 0.1 + (e + 1) * hE, -0.03], 0.034, G, { rond: true, seg: 8 });
    }
    if (k === 1 || ms.length === 1) for (let e = 0; e < n; e++) { // échelles intérieures d'accès
      for (const s of [-1, 1]) barre(p, [l * 0.2 + s * 0.17, 0.25 + e * hE, 0.62], [l * 0.42 + s * 0.17, 0.25 + (e + 1) * hE, 0.62], 0.03, G, { rond: true, seg: 6 });
      for (let r = 1; r < 8; r++) { const t = r / 8; cylindre(p, 0.011, 0.34, G, 'x', l * 0.2 + l * 0.22 * t, 0.25 + (e + t) * hE, 0.62, { seg: 6 }); }
    }
    for (const x of [m.debut && k === 0 ? -l / 2 : null, m.dernier ? l / 2 : null]) if (x !== null) for (let e = 1; e <= n; e++) for (const dy of [0.5, 1.0]) plats.push(place(m, x, 0.2 + e * hE + dy, P / 2, [0.03, 0.03, P])); // garde-corps de bout
  });
  copies(g, ROND, G, tubes);
  copies(g, BOITE, G, plats); copies(g, BOITE, PLANCHER, plancher); copies(g, BOITE, BOIS, plinthes);
  return g;
};

// ------------------------------------------------------------------ Palplanches
// Profils en U de 60 cm (creux de 35 cm comme le dessin 2D), tôle de 10 mm, alternés d'un côté et de l'autre de la ligne,
// acier rouillé, têtes à des hauteurs un peu différentes, trou de manutention en tête. Hauteur o.hauteurParoi (3 m).
LIGNES_REALISTES.palplanches = (points, o) => {
  const H = hp(o), g = new THREE.Group(), h = suite(3);
  const R = peinture('#7a4a32', { rugosite: 0.85, vernis: 0, metal: 0.35, carte: texUsure(23, { griffes: 40, taches: 60 }), genre2D: 'metal' });
  let k = 0;
  for (const m of morceaux(points, 0.6)) {
    const p = poser(g, m), s = k++ % 2 ? 1 : -1, l = m.l, e = 0.01, c = 0.175 * s, hh = H + (h() - 0.5) * 0.12;
    // contour du U vu de dessus : ailes aux bords (sur la ligne), âme décalée de 17,5 cm, flancs inclinés
    const u = [[-l / 2, 0], [-l / 2 + 0.07, 0], [-l / 4, c], [l / 4, c], [l / 2 - 0.07, 0], [l / 2, 0]];
    const contour = [...u.map(([x, z]) => [x, z - e * s * 0.5]), ...[...u].reverse().map(([x, z]) => [x, z + e * s * 0.5])];
    dessus(p, s > 0 ? contour : [...contour].reverse(), hh, R, { arrondi: 0.001 });
    cylindre(p, 0.025, 0.012, MAT.ombre, 'z', 0, hh - 0.15, c, { seg: 10 }).userData.plan = false;
  }
  return g;
};

// ------------------------------------------------------------------ Paroi berlinoise
// Poteaux en H de 24 cm tous les 2,00 m, madriers en bois de 8 × 20 cm glissés entre les ailes. Hauteur o.hauteurParoi.
LIGNES_REALISTES.berlinoise = (points, o) => {
  const H = hp(o), g = new THREE.Group(), h = suite(7), bois = [[], [], []];
  const A = peinture('#6f4a36', { rugosite: 0.8, vernis: 0, metal: 0.4, carte: texUsure(27, { griffes: 30, taches: 50 }), genre2D: 'metal' });
  const BS = ['#b98f5a', '#a9804d', '#c49a66'].map((c) => peinture(c, { rugosite: 0.92, vernis: 0, genre2D: 'bois' }));
  const profilH = [[-0.12, -0.12], [0.12, -0.12], [0.12, -0.103], [0.006, -0.103], [0.006, 0.103], [0.12, 0.103], [0.12, 0.12], [-0.12, 0.12], [-0.12, 0.103], [-0.006, 0.103], [-0.006, -0.103], [-0.12, -0.103]];
  for (const m of morceaux(points, 2)) {
    const p = poser(g, m);
    for (const x of m.dernier || m.fin ? [-m.l / 2, m.l / 2] : [-m.l / 2]) { const q = groupe(p, x, 0, 0); q.rotation.y = Math.PI / 2; dessus(q, profilH, H + 0.4, A, { arrondi: 0.002 }); }
    const n = Math.floor(H / 0.2);
    for (let i = 0; i < n; i++) bois[Math.floor(h() * 3)].push(place(m, (h() - 0.5) * 0.03, 0.1 + i * 0.2, 0.05, [m.l - 0.04, 0.192, 0.08]));
  }
  bois.forEach((l, i) => l.length && copies(g, BOITE, BS[i], l));
  return g;
};

// ------------------------------------------------------------------ Pieux sécants
// Pieux en béton de 80 cm tous les 60 cm : les primaires (un sur deux) recoupés par les secondaires, armés (fers en
// attente au-dessus des secondaires). Hauteur visible o.hauteurParoi.
LIGNES_REALISTES.pieux = (points, o) => {
  const H = hp(o), g = new THREE.Group(), fers = [];
  const B1 = matiereSol('beton'), B2 = peinture('#8e8b84', { rugosite: 0.95, vernis: 0, genre2D: 'metal' });
  const FER = peinture('#6a4634', { rugosite: 0.8, vernis: 0, metal: 0.4 });
  let k = 0;
  for (const m of morceaux(points, 0.6)) {
    const p = poser(g, m), sec = k++ % 2 === 1;
    cylindre(p, sec ? 0.4 : 0.39, H, sec ? B1 : B2, 'y', 0, H / 2, 0, { seg: 28 });
    if (sec) for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; fers.push(place(m, Math.cos(a) * 0.3, H + 0.3, Math.sin(a) * 0.3, [0.02, 0.6, 0.02])); }
  }
  copies(g, ROND, FER, fers);
  return g;
};

// ------------------------------------------------------------------ Haie
// Haie taillée de 1,00 m de large et 1,50 m de haut : masses de feuillage bosselées en 3 verts.
LIGNES_REALISTES.haie = (points, o = {}) => {
  const g = new THREE.Group(), h = suite(9), larg = Number(o.largeurM) || 1, haut = Number(o.hauteurHaie) || 1.5;
  const mats = ['#3f7a34', '#55923f', '#2f6229'].map((c) => peinture(c, { rugosite: 0.95, vernis: 0, genre2D: 'feuillage' }));
  const geos = [0, 1, 2].map((v) => { const geo = new THREE.IcosahedronGeometry(0.5, 2), q = geo.attributes.position; for (let j = 0; j < q.count; j++) { const n = 1 + 0.14 * Math.sin(q.getX(j) * 19 + v) * Math.cos(q.getZ(j) * 17 + q.getY(j) * 15); q.setXYZ(j, q.getX(j) * n, q.getY(j) * n, q.getZ(j) * n); } geo.computeVertexNormals(); return geo; });
  const lots = [[], [], []];
  let k = 0;
  for (const m of morceaux(points, 0.45)) {
    for (const [dz, y, s] of [[(h() - 0.5) * 0.15, haut * 0.36, 1.05], [(h() - 0.5) * 0.3, haut * 0.74, 0.85]]) {
      const q = place(m, (h() - 0.5) * 0.2, y, dz, [larg * s * (0.95 + h() * 0.2), haut * 0.62 * (0.9 + h() * 0.2), larg * s]); q.r = [0, h() * 6.28, 0];
      lots[k++ % 3].push(q);
    }
    if (k % 7 === 0) cylindre(poser(g, m), 0.03, haut * 0.4, peinture('#5b4632', { rugosite: 0.95, vernis: 0 }), 'y', 0, haut * 0.2, 0, { seg: 6 });
  }
  lots.forEach((l, i) => l.length && copies(g, geos[i], mats[i], l));
  return g;
};

// ------------------------------------------------------------------ Marquages au sol
/** Bande peinte au sol le long de la ligne (largeur en m), pleine ou en tirets [trait, vide]. */
function bandeSol(g, points, largeur, mat, { tirets = null, h = 0.006, dz = 0 } = {}) {
  const poses = [];
  for (const m of morceaux(points, tirets ? tirets[0] + tirets[1] : 1e9)) poses.push(place(m, tirets ? -tirets[1] / 2 : 0, h / 2, dz, [tirets ? m.l * (tirets[0] / (tirets[0] + tirets[1])) : m.l + largeur * 0.5, h, largeur]));
  const inst = copies(g, BOITE, mat, poses); inst.castShadow = false;
  return inst;
}
const peintureSol = (c) => peinture(c, { rugosite: 0.75, vernis: 0, carte: texUsure(61, { griffes: 60, taches: 12 }) });
/** Pictogramme peint au sol (flèche, piéton) : plaque à plat de l × p m. */
function picto(parent, cle, l, p, dessiner, couleur2D) {
  const m = ajouter(parent, new THREE.PlaneGeometry(l, p), autocollant(`picto|${cle}`, 256, 256, dessiner, { couleur2D, rugosite: 0.75, transparent: true }), 0, 0.012, 0);
  m.rotation.x = -Math.PI / 2; m.castShadow = false;
  return m;
}
const dessinFleche = (couleur, double) => (g) => {
  g.clearRect(0, 0, 256, 256); g.fillStyle = couleur;
  const pointe = (s) => { g.beginPath(); g.moveTo(128 + s * 118, 128); g.lineTo(128 + s * 30, 40); g.lineTo(128 + s * 30, 98); g.lineTo(128 - (double ? 0 : s * 110), 98); g.lineTo(128 - (double ? 0 : s * 110), 158); g.lineTo(128 + s * 30, 158); g.lineTo(128 + s * 30, 216); g.closePath(); g.fill(); };
  pointe(1); if (double) pointe(-1);
};
// Cheminement piéton : bande verte de 1,20 m bordée de 2 lignes blanches, bonhomme blanc tous les 5 m
LIGNES_REALISTES.pieton = (points) => {
  const g = new THREE.Group();
  bandeSol(g, points, 1.2, peintureSol('#3f9b57'));
  for (const s of [-1, 1]) bandeSol(g, points, 0.08, peintureSol('#f2f2ee'), { h: 0.009, dz: s * 0.56 });
  for (const m of morceaux(points, 5)) picto(poser(g, m), 'pieton', 0.9, 0.9, (c) => {
    c.clearRect(0, 0, 256, 256); c.fillStyle = '#f4f4f0'; c.strokeStyle = '#f4f4f0'; c.lineCap = 'round';
    c.beginPath(); c.arc(60, 128, 22, 0, 6.3); c.fill(); // tête (le bonhomme est couché : il marche dans le sens de la ligne)
    c.lineWidth = 26; c.beginPath(); c.moveTo(95, 128); c.lineTo(160, 128); c.stroke();
    c.lineWidth = 18; c.beginPath(); c.moveTo(160, 128); c.lineTo(230, 96); c.moveTo(160, 128); c.lineTo(226, 168); c.moveTo(105, 128); c.lineTo(150, 82); c.moveTo(105, 128); c.lineTo(146, 176); c.stroke();
  }, '#f4f4f0');
  return g;
};
const flechesSol = (double) => (points, o = {}) => {
  const g = new THREE.Group(), c = o.couleur || (double ? '#a21caf' : '#eab308');
  bandeSol(g, points, 0.12, peintureSol(c));
  for (const m of morceaux(points, 6)) picto(poser(g, m), `fleche|${c}|${double}`, 1.6, 1.0, dessinFleche(c, double), c);
  return g;
};
LIGNES_REALISTES.flecheSimple = flechesSol(false);
LIGNES_REALISTES.flecheDouble = flechesSol(true);
LIGNES_REALISTES.signalisation = (points, o = {}) => { const g = new THREE.Group(); bandeSol(g, points, 0.15, peintureSol(o.couleur || '#f97316'), { tirets: [1.5, 1.5] }); return g; };
LIGNES_REALISTES.libre = (points, o = {}) => { const g = new THREE.Group(); bandeSol(g, points, 0.08, peintureSol(o.couleur || '#1b2b36')); return g; };

// ------------------------------------------------------------------ Réseaux et conduite provisoire
// Réseau enterré repéré en surface : trait de peinture de la couleur du réseau au sol + piquets en bois à tête peinte
// tous les 8 m avec une plaquette au nom du réseau.
const RESEAUX = { elec: ['#ef4444', 'ELEC'], eau: ['#38b2c4', 'EAU'], gaz: ['#eab308', 'GAZ'], eu: ['#8a9a3b', 'EU'], ec: ['#1d4ed8', 'EC'], swisscom: ['#22c55e', 'SWISSCOM'] };
for (const [cle, [couleur, nom]] of Object.entries(RESEAUX)) {
  LIGNES_REALISTES[cle] = (points) => {
    const g = new THREE.Group(), C = peintureSol(couleur), BOIS = peinture('#c9a36b', { rugosite: 0.9, vernis: 0, carte: texBoisBrut(6, true), genre2D: 'bois' });
    bandeSol(g, points, 0.07, C, { tirets: [0.6, 0.25] });
    const plaque = autocollant(`reseau|${nom}`, 256, 96, (c) => { c.fillStyle = couleur; c.fillRect(0, 0, 256, 96); c.fillStyle = '#ffffff'; c.font = `bold ${nom.length > 4 ? 40 : 62}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nom, 128, 50); }, { couleur2D: couleur });
    for (const m of morceaux(points, 8)) {
      const p = poser(g, m);
      boite(p, 0.04, 0.6, 0.04, BOIS, 0, 0.3, 0.3, 0.003); boite(p, 0.044, 0.1, 0.044, peinture(couleur, { rugosite: 0.6 }), 0, 0.56, 0.3, 0.003);
      for (const s of [-1, 1]) { const pl = ajouter(p, new THREE.PlaneGeometry(0.26, 0.1), plaque, 0, 0.42, 0.3 + s * 0.023); if (s < 0) pl.rotation.y = Math.PI; }
    }
    return g;
  };
}
// Conduite provisoire : tuyau en PE bleu de 16 cm posé sur des cales en bois tous les 3 m, manchons
LIGNES_REALISTES.conduite = (points) => {
  const g = new THREE.Group(), PE = peinture('#2f5fc2', { rugosite: 0.45, vernis: 0.3 }), N = MAT.plastique, BOIS = peinture('#c9a36b', { rugosite: 0.9, vernis: 0, carte: texBoisBrut(2), genre2D: 'bois' });
  for (let i = 0; i + 1 < points.length; i++) barre(g, [points[i][0], 0.17, -points[i][1]], [points[i + 1][0], 0.17, -points[i + 1][1]], 0.16, PE, { rond: true, seg: 20 });
  for (const [x, y] of points.slice(1, -1)) ajouter(g, new THREE.SphereGeometry(0.095, 16, 12), N, x, 0.17, -y); // coude
  for (const m of morceaux(points, 3)) { const p = poser(g, m); boite(p, 0.12, 0.09, 0.45, BOIS, 0, 0.045, 0, 0.006); cylindre(p, 0.092, 0.12, N, 'x', m.l / 2 - 0.1, 0.17, 0, { seg: 20 }); }
  return g;
};
// --- Voie ferrée (0.442.0, n° 118) : même construction que le modèle simple, ballast et béton aux matières de sol réalistes
LIGNES_REALISTES.rail = (points) => voieFerree3D(points, {
  ballast: matiereSol('concasse'), beton: matiereSol('beton'), acier: new THREE.MeshStandardMaterial({ color: '#5b5550', metalness: 0.7, roughness: 0.4 }),
});
