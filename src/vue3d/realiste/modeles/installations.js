// Installations de chantier (6 blocs vus de dessus) : citerne à gasoil sur bac de rétention, poste de lavage des roues,
// décrotteur, benne de décantation, benne 6×4 (benne amovible à crochet), centrale à béton mobile.
// Modèles réalistes aux dimensions des blocs 2D (x du bloc = x, y du bloc = −z) ; hauteurs d'après du matériel courant,
// À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, plaqueTexte, grilleFentes, toleLarmee, bandesDanger } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, revolution, face, profil, plaque, copies, sphere, patiner } from '../formes.js';
import { mainCourante } from '../pieces.js';
import { echelle } from './commun-lot-a.js';
import { tas } from './commun-charge.js';
import { texUsure } from './commun-lot-f.js';

const acier = (k, o = {}) => peinture(k, { rugosite: 0.5, vernis: 0.2, metal: 0.45, genre2D: 'metal', ...o });
const eau = (k) => { const m = peinture(k, { rugosite: 0.08, vernis: 1 }); m.transparent = true; m.opacity = 0.82; return m; };
/** Caisse ouverte : 4 parois d'épaisseur e et un fond, intérieur l × p, hauteur h, posée à la hauteur y. */
function caisse(g, l, p, h, e, mat, y = 0) {
  boite(g, l, e, p, mat, 0, y + e / 2, 0, 0.004);
  for (const s of [-1, 1]) { boite(g, e, h, p, mat, s * (l / 2 - e / 2), y + h / 2, 0, 0.006); boite(g, l, h, e, mat, 0, y + h / 2, s * (p / 2 - e / 2), 0.006); }
}

// ------------------------------------------------------------------ Citerne à gasoil sur bac (4,90 × 2,60 m)
function creerCiterne() {
  const g = new THREE.Group(), GR = acier('#8b949c'), R = peinture('#c23b3b', { rugosite: 0.4, vernis: 0.5 }), J = peinture('#f5c518', { rugosite: 0.4, vernis: 0.5 });
  const bac = groupe(g, -0.05, 0, 0, 'bac');
  for (const x of [-1.6, 0, 1.6]) boite(bac, 0.2, 0.12, 2.5, GR, x, 0.06, 0, 0.01); // patins (passage des fourches)
  caisse(bac, 4.8, 2.6, 0.62, 0.05, GR, 0.12);
  for (const s of [-1, 1]) { // rive haute et raidisseurs du bac
    boite(bac, 4.84, 0.06, 0.09, GR, 0, 0.74, s * 1.28, 0.008); boite(bac, 0.09, 0.06, 2.6, GR, s * 2.38, 0.74, 0, 0.008);
    for (let i = 0; i < 7; i++) boite(bac, 0.05, 0.5, 0.03, GR, -2.1 + i * 0.7, 0.44, s * 1.31, 0.006).userData.plan = false;
  }
  // cuve : cylindre Ø 1,60 m à fonds bombés, sur 2 berceaux
  const yc = 0.17 + 0.3 + 0.8, xc = -0.15;
  revolution(g, [[0, -1.8], [0.45, -1.75], [0.72, -1.6], [0.8, -1.42], [0.8, 1.42], [0.72, 1.6], [0.45, 1.75], [0, 1.8]], R, 'x', xc, yc, 0, 40);
  for (const x of [-1.0, 0.7]) {
    cylindre(g, 0.807, 0.05, R, 'x', xc + x, yc, 0, { seg: 40 }).userData.plan = false; // viroles
    profil(g, [[-0.7, 0.17], [0.7, 0.17], [0.7, yc - 0.3], [0.5, yc - 0.62], [0.2, yc - 0.79], [-0.2, yc - 0.79], [-0.5, yc - 0.62], [-0.7, yc - 0.3]], 0.12, GR, { x: xc + x, arrondi: 0.006 }); // berceau
  }
  for (const x of [-1.25, -0.05]) { // trous d'homme et piquages
    cylindre(g, 0.22, 0.12, acier('#aeb4ba'), 'y', x, yc + 0.84, 0, { seg: 24 });
    cylindre(g, 0.25, 0.025, acier('#aeb4ba'), 'y', x, yc + 0.91, 0, { seg: 24 });
    for (let k = 0; k < 8; k++) cylindre(g, 0.012, 0.02, MAT.acier, 'y', x + Math.cos(k * Math.PI / 4) * 0.22, yc + 0.925, Math.sin(k * Math.PI / 4) * 0.22, { seg: 6 }).userData.plan = false;
  }
  tube(g, [[0.9, yc + 0.78, 0], [0.9, yc + 1.15, 0], [0.98, yc + 1.22, 0], [1.06, yc + 1.15, 0], [1.06, yc + 1.08, 0]], 0.025, acier('#aeb4ba'), { lisse: 0.3, seg: 8 }); // évent en col de cygne
  cylindre(g, 0.06, 0.02, MAT.verre, 'z', -0.6, yc + 0.2, 0.795, { seg: 16 }).userData.plan = false; // jauge
  for (const s of [-1, 1]) plaque(g, 1.5, 0.36, plaqueTexte('GASOIL', { fond: '#ffffff', encre: '#1a1a1a', l: 512, h: 124, bord: '#1a1a1a' }), xc - 0.2, yc + 0.05, s * 0.806, s > 0 ? 0 : Math.PI).userData.plan = false;
  // armoire de distribution jaune : pompe, compteur, enrouleur, flexible et pistolet
  const a = groupe(g, 1.9, 0.17, 0, 'pompe');
  boite(a, 0.45, 1.15, 0.8, J, 0, 0.575, 0, 0.02);
  boite(a, 0.02, 0.9, 0.34, J, 0.23, 0.6, -0.19, 0.01).userData.plan = false; boite(a, 0.02, 0.9, 0.34, J, 0.23, 0.6, 0.19, 0.01).userData.plan = false; // portes
  boite(a, 0.012, 0.16, 0.24, MAT.plastique, 0.242, 0.95, 0.19, 0.006).userData.plan = false; // compteur
  cylindre(a, 0.14, 0.1, MAT.plastique, 'z', 0.1, 0.45, 0.45, { seg: 18 }); // enrouleur
  tube(a, [[0.1, 0.45, 0.5], [0.3, 0.2, 0.55], [0.45, 0.06, 0.3], [0.5, 0.05, -0.2], [0.42, 0.5, -0.38], [0.3, 0.86, -0.4]], 0.017, MAT.caoutchouc, { lisse: 0.5, seg: 8 });
  boite(a, 0.05, 0.16, 0.05, MAT.plastique, 0.28, 0.9, -0.4, 0.015).userData.plan = false; // pistolet
  tube(g, [[1.67, 0.5, 0.0], [1.5, 0.5, 0], [1.45, yc - 0.6, 0]], 0.025, acier('#aeb4ba'), { lisse: 0.3, seg: 8 }); // aspiration
  return patiner(g, { hauteur: 0.6, force: 0.4 });
}

// ------------------------------------------------------------------ Poste de lavage des roues (9,20 × 4,40 m)
function creerLavage() {
  const racine = new THREE.Group(), g = groupe(racine, 0, 0, 0.35); // le dessin n'est pas centré sur son point de base
  const GR = acier('#7b8794'), GAL = MAT.galva, J = peinture('#f5c518', { rugosite: 0.4, vernis: 0.5 }), BL = peinture('#1f6fb5', { rugosite: 0.4, vernis: 0.5 });
  const H = 0.42;
  caisse(g, 6.0, 4.4, H - 0.02, 0.08, GR); // bac sous la grille (eau de lavage)
  boite(g, 5.8, 0.01, 4.2, eau('#7fb8d6'), 0, H - 0.2, 0, 0).userData.plan = false;
  // 2 chemins de roulement en caillebotis, grille fine au milieu
  for (const s of [-1, 1]) {
    const c = plaque(g, 5.9, 1.25, grilleFentes('#8d98a2', 30), 0, H, s * 1.05, 0, -Math.PI / 2); c.userData.plan = false;
    copies(g, new THREE.BoxGeometry(0.05, 0.05, 1.3), GR, Array.from({ length: 30 }, (_, i) => ({ p: [-2.9 + i * 0.2, H - 0.025, s * 1.05], r: [0, 0, Math.PI / 4] }))); // barreaux en cornière (secouent la roue)
    boite(g, 5.9, 0.12, 0.08, GR, 0, H - 0.07, s * 1.72, 0.006); boite(g, 5.9, 0.12, 0.08, GR, 0, H - 0.07, s * 0.38, 0.006);
  }
  for (const s of [-1, 1]) { // rampes d'accès en tôle larmée
    face(g, s > 0 ? [[3.0, 0], [4.6, 0], [3.0, H]] : [[-4.6, 0], [-3.0, 0], [-3.0, H]], 4.4, toleLarmee('#a8b0b8'), { z: 0, arrondi: 0.004 });
  }
  // parois anti-projection et rampes de buses des deux côtés
  for (const s of [-1, 1]) {
    const z = s * 2.12;
    for (let i = 0; i < 6; i++) boite(g, 0.08, 1.8, 0.08, GAL, -2.9 + i * 1.16, H + 0.9, z + s * 0.05, 0.006);
    boite(g, 5.9, 1.6, 0.03, acier('#b7bfc6', { carte: texUsure(6, { griffes: 30, taches: 30 }) }), 0, H + 0.95, z, 0.004);
    boite(g, 5.9, 0.06, 0.1, GAL, 0, H + 1.78, z + s * 0.03, 0.006);
    for (const y of [0.35, 0.95]) {
      cylindre(g, 0.03, 4.8, J, 'x', 0, H + y, z - s * 0.08, { seg: 10 });
      copies(g, new THREE.CylinderGeometry(0.02, 0.028, 0.07, 8).rotateX(Math.PI / 2), BL, Array.from({ length: 12 }, (_, i) => ({ p: [-2.2 + i * 0.4, H + y, z - s * 0.13] })));
    }
    tube(g, [[2.4, H + 0.35, z - s * 0.08], [2.55, H + 0.35, z - s * 0.08], [2.55, H + 0.95, z - s * 0.08], [2.4, H + 0.95, z - s * 0.08]], 0.03, J, { lisse: 0.2, seg: 8 });
  }
  // groupe de pompage et coffret de commande (coin du dessin), détecteur de passage
  boite(g, 0.6, 1.1, 0.45, acier('#5f6b78'), 2.55, H + 0.55, 1.82, 0.02);
  boite(g, 0.3, 0.3, 0.02, MAT.plastiqueGris, 2.55, H + 0.8, 1.59, 0.01).userData.plan = false;
  cylindre(g, 0.035, 0.02, peinture('#c8141b'), 'z', 2.45, H + 0.9, 1.575, { seg: 10 }).userData.plan = false;
  cylindre(g, 0.03, 0.02, peinture('#2e9e4f'), 'z', 2.65, H + 0.9, 1.575, { seg: 10 }).userData.plan = false;
  plaque(g, 1.3, 0.3, plaqueTexte('LAVAGE ROUES', { fond: '#ffffff', encre: '#1a1a1a', l: 512, h: 118, bord: '#1a1a1a' }), 0, H + 1.4, 2.14 + 0.02, 0).userData.plan = false;
  return patiner(racine, { hauteur: 0.7, force: 0.5 });
}

// ------------------------------------------------------------------ Décrotteur (3,16 × 11,00 m, long de z)
function creerDecrotteur() {
  const g = new THREE.Group(), B = acier('#6f8fb8', { metal: 0.2, carte: texUsure(4, { griffes: 80, taches: 40 }) }), GR = acier('#aeb4ba');
  const H = 0.28, l = 3.16;
  for (const s of [-1, 1]) boite(g, 0.12, H, 8.0, B, s * (l / 2 - 0.06), H / 2, 0, 0.008); // longerons
  for (const x of [-0.75, 0, 0.75]) boite(g, 0.1, H - 0.08, 8.0, B, x, (H - 0.08) / 2, 0, 0.006).userData.plan = false;
  const geo = new THREE.BoxGeometry(l - 0.24, 0.07, 0.07);
  copies(g, geo, B, Array.from({ length: 40 }, (_, i) => ({ p: [0, H - 0.05, -3.9 + i * 0.2], r: [Math.PI / 4, 0, 0] }))); // cornières posées sur l'arête : elles ouvrent les crampons du pneu
  for (const s of [-1, 1]) { // rampes aux deux bouts, barrettes antidérapantes
    profil(g, s > 0 ? [[4.0, 0], [5.5, 0], [4.0, H]] : [[-5.5, 0], [-4.0, 0], [-4.0, H]], l, GR, { arrondi: 0.004 });
    for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, b = boite(g, l - 0.1, 0.012, 0.03, GR, 0, H * (1 - t) + 0.012, s * (4.0 + 1.5 * t), 0.002); b.rotation.x = s * Math.atan(H / 1.5); b.userData.plan = false; }
  }
  for (const s of [-1, 1]) for (const z of [-3.4, 3.4]) tube(g, [[s * (l / 2), 0.1, z - 0.12], [s * (l / 2 + 0.06), 0.14, z - 0.1], [s * (l / 2 + 0.06), 0.14, z + 0.1], [s * (l / 2), 0.1, z + 0.12]], 0.012, MAT.acier, { lisse: 0.3, seg: 6 }).userData.plan = false; // anneaux de levage
  plaque(g, 1.2, 0.16, plaqueTexte('DÉCROTTEUR', { fond: '#ffffff', encre: '#1a1a1a', l: 512, h: 70 }), l / 2 + 0.002, 0.16, 0, Math.PI / 2).userData.plan = false;
  return patiner(g, { hauteur: 0.3, force: 0.65 });
}

/** Caisse de benne amovible : fond, côtés nervurés, rive haute. l × L (long de z), hauteur h, posée à y0. */
function caisseBenne(g, l, L, h, mat, y0, nervures) {
  caisse(g, l, L, h, 0.06, mat, y0);
  for (const s of [-1, 1]) {
    boite(g, 0.1, 0.1, L, mat, s * (l / 2 - 0.03), y0 + h, 0, 0.012);
    for (let i = 0; i < nervures; i++) boite(g, 0.045, h - 0.12, 0.09, mat, s * (l / 2 + 0.01), y0 + h / 2, -L / 2 + 0.3 + i * ((L - 0.6) / (nervures - 1)), 0.008);
  }
  for (const s of [-1, 1]) boite(g, l, 0.1, 0.1, mat, 0, y0 + h, s * (L / 2 - 0.03), 0.012);
  // 2 longerons de glissement et rouleaux arrière
  for (const s of [-1, 1]) { boite(g, 0.12, y0, L - 0.2, MAT.chassis, s * 0.53, y0 / 2, 0, 0.008); cylindre(g, 0.1, 0.16, MAT.acier, 'x', s * 0.7, 0.1, L / 2 - 0.25, { seg: 14 }); }
}
/** Potence de crochet à l'avant (−z) d'une benne amovible. */
function potence(g, L, h, mat, y0) {
  const z = -L / 2 - 0.02;
  for (const s of [-1, 1]) barre(g, [s * 0.5, y0 + 0.1, z], [s * 0.12, y0 + 1.45, z - 0.04], 0.1, mat);
  boite(g, 0.34, 0.12, 0.1, mat, 0, y0 + 1.48, z - 0.04, 0.01);
  cylindre(g, 0.025, 0.4, MAT.acier, 'x', 0, y0 + 1.36, z - 0.12, { seg: 10 }); // barre de préhension
  for (const s of [-1, 1]) boite(g, 0.02, 0.2, 0.12, mat, s * 0.19, y0 + 1.4, z - 0.09, 0.004);
  void h;
}

// ------------------------------------------------------------------ Benne de décantation (2,50 × 6,00 m)
function creerDecantation() {
  const g = new THREE.Group(), C = acier('#6b7682', { carte: texUsure(9, { griffes: 60, taches: 40 }) }), N = acier('#3a3f45');
  const l = 2.5, L = 6.0, h = 1.45, y0 = 0.16;
  caisseBenne(g, l, L, h, C, y0, 9);
  potence(g, L, h, C, y0);
  // 2 cloisons à déversoir : boues (z > 0,7), eau trouble, eau claire (z < −0,9)
  for (const z of [0.7, -0.9]) {
    face(g, [[-l / 2 + 0.06, y0], [l / 2 - 0.06, y0], [l / 2 - 0.06, y0 + h - 0.05], [0.3, y0 + h - 0.05], [0.3, y0 + h - 0.3], [-0.3, y0 + h - 0.3], [-0.3, y0 + h - 0.05], [-l / 2 + 0.06, y0 + h - 0.05]], 0.06, N, { z, arrondi: 0.004 });
    boite(g, 0.6, 0.02, 0.18, acier('#cbd5e1'), 0, y0 + h - 0.3, z - 0.06, 0.004).userData.plan = false; // bec du déversoir
  }
  tas(g, { l: l - 0.14, L: 2.1, x: 0, y: y0 + 0.7, z: 1.82, h: 0.45, matiere: 'terre', bosses: 0.7, cailloux: 26, graine: 12 }); // boues
  boite(g, l - 0.14, 0.7, 2.1, peinture('#8a7452', { rugosite: 1, vernis: 0 }), 0, y0 + 0.36, 1.82, 0.004).userData.plan = false;
  boite(g, l - 0.14, 0.02, 1.5, eau('#8fb5b8'), 0, y0 + h - 0.38, -0.1, 0).userData.plan = false;
  boite(g, l - 0.14, 0.02, 1.95, eau('#6fb4dc'), 0, y0 + h - 0.5, -1.92, 0).userData.plan = false;
  // arrivée d'eau sale, pompe de relevage orange et tuyau de rejet
  tube(g, [[-0.6, y0 + h + 0.5, 3.4], [-0.6, y0 + h + 0.5, 2.6], [-0.6, y0 + h + 0.25, 2.3], [-0.6, y0 + h - 0.1, 2.3]], 0.06, MAT.caoutchouc, { lisse: 0.4, seg: 10 });
  const O = peinture('#f28c1a', { rugosite: 0.4, vernis: 0.5 });
  cylindre(g, 0.16, 0.5, O, 'y', 0.5, y0 + h - 0.45, -2.3, { seg: 18 });
  cylindre(g, 0.1, 0.12, MAT.plastique, 'y', 0.5, y0 + h - 0.14, -2.3, { seg: 14 });
  tube(g, [[0.5, y0 + h - 0.1, -2.3], [0.5, y0 + h + 0.2, -2.3], [0.7, y0 + h + 0.3, -2.6], [1.0, y0 + h + 0.12, -3.1], [1.1, y0 + 0.3, -3.25], [1.3, 0.05, -3.6]], 0.04, peinture('#2f6fb5', { rugosite: 0.6, vernis: 0.2 }), { lisse: 0.5, seg: 8 });
  tube(g, [[0.5, y0 + h - 0.1, -2.25], [0.2, y0 + h + 0.05, -1.6], [-1.0, y0 + h + 0.08, -1.2], [-1.3, y0 + h + 0.05, -1.0]], 0.012, MAT.plastique, { lisse: 0.5, seg: 6 }).userData.plan = false; // câble
  for (const s of [-1, 1]) plaque(g, 1.5, 0.3, plaqueTexte('DÉCANTATION', { fond: '#ffffff', encre: '#1a1a1a', l: 512, h: 102 }), s * (l / 2 + 0.036), y0 + 0.85, 0.2, s * Math.PI / 2).userData.plan = false;
  return patiner(g, { hauteur: 0.7, force: 0.5 });
}

// ------------------------------------------------------------------ Benne 6×4 (benne amovible à crochet, 2,30 × 5,10 m)
function creerBenne({ couleur = '#e8a013' } = {}) {
  const g = new THREE.Group(), O = peinture(couleur, { rugosite: 0.5, vernis: 0.3, carte: texUsure(15, { griffes: 90, taches: 30 }) });
  const l = 2.3, L = 4.9, h = 1.35, y0 = 0.16, dz = 0.06;
  const c = groupe(g, 0, 0, dz);
  caisseBenne(c, l, L, h, O, y0, 8);
  potence(c, L, h, O, y0);
  // porte arrière à 2 vantaux : barres de fermeture, charnières
  for (const s of [-1, 1]) {
    boite(c, l / 2 - 0.08, h - 0.12, 0.04, O, s * (l / 4 - 0.01), y0 + h / 2, L / 2 + 0.01, 0.008);
    cylindre(c, 0.018, h, MAT.galva, 'y', s * 0.25, y0 + h / 2, L / 2 + 0.045, { seg: 8 });
    boite(c, 0.3, 0.025, 0.012, MAT.galva, s * 0.4, y0 + 0.75, L / 2 + 0.06, 0.004).userData.plan = false;
    for (const y of [0.3, 0.75, 1.2]) boite(c, 0.12, 0.07, 0.03, MAT.chassis, s * (l / 2 - 0.07), y0 + y, L / 2 + 0.035, 0.006).userData.plan = false;
  }
  tas(c, { l: l - 0.2, L: L - 0.6, x: 0, y: y0 + 0.35, z: 0, h: 0.4, matiere: 'gravier', bosses: 0.8, cailloux: 40, graine: 5 });
  boite(c, l - 0.16, 0.3, L - 0.2, peinture('#8a8780', { rugosite: 1, vernis: 0 }), 0, y0 + 0.2, 0, 0.004).userData.plan = false;
  for (const s of [-1, 1]) plaque(c, 1.0, 0.3, plaqueTexte('BENNE', { fond: '#ffffff', encre: '#1a1a1a', l: 384, h: 115 }), s * (l / 2 + 0.036), y0 + 0.8, 0.9, s * Math.PI / 2).userData.plan = false;
  return patiner(g, { hauteur: 0.7, force: 0.5 });
}

// ------------------------------------------------------------------ Centrale à béton mobile (19,25 × 7,54 m)
function creerCentrale() {
  const g = new THREE.Group(), GR = acier('#8a9198'), F = acier('#6c7a89'), BLANC = peinture('#e6e9ec', { rugosite: 0.45, vernis: 0.3 }), J = peinture('#f5c518', { rugosite: 0.4, vernis: 0.5 });
  const gardeCorps = (pts, y) => { for (const h of [0.55, 1.05]) mainCourante(g, pts.map(([x, z]) => [x, y + h, z]), { rayon: 0.02 }); for (const [x, z] of pts) cylindre(g, 0.02, 1.05, J, 'y', x, y + 0.525, z, { seg: 8 }); };
  // --- 4 trémies à granulats (2,05 × 3,50 m), cloisons, piétement, casques d'extraction vers le tapis
  const matieres = [['terre', 12], ['gravier', 3], ['gravier', 8], ['gravier', 21]];
  for (let i = 0; i < 4; i++) {
    const x = -8.6 + i * 2.15, zc = 1.3, t = groupe(g, x, 0, zc, 'tremie');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { boite(t, 0.14, 3.2, 0.14, F, sx * 0.95, 1.6, sz * 1.68, 0.008); barre(t, [sx * 0.95, 0.3, sz * 1.68], [sx * 0.95, 1.5, sz * 0.9], 0.07, F); }
    for (const sz of [-1, 1]) boite(t, 2.05, 0.12, 0.12, F, 0, 1.9, sz * 1.68, 0.008);
    // trémie : parois droites en haut (1,3 m), pyramide inversée en dessous, sortie vers le tapis (côté −z)
    for (const s of [-1, 1]) { boite(t, 0.05, 1.3, 3.5, GR, s * 1.0, 2.85, 0, 0.006); boite(t, 2.05, 1.3, 0.05, GR, 0, 2.85, s * 1.725, 0.006); }
    face(t, [[-1.0, 2.2], [1.0, 2.2], [0.35, 1.05], [-0.35, 1.05]], 0.04, GR, { z: 1.7, arrondi: 0 }).rotation.x = 0;
    for (const s of [-1, 1]) { const p = boite(t, 0.04, 1.35, 3.45, GR, s * 0.68, 1.62, 0, 0.004); p.rotation.z = -s * 0.5; }
    const fd = boite(t, 2.0, 0.04, 3.2, GR, 0, 1.75, 0.45, 0.004); fd.rotation.x = -0.42; // fond incliné vers le tapis
    boite(t, 0.7, 0.5, 0.6, F, 0, 0.95, -1.5, 0.02); // casque d'extraction
    for (let k = 0; k < 4; k++) boite(t, 0.06, 1.2, 0.08, F, -0.75 + k * 0.5, 2.85, 1.76, 0.006).userData.plan = false; // raidisseurs
    tas(t, { l: 1.9, L: 3.3, x: 0, y: 2.95, z: 0, h: 0.75, matiere: matieres[i][0], bosses: 0.6, cailloux: 20, graine: matieres[i][1] });
  }
  // --- tapis : collecteur à plat le long des trémies, puis incliné jusqu'au malaxeur
  const zt = -1.08, tapis = (a, b) => {
    barre(g, a, b, 0.6, MAT.caoutchouc, { section: [0.65, 0.03] });
    for (const s of [-1, 1]) barre(g, [a[0], a[1] - 0.12, a[2] + s * 0.38], [b[0], b[1] - 0.12, b[2] + s * 0.38], 0.12, F, { section: [0.06, 0.2] });
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6);
    for (let i = 0; i <= n; i++) { const k = i / n; cylindre(g, 0.045, 0.7, MAT.acier, 'z', a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 0.06, zt, { seg: 8 }).userData.plan = false; }
  };
  tapis([-9.3, 0.75, zt], [-1.4, 0.75, zt]); tapis([-1.4, 0.75, zt], [3.0, 4.6, zt]);
  for (const x of [-9.3, 3.0]) cylindre(g, 0.16, 0.72, MAT.acier, 'z', x, x < 0 ? 0.7 : 4.56, zt, { seg: 16 });
  for (const x of [-9.0, -6.9, -4.7, -2.6, -0.6, 0.9, 2.2]) { const y = x < -1.4 ? 0.6 : 0.75 + (x + 1.4) * (3.85 / 4.4) - 0.2; for (const s of [-1, 1]) barre(g, [x, 0, zt + s * 0.5], [x, y, zt + s * 0.36], 0.07, F); }
  boite(g, 0.5, 0.4, 0.45, peinture('#2f6fb5', { rugosite: 0.4, vernis: 0.4 }), 3.1, 4.5, zt - 0.6, 0.03); // motoréducteur
  // --- tour de malaxage (3,80 × 3,80 m) : portique, plancher, malaxeur, trémie de vidange, passage du camion dessous
  const xm = 3.58, zm = -1.35, tour = groupe(g, xm, 0, zm, 'tour');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { boite(tour, 0.2, 6.2, 0.2, F, sx * 1.75, 3.1, sz * 1.75, 0.01); boite(tour, 0.5, 0.03, 0.5, F, sx * 1.75, 0.015, sz * 1.75, 0.004); }
  for (const y of [4.1, 6.1]) for (const s of [-1, 1]) { boite(tour, 3.7, 0.2, 0.14, F, 0, y, s * 1.75, 0.008); boite(tour, 0.14, 0.2, 3.7, F, s * 1.75, y, 0, 0.008); }
  for (const s of [-1, 1]) { barre(tour, [s * 1.75, 4.1, -1.75], [s * 1.75, 6.0, 1.75], 0.08, F); barre(tour, [-1.75, 4.1, s * 1.75], [1.75, 6.0, s * 1.75], 0.08, F); }
  boite(tour, 3.7, 0.04, 3.7, toleLarmee('#7d8791'), 0, 4.22, 0, 0.004);
  cylindre(tour, 1.15, 1.1, acier('#5a6572'), 'y', 0, 4.8, 0, { seg: 32 }); // cuve du malaxeur
  cylindre(tour, 1.2, 0.08, acier('#3a3f45'), 'y', 0, 5.38, 0, { seg: 32 });
  boite(tour, 0.5, 0.55, 0.5, J, 0.0, 5.7, 0.0, 0.04); cylindre(tour, 0.2, 0.5, J, 'x', 0.45, 5.6, 0, { seg: 14 }); // moteur et réducteur
  revolution(tour, [[0.9, 4.2], [0.3, 3.3], [0.3, 3.1], [0.34, 3.1], [0.34, 3.3], [0.95, 4.2]], acier('#5a6572'), 'y', 0, 0, 0, 24); // trémie de vidange
  cylindre(tour, 0.36, 0.5, MAT.caoutchouc, 'y', 0, 2.85, 0, { seg: 18, rayon2: 0.33 }); // manche en caoutchouc
  gardeCorps([[xm - 1.85, zm + 1.85], [xm + 1.85, zm + 1.85], [xm + 1.85, zm - 1.85], [xm - 1.85, zm - 1.85]], 4.24);
  echelle(g, xm + 1.95, 0.1, zm + 1.2, 4.1, { l: 0.45, n: 14, axe: 'z', mat: F });
  for (const s of [-1, 1]) plaque(tour, 1.6, 0.35, bandesDanger(), 0, 3.95, s * 1.86, s > 0 ? 0 : Math.PI).userData.plan = false; // gabarit du passage
  // --- conteneur technique blanc (adjuvants, compresseur) à côté de la tour
  boite(g, 3.6, 2.6, 2.7, BLANC, 3.58, 1.3, 2.0, 0.03);
  for (let i = 0; i < 12; i++) boite(g, 0.03, 2.4, 0.02, peinture('#cfd4d9'), 1.95 + i * 0.3, 1.3, 3.36, 0.004).userData.plan = false;
  boite(g, 0.9, 2.0, 0.03, peinture('#cfd4d9', { rugosite: 0.4 }), 1.79, 1.1, 2.0, 0.006).rotation.y = Math.PI / 2;
  // --- 2 silos à ciment (Ø 2,40 m), cône, 4 pieds, échelle à crinoline, filtre, vis vers le malaxeur
  for (const zs of [-2.85, 0.25]) {
    const s = groupe(g, 8.27, 0, zs, 'silo');
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { boite(s, 0.16, 4.2, 0.16, F, sx * 0.95, 2.1, sz * 0.95, 0.01); boite(s, 0.4, 0.03, 0.4, F, sx * 0.95, 0.015, sz * 0.95, 0.004); }
    for (const sx of [-1, 1]) { barre(s, [sx * 0.95, 0.4, -0.95], [sx * 0.95, 3.6, 0.95], 0.07, F); barre(s, [-0.95, 0.4, sx * 0.95], [0.95, 3.6, sx * 0.95], 0.07, F); }
    revolution(s, [[0, 1.75], [0.16, 1.75], [0.16, 1.95], [1.2, 4.0], [1.2, 9.6], [1.1, 9.85], [0, 9.95]], BLANC, 'y', 0, 0, 0, 36);
    for (const y of [4.0, 5.9, 7.8, 9.6]) cylindre(s, 1.208, 0.06, BLANC, 'y', 0, y, 0, { seg: 36 }).userData.plan = false;
    boite(s, 0.6, 0.9, 0.6, acier('#aeb4ba'), 0.4, 10.3, 0, 0.03); // filtre dépoussiéreur
    echelle(s, -1.26, 0.2, 0, 9.6, { l: 0.42, n: 30, axe: 'z', mat: F });
    for (let k = 0; k < 9; k++) { const c = cylindre(s, 0.36, 0.03, J, 'y', -1.56, 2.6 + k * 0.85, 0, { seg: 14, ouvert: true }); c.userData.plan = false; } // crinoline
    for (const a of [-1, 1]) barre(s, [-1.56, 2.6, a * 0.36], [-1.56, 9.4, a * 0.36], 0.02, J, { rond: true, seg: 6 });
    mainCourante(s, Array.from({ length: 13 }, (_, k) => [Math.cos(k * Math.PI / 6) * 1.05, 10.9, Math.sin(k * Math.PI / 6) * 1.05]), { rayon: 0.02 });
    for (let k = 0; k < 6; k++) cylindre(s, 0.02, 1.0, J, 'y', Math.cos(k * Math.PI / 3) * 1.05, 10.4, Math.sin(k * Math.PI / 3) * 1.05, { seg: 6 });
    barre(g, [8.27 - 0.05, 1.8, zs], [xm + 0.9, 5.3, zm + (zs < -1 ? -0.5 : 0.6)], 0.24, acier('#aeb4ba'), { rond: true, seg: 12 }); // vis à ciment
    cylindre(s, 0.14, 2.0, GR, 'y', 0.9, 1.0, -0.6, { seg: 10 }); // conduite de remplissage
  }
  // --- cabine de commande (2,80 × 1,60 m) sur piétement, 2 cuves d'eau bleues
  const cab = groupe(g, 7.28, 0, 2.45, 'cabine');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) boite(cab, 0.1, 1.2, 0.1, F, sx * 1.3, 0.6, sz * 0.7, 0.006);
  boite(cab, 2.8, 2.3, 1.6, peinture('#eef1f4', { rugosite: 0.45, vernis: 0.3 }), 0, 2.35, 0, 0.04);
  boite(cab, 2.2, 0.9, 0.03, MAT.verre, -0.1, 2.6, -0.8, 0.01); boite(cab, 0.03, 0.9, 1.1, MAT.verre, -1.4, 2.6, 0, 0.01);
  boite(cab, 2.9, 0.08, 1.7, F, 0, 3.54, 0, 0.02);
  echelle(cab, 1.45, 0.05, 0.3, 1.2, { l: 0.5, n: 5, axe: 'z', mat: F });
  for (const z of [1.61 + 0.44, 2.51 + 0.44]) {
    const BL = peinture('#3b82f6', { rugosite: 0.4, vernis: 0.5 });
    cylindre(g, 0.44, 1.7, BL, 'y', 9.18, 0.95, z, { seg: 24 }); cylindre(g, 0.46, 0.06, BL, 'y', 9.18, 0.1, z, { seg: 24 }); sphere(g, 0.44, BL, 9.18, 1.8, z, { ey: 0.35, seg: 18 });
    cylindre(g, 0.12, 0.08, MAT.plastique, 'y', 9.18, 1.97, z, { seg: 12 }).userData.plan = false;
  }
  tube(g, [[9.18, 0.3, 2.05], [8.6, 0.25, 1.2], [6.5, 0.2, 0.4], [5.2, 2.5, -0.6], [4.4, 5.2, -1.0]], 0.035, peinture('#3b82f6'), { lisse: 0.4, seg: 8 }); // conduite d'eau
  return patiner(g, { hauteur: 1.0, force: 0.4 });
}

const bloc = (nom, machine, creer, plus = {}) => ({ plan2D: 'bloc', cle: `base:${nom}`, machine, creer, ...plus });
export const variantes = [
  bloc('Poste de lavage des roues', 'Poste de lavage des roues : bac à caillebotis, 2 rampes, parois anti-projection, rampes de buses', creerLavage),
  bloc('decrotteur', 'Décrotteur de roues en acier de 8 m (cornières sur l\'arête) avec 2 rampes de 1,50 m', creerDecrotteur),
  bloc('Benne Decantation', 'Benne de décantation à 3 compartiments (boues, eau trouble, eau claire), pompe de relevage', creerDecantation),
  bloc('Benne 6x4', 'Benne amovible à crochet, ouverte, porte arrière à 2 vantaux, 2,30 × 5,10 m', creerBenne),
  bloc('Centrale à béton mobile', 'Centrale à béton mobile : 4 trémies à granulats, tapis, tour de malaxage, 2 silos à ciment, cabine, cuves d\'eau', creerCentrale),
];
export default bloc('Citerne à gasoil sur bac', 'Citerne à gasoil de 6 000 litres environ sur bac de rétention, armoire de distribution', creerCiterne);
