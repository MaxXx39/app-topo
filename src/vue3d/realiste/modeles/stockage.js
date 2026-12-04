// Matériaux stockés (8 blocs de Stockage, vus de dessus dans la bibliothèque). Modèles réalistes :
// palette de tuyaux PVC de 6 m (lits croisés en quinconce, emboîtures alternées, cadres en bois, feuillards), stock
// d'armatures (3 bottes de barres de 6 m ligaturées, sur chevrons), treillis soudés (pile de panneaux à mailles de 15 cm),
// regards préfabriqués (anneau et cône en béton, échelons), big-bags (4 anses, goulotte), sacs sur palette, plaques de
// roulage en acier, banche (coffrage) tenue par 2 étais tirant-poussant sur lests en béton.
// Tailles courantes de ces matériaux, emprise = celle du bloc 2D. À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, suite, plaqueTexte, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, revolution, coque as coqueBrute, sectionY, plaque, copies, patiner } from '../formes.js';
import { texBoisBrut, texUsure } from './commun-lot-f.js';

/** Coque dont les tranches sont données de bas en haut (retournées pour que la peau regarde vers le dehors). */
const coque = (parent, sections, mat) => coqueBrute(parent, [...sections].reverse(), mat);

const bois = () => peinture('#c9a36b', { rugosite: 0.85, vernis: 0, carte: texBoisBrut(2), genre2D: 'bois' });
/** Cylindre couché le long de x, de longueur 1 (pour les copies : e = [longueur, 1, 1]). */
const geoBarre = (r, seg = 8) => { const g = new THREE.CylinderGeometry(r, r, 1, seg); g.rotateZ(Math.PI / 2); return g; };
/** Chevron de calage posé au sol, le long de z, centre x. */
const chevron = (g, x, long, c = 0.1, z = 0) => boite(g, c, c, long, bois(), x, c / 2, z, 0.006);

/** Palette en bois l × p (3 semelles, 9 dés, 3 traverses, plancher de 7 planches) ; dessus à 14,4 cm. */
function palette(g, l = 1.2, p = 1.0) {
  const B = bois();
  for (const z of [-p / 2 + 0.05, 0, p / 2 - 0.05]) { boite(g, l, 0.022, 0.1, B, 0, 0.011, z, 0.003); boite(g, l, 0.022, 0.1, B, 0, 0.111, z, 0.003); }
  for (const x of [-l / 2 + 0.07, 0, l / 2 - 0.07]) for (const z of [-p / 2 + 0.05, 0, p / 2 - 0.05]) boite(g, 0.14, 0.078, 0.1, B, x, 0.061, z, 0.004);
  for (let i = 0; i < 7; i++) boite(g, i % 3 === 0 ? 0.145 : 0.1, 0.022, p, B, -l / 2 + 0.0725 + i * ((l - 0.145) / 6), 0.133, 0, 0.003);
  return 0.144;
}

// ------------------------------------------------------------------ Palette de tuyaux PVC
function creerTuyaux() {
  const g = new THREE.Group(), r = 0.08, L = 5.6, PVC = peinture('#c8743a', { rugosite: 0.45, vernis: 0.3 }), B = bois();
  const poses = [], bouts = [], emb = [];
  const y0 = 0.08 + r, rangs = [8, 7, 8];
  rangs.forEach((n, k) => {
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * (2 * r + 0.004), y = y0 + k * (r * 1.74), s = (i + k) % 2 ? 1 : -1; // emboîture d'un côté puis de l'autre
      poses.push({ p: [s * -0.09, y, z], e: [L, 1, 1] });
      emb.push({ p: [s * (L / 2 - 0.18), y, z], e: [0.2, 1, 1] });
      for (const t of [-1, 1]) bouts.push({ p: [s * -0.09 + t * (L / 2 + 0.001) + (t === s ? 0.011 : 0), y, z], e: [0.004, 1, 1] });
    }
  });
  copies(g, geoBarre(r, 18), PVC, poses);
  copies(g, geoBarre(r + 0.012, 18), PVC, emb);
  copies(g, geoBarre(r - 0.007, 14), MAT.ombre, bouts).userData.plan = false;
  const haut = y0 + 2 * r * 1.74 + r;
  for (const x of [-2.1, 0, 2.1]) { // cadres en bois
    boite(g, 0.08, 0.08, 1.4, B, x, 0.04, 0, 0.005);
    boite(g, 0.08, 0.06, 1.4, B, x, haut + 0.03, 0, 0.005);
    for (const s of [-1, 1]) boite(g, 0.08, haut + 0.06, 0.05, B, x, (haut + 0.06) / 2, s * 0.675, 0.005);
  }
  for (const x of [-1.2, 1.2]) { // feuillards noirs
    boite(g, 0.02, 0.003, 1.3, MAT.plastique, x, haut + 0.002, 0, 0.001).userData.plan = false;
    for (const s of [-1, 1]) boite(g, 0.02, haut - 0.08, 0.003, MAT.plastique, x, 0.08 + (haut - 0.08) / 2, s * 0.648, 0.001).userData.plan = false;
  }
  return patiner(g, { hauteur: 0.4, force: 0.4 });
}

// ------------------------------------------------------------------ Stock d'armatures
function creerArmatures() {
  const g = new THREE.Group(), al = suite(31), FER = peinture('#5d5650', { rugosite: 0.75, vernis: 0, metal: 0.4, carte: texUsure(21, { griffes: 0, taches: 40 }), genre2D: 'metal' });
  for (const x of [-2.2, 0, 2.2]) chevron(g, x, 1.2);
  const poses = [];
  for (const [zc, n, rb, d] of [[-0.38, 34, 0.15, 0.008], [0, 30, 0.14, 0.01], [0.38, 24, 0.13, 0.012]]) { // 3 bottes de diamètres différents
    const dx = (al() - 0.5) * 0.2;
    for (let i = 0; i < n; i++) {
      const a = al() * Math.PI * 2, q = Math.sqrt(al()) * rb, long = 6.0 + (al() - 0.5) * 0.06;
      poses.push({ p: [dx + (al() - 0.5) * 0.22, 0.1 + d + Math.max(0, rb * 0.75 + Math.sin(a) * q * 0.75), zc + Math.cos(a) * q], e: [long, d / 0.008, d / 0.008], r: [0, (al() - 0.5) * 0.006, 0] });
    }
    for (const x of [-2.6, -0.9, 0.9, 2.6]) { // ligatures en fil d'acier
      const m = cylindre(g, rb + 0.012, 0.012, MAT.acier, 'x', x + dx, 0.1 + rb * 0.75 + 0.008, zc, { seg: 16, ouvert: true }); m.scale.set(1, 1, 0.8); m.userData.plan = false;
    }
    plaque(g, 0.09, 0.06, plaqueTexte(`Ø ${Math.round(d * 2000)}`, { fond: '#f28c1a', encre: '#1a1a1a', l: 128, h: 84, taille: 0.5 }), -2.6 + dx + 0.1, 0.1 + rb * 1.5 + 0.03, zc, 0, -Math.PI / 2).userData.plan = false; // étiquette
  }
  copies(g, geoBarre(0.008, 7), FER, poses);
  return patiner(g, { hauteur: 0.3, force: 0.45 });
}

// ------------------------------------------------------------------ Treillis soudés
function creerTreillis() {
  const g = new THREE.Group(), al = suite(5), L = 4.9, l = 2.3, m = 0.15, d = 0.004;
  const FER = peinture('#646a70', { rugosite: 0.6, vernis: 0, metal: 0.5, genre2D: 'metal' });
  for (const x of [-1.8, 0, 1.8]) chevron(g, x, 2.4);
  const longs = [], travers = [], geoZ = geoBarre(d, 6).rotateY(Math.PI / 2);
  for (let k = 0; k < 14; k++) {
    const y = 0.1 + d + k * 0.017, dx = (al() - 0.5) * 0.06, dz = (al() - 0.5) * 0.05;
    for (let i = 0; i <= Math.round(l / m); i++) longs.push({ p: [dx, y, dz - l / 2 + i * m], e: [L, 1, 1] });
    for (let i = 0; i <= Math.round(L / m); i++) travers.push({ p: [dx - L / 2 + 0.025 + i * m, y + 2 * d, dz], e: [1, 1, l + 0.05] });
  }
  copies(g, geoBarre(d, 6), FER, longs);
  copies(g, geoZ, FER, travers);
  const haut = 0.1 + 14 * 0.017 + 0.01;
  for (const x of [0.2]) { // sangle à cliquet orange, comme sur le dessin
    const S = peinture('#e0762a', { rugosite: 0.8, vernis: 0 });
    boite(g, 0.05, 0.004, l + 0.1, S, x, haut, 0, 0.001);
    for (const s of [-1, 1]) boite(g, 0.05, haut - 0.02, 0.004, S, x, haut / 2 + 0.01, s * (l / 2 + 0.05), 0.001).userData.plan = false;
    boite(g, 0.07, 0.03, 0.14, MAT.galva, x, haut + 0.015, 0.5, 0.006).userData.plan = false; // cliquet
  }
  return patiner(g, { hauteur: 0.3, force: 0.4 });
}

// ------------------------------------------------------------------ Regards préfabriqués
function creerRegards() {
  const g = new THREE.Group(), BET = MAT.beton, J = peinture('#e8b500', { rugosite: 0.5, vernis: 0.3 });
  const al = suite(9);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const r = groupe(g, sx * 0.66, 0, sz * 0.66, 'regard'); r.rotation.y = al() * 6;
    for (const z of [-0.3, 0.3]) boite(r, 0.95, 0.08, 0.1, bois(), 0, 0.04, z, 0.005);
    // anneau de 50 cm (Ø int. 1,00 m, paroi 12 cm) puis cône de réduction vers l'ouverture de 60 cm, joint à emboîtement
    revolution(r, [[0.5, 0.08], [0.62, 0.08], [0.62, 0.575], [0.6, 0.58], [0.6, 0.585], [0.62, 0.59], [0.62, 0.72], [0.44, 1.2], [0.44, 1.28], [0.31, 1.28], [0.31, 1.2], [0.5, 0.7], [0.5, 0.08]], BET, 'y', 0, 0, 0, 44);
    for (let k = 0; k < 3; k++) { // échelons jaunes (vus par l'ouverture)
      const y = 0.4 + k * 0.28, ri = k === 2 ? 0.36 : 0.5;
      tube(r, [[-0.15, y, -ri + 0.01], [-0.15, y, -ri + 0.14], [0.15, y, -ri + 0.14], [0.15, y, -ri + 0.01]], 0.012, J, { lisse: 0.2, seg: 6 }).userData.plan = false;
    }
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; cylindre(r, 0.022, 0.012, MAT.acier, 'y', Math.cos(a) * 0.375, 1.283, Math.sin(a) * 0.375, { seg: 10 }).userData.plan = false; } // douilles de levage
  }
  return patiner(g, { hauteur: 0.5, force: 0.4 });
}

// ------------------------------------------------------------------ Big-bags
function creerBigBags() {
  const g = new THREE.Group(), al = suite(17);
  const T = peinture('#e4ddcc', { rugosite: 0.95, vernis: 0, carte: texUsure(40, { griffes: 120, taches: 6 }) }), A = peinture('#3f6fb0', { rugosite: 0.9, vernis: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const b = groupe(g, sx * 0.53, 0, sz * 0.53, 'bigbag'); b.rotation.y = (al() - 0.5) * 0.25;
    const h = 0.95 + al() * 0.12, c = 0.84, S = (y, k) => sectionY(y, 0, 0, c * k * 1.13, c * k * 1.13, c * k * 0.22, 4);
    coque(b, [S(0.0, 0.86), S(0.04, 0.96), S(h * 0.3, 1.03), S(h * 0.6, 1.02), S(h * 0.88, 0.98), S(h, 0.9), S(h + 0.03, 0.6)], T);
    cylindre(b, 0.17, 0.1, T, 'y', 0, h + 0.06, 0, { seg: 14, rayon2: 0.1 }); // goulotte de remplissage nouée
    cylindre(b, 0.1, 0.03, A, 'y', 0, h + 0.115, 0, { seg: 10 }).userData.plan = false;
    for (const ax of [-1, 1]) for (const az of [-1, 1]) { // 4 anses qui retombent
      const x = ax * c * 0.43, z = az * c * 0.43, k = 0.5 + al() * 0.5;
      tube(b, [[x, h - 0.25, z], [x, h + 0.02, z], [x - ax * 0.06, h + 0.12 * k + 0.04, z - az * 0.12], [x - ax * 0.16, h + 0.03, z - az * 0.2], [x - ax * 0.2, h - 0.04, z - az * 0.06]], 0.02, A, { lisse: 0.5, seg: 6 });
    }
    plaque(b, 0.3, 0.21, peinture('#f4f4f0', { rugosite: 0.4, vernis: 0.3 }), 0, h * 0.6, c * 0.513, 0).userData.plan = false; // pochette de l'étiquette
    for (const s of [-1, 1]) boite(b, 0.012, h * 0.9, 0.012, A, s * c * 0.33, h * 0.47, c * 0.506, 0.003).userData.plan = false; // coutures de renfort
  }
  return patiner(g, { hauteur: 0.4, force: 0.45 });
}

// ------------------------------------------------------------------ Sacs sur palette
function creerSacs() {
  const g = new THREE.Group(), al = suite(3), y0 = palette(g, 1.2, 1.0);
  const K = peinture('#cdbf9f', { rugosite: 0.9, vernis: 0, carte: texUsure(11, { griffes: 30, taches: 8 }) }), BANDE = peinture('#2f5d9b', { rugosite: 0.8, vernis: 0 });
  const hs = 0.12;
  for (let k = 0; k < 6; k++) {
    const croise = k % 2 === 1; // un rang sur deux tourné : 3 × 2 puis 2 × 3
    const nx = croise ? 2 : 3, nz = croise ? 3 : 2, lx = croise ? 0.58 : 0.385, lz = croise ? 0.32 : 0.48;
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const s = groupe(g, (i - (nx - 1) / 2) * (lx + 0.01) + (al() - 0.5) * 0.015, y0 + hs / 2 + k * (hs - 0.004), (j - (nz - 1) / 2) * (lz + 0.01) + (al() - 0.5) * 0.015, 'sac');
      s.rotation.y = (al() - 0.5) * 0.05;
      coque(s, [sectionY(-hs / 2, 0, 0, lx * 0.93, lz * 0.9, 0.05, 3), sectionY(-hs * 0.2, 0, 0, lx * 1.06, lz * 1.06, 0.07, 3), sectionY(hs * 0.2, 0, 0, lx * 1.06, lz * 1.06, 0.07, 3), sectionY(hs / 2, 0, 0, lx * 0.93, lz * 0.9, 0.05, 3)], K);
      if (k === 5) { boite(s, croise ? 0.12 : lx * 0.8, 0.003, croise ? lz * 0.8 : 0.1, BANDE, 0, hs / 2 + 0.001, 0, 0.001).userData.plan = false; }
    }
  }
  return patiner(g, { hauteur: 0.4, force: 0.4 });
}

// ------------------------------------------------------------------ Plaques de roulage
function creerPlaques() {
  const g = new THREE.Group();
  const A = peinture('#6f757a', { rugosite: 0.7, vernis: 0, metal: 0.5, carte: texUsure(8, { griffes: 160, taches: 50 }), genre2D: 'metal' });
  for (const s of [-1, 1]) {
    const p = groupe(g, s * 1.497, 0, 0, 'plaque'); p.rotation.y = s * 0.004;
    boite(p, 2.98, 0.025, 1.5, A, 0, 0.0125, 0, 0.004);
    for (const ax of [-1, 1]) for (const az of [-1, 1]) cylindre(p, 0.035, 0.004, MAT.ombre, 'y', ax * 1.36, 0.0235, az * 0.62, { seg: 14 }).userData.plan = false; // trous de levage
    for (let i = 0; i < 9; i++) { const b = boite(p, 0.008, 0.002, 1.5, peinture('#5c6166', { rugosite: 0.8, vernis: 0, metal: 0.4 }), -1.2 + i * 0.3, 0.0255, 0, 0.001); b.rotation.y = 0.75; b.scale.z = Math.min(1, 0.72); b.userData.plan = false; } // traces en biais
  }
  return patiner(g, { hauteur: 0.15, force: 0.6 });
}

// ------------------------------------------------------------------ Banche avec lest
function creerBanche() {
  const g = new THREE.Group(), L = 3.0, H = 2.8, zf = 0.9; // face coffrante vers +z, comme le dessin
  const PEAU = peinture('#d9a441', { rugosite: 0.55, vernis: 0.25 }), ACIER = peinture('#5f666d', { rugosite: 0.5, vernis: 0.2, metal: 0.5, genre2D: 'metal' });
  const JAUNE = peinture('#e0a23c', { rugosite: 0.45, vernis: 0.4 }), ROUGE = peinture('#d63a3a', { rugosite: 0.45, vernis: 0.4 });
  const b = groupe(g, 0, 0, zf - 0.12, 'banche');
  boite(b, L, H, 0.02, PEAU, 0, H / 2 + 0.02, 0.11, 0.003); // peau coffrante
  for (const x of [-L / 2 + 0.04, L / 2 - 0.04]) boite(b, 0.08, H, 0.2, ACIER, x, H / 2 + 0.02, 0, 0.006); // rives
  for (const y of [0.06, H]) boite(b, L, 0.08, 0.2, ACIER, 0, y, 0, 0.006);
  for (let i = 1; i < 8; i++) boite(b, 0.05, H - 0.1, 0.12, ACIER, -L / 2 + i * (L / 8), H / 2 + 0.02, 0.04, 0.004); // raidisseurs verticaux
  for (const y of [0.55, 1.4, 2.25]) for (const s of [-1, 1]) boite(b, L - 0.1, 0.1, 0.05, ACIER, 0, y + s * 0.07, -0.075, 0.004); // doubles filières
  for (const y of [0.55, 1.4, 2.25]) for (const x of [-0.75, 0.75]) { cylindre(b, 0.018, 0.34, MAT.acier, 'z', x, y, -0.02, { seg: 8 }); cylindre(b, 0.05, 0.04, MAT.galva, 'z', x, y, -0.12, { seg: 6 }); } // tiges et écrous
  for (const x of [-1.0, 1.0]) { cylindre(b, 0.008, 0.02, MAT.acier, 'x', x, H + 0.12, 0, { seg: 6 }); tube(b, [[x - 0.07, H + 0.04, 0], [x - 0.07, H + 0.16, 0], [x + 0.07, H + 0.16, 0], [x + 0.07, H + 0.04, 0]], 0.012, ROUGE, { lisse: 0.3, seg: 6 }); } // anneaux de levage
  // passerelle de bétonnage : consoles, platelage, garde-corps
  const yp = H - 1.05;
  for (const x of [-1.2, 0, 1.2]) {
    barre(g, [x, yp, zf - 0.22], [x, yp, zf - 0.95], 0.05, ACIER);
    barre(g, [x, yp - 0.6, zf - 0.22], [x, yp, zf - 0.9], 0.04, ACIER);
    barre(g, [x, yp, zf - 0.93], [x, yp + 1.05, zf - 0.93], 0.04, ACIER);
  }
  boite(g, L - 0.1, 0.03, 0.68, toleLarmee('#8a9198'), 0, yp + 0.04, zf - 0.58, 0.004);
  for (const y of [0.55, 1.05]) barre(g, [-L / 2 + 0.05, yp + y, zf - 0.93], [L / 2 - 0.05, yp + y, zf - 0.93], 0.035, ACIER, { rond: true, seg: 8 });
  boite(g, L - 0.1, 0.15, 0.02, bois(), 0, yp + 0.13, zf - 0.93, 0.003); // plinthe
  // lests en béton et étais tirant-poussant (haut et bas), manchons jaunes de réglage
  for (const x of [-1.0, 1.0]) {
    boite(g, 0.7, 0.6, 0.65, MAT.beton, x, 0.3, -0.6, 0.03);
    tube(g, [[x - 0.05, 0.6, -0.6], [x - 0.05, 0.7, -0.6], [x + 0.05, 0.7, -0.6], [x + 0.05, 0.6, -0.6]], 0.014, ROUGE, { lisse: 0.3, seg: 6 });
    boite(g, 0.2, 0.012, 0.2, ACIER, x, 0.606, -0.4, 0.003);
    for (const [ya, zb] of [[2.0, zf - 0.24], [0.5, zf - 0.24]]) {
      const a = [x, 0.64, -0.4], c = [x, ya, zb], m = (t) => a.map((v, i) => v + (c[i] - v) * t);
      barre(g, a, c, 0.048, ACIER, { rond: true, seg: 10 });
      barre(g, m(0.38), m(0.6), 0.066, JAUNE, { rond: true, seg: 10 });
      for (const p of [a, c]) boite(g, 0.07, 0.07, 0.07, ACIER, p[0], p[1], p[2], 0.008).userData.plan = false; // chapes
    }
  }
  return patiner(g, { hauteur: 0.6, force: 0.4 });
}

const bloc = (nom, machine, creer, plus = {}) => ({ plan2D: 'bloc', cle: `base:${nom}`, machine, creer, ...plus });
export const variantes = [
  bloc("Stock d'armatures", '3 bottes de barres d\'armature de 6 m ligaturées, sur chevrons', creerArmatures),
  bloc('Treillis soudés', 'Pile de 14 panneaux de treillis soudé (mailles de 15 cm) sur chevrons, sanglée', creerTreillis),
  bloc('Regards préfabriqués', '4 regards en béton : anneau Ø 1,00 m et cône de réduction, échelons', creerRegards),
  bloc('Big-bags', '4 big-bags de 1 m³ : 4 anses, goulotte de remplissage', creerBigBags),
  bloc('Sacs sur palette', 'Palette de 36 sacs (ciment, mortier) en 6 rangs croisés', creerSacs),
  bloc('Plaques de roulage', '2 plaques de roulage en acier de 3,00 × 1,50 m, épaisseur 25 mm', creerPlaques),
  bloc('Banche avec lest', 'Banche (coffrage de voile) de 3,00 × 2,80 m, passerelle, 2 étais tirant-poussant sur lests en béton', creerBanche),
];
export default bloc('Palette de tuyaux PVC', '23 tuyaux PVC Ø 160 de 6 m, en 3 lits, cadres en bois et feuillards', creerTuyaux);
