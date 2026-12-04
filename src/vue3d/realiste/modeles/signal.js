// Signaux et panneaux de chantier (une trentaine de blocs de Signalisation et de Sécurité, dessinés DE FACE dans la
// bibliothèque). Modèles réalistes : la face reprend le dessin 2D du bloc ; plaque en aluminium à bord tombé, rails et
// colliers au dos, poteau galvanisé de 60 mm, pied de chantier en caoutchouc recyclé. Selon le bloc : signal sur poteau,
// signal pliant sur chevalet avec lampe (Panneau Travaux), signal pliant à 3 faces (TRI), support à 3 lattes rouges et
// blanches, balise de guidage, panneau à 2 poteaux, extincteur sur son support, coffret de premiers secours.
// Tous debout, face vers +z. Hauteurs courantes de ce matériel (haut du signal vers 2,10 m), À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, face, plaque, revolution, sphere, dessus, patiner } from '../formes.js';
import { entreeBloc, boiteBloc, matDessin, plaqueSignal, collier, piedCaoutchouc, poteau } from './commun-signal.js';
import { panneauDeviation } from '../../../topo/panneau-deviation.js';
import { boitePrimitives } from '../plan-2d.js';
import { texReflechissant } from './commun-lot-f.js';

const ROUGE = '#d42b2b', BLEU = '#1f5fae';
const Z_POTEAU = -0.075; // le poteau est derrière la plaque
const prims = (cle) => entreeBloc(cle)?.symbole?.primitives ?? [];

/** Lampe de chantier clignotante : boîtier de pile gris, tête orange à 2 lentilles, étrier de fixation. */
function lampe(parent, x, y, z) {
  const g = groupe(parent, x, y, z, 'lampe');
  const O = peinture('#f28c1a', { rugosite: 0.25, vernis: 0.8, genre2D: 'feu', emissif: '#f28c1a', force: 0.35 });
  boite(g, 0.13, 0.15, 0.085, peinture('#7d858c', { rugosite: 0.5, vernis: 0.2 }), 0, 0, 0, 0.015);
  boite(g, 0.135, 0.02, 0.09, MAT.plastique, 0, 0.07, 0, 0.006).userData.plan = false;
  cylindre(g, 0.03, 0.03, MAT.plastique, 'y', 0, 0.095, 0, { seg: 12 });
  cylindre(g, 0.09, 0.06, MAT.plastique, 'z', 0, 0.2, 0, { seg: 24 });
  for (const s of [-1, 1]) sphere(g, 0.082, O, 0, 0.2, s * 0.028, { ez: 0.35, seg: 18 });
  boite(g, 0.03, 0.2, 0.006, MAT.galva, 0, -0.05, -0.046, 0.002).userData.plan = false;
  return g;
}

/** Signal sur poteau et pied en caoutchouc. forme : 'rond', 'triangle' ou 'carre' ; haut : hauteur du haut du signal (m). */
function surPoteau(cle, forme, { haut = 2.1, entier = false, couleur2D = ROUGE } = {}) {
  const g = new THREE.Group(), b = boiteBloc(cle), l = b[2] - b[0];
  const h = entier ? b[3] - b[1] : forme === 'triangle' ? l * 0.87 : l;
  const mat = matDessin(cle, prims(cle), [b[0], b[3] - h, b[2], b[3]], { couleur2D });
  const yc = haut - h / 2;
  const s = plaqueSignal(g, forme, l, h, mat, 0, yc, 0);
  piedCaoutchouc(g, 0, Z_POTEAU);
  poteau(g, 0, Z_POTEAU, yc + s.userData.railHaut + 0.08);
  for (const k of ['railBas', 'railHaut']) collier(g, 0, yc + s.userData[k], Z_POTEAU);
  return g;
}

/** Chevalet pliant en fer plat (2 cadres en A reliés par une chaîne) portant une plaque dont le bas est à la hauteur bas. */
function chevalet(g, l, bas, h) {
  const F = peinture('#5a6066', { rugosite: 0.5, vernis: 0.2, metal: 0.5, genre2D: 'metal' });
  for (const s of [-1, 1]) {
    barre(g, [s * l * 0.36, 0, 0.16], [s * l * 0.3, bas + h * 0.45, -0.03], 0.03, F, { section: [0.03, 0.008] });
    barre(g, [s * l * 0.36, 0, -0.38], [s * l * 0.3, bas + h * 0.45, -0.045], 0.03, F, { section: [0.03, 0.008] });
    boite(g, 0.07, 0.008, 0.1, F, s * l * 0.36, 0.004, 0.16, 0.002);
    boite(g, 0.07, 0.008, 0.1, F, s * l * 0.36, 0.004, -0.38, 0.002);
  }
  barre(g, [-l * 0.35, 0.12, 0.13], [l * 0.35, 0.12, 0.13], 0.025, F, { section: [0.025, 0.006] });
  barre(g, [-l * 0.35, 0.12, -0.34], [l * 0.35, 0.12, -0.34], 0.025, F, { section: [0.025, 0.006] });
  tube(g, [[0, 0.12, 0.13], [0, 0.05, -0.1], [0, 0.12, -0.34]], 0.005, MAT.acier, { lisse: 0.4, seg: 5 }).userData.plan = false; // chaîne
  barre(g, [-l * 0.3, bas + h * 0.06, -0.035], [l * 0.3, bas + h * 0.06, -0.035], 0.025, F, { section: [0.025, 0.006] });
}

/** Panneau Travaux : signal triangulaire sur chevalet pliant, lampe clignotante au coin (comme le dessin). */
function creerTravaux() {
  const cle = 'base:Panneau Travaux', g = new THREE.Group(), b = boiteBloc(cle), l = b[2] - b[0], h = l * 0.87, bas = 0.34;
  const mat = matDessin(cle, prims(cle), [b[0], b[3] - h, b[2], b[3]], { couleur2D: ROUGE });
  plaqueSignal(g, 'triangle', l, h, mat, 0, bas + h / 2, 0, { rails: false });
  chevalet(g, l, bas, h);
  lampe(g, -l * 0.37, bas - 0.13, 0.0);
  return patiner(g, { hauteur: 0.5, force: 0.4 });
}

/** TRI : signal pliant à 3 faces (toile tendue sur 3 tiges d'acier qui font aussi les pieds), poignée au sommet. */
function creerPliant() {
  const cle = 'base:TRI', g = new THREE.Group(), b = boiteBloc(cle), l = b[2] - b[0], h = b[3] - b[1];
  const mat = matDessin(cle, prims(cle), b, { couleur2D: ROUGE });
  const ri = l / (2 * Math.sqrt(3)), rc = l / Math.sqrt(3); // rayons inscrit et circonscrit de la base
  const hv = Math.sqrt(h * h - ri * ri), pied = 0.3, incl = Math.asin(ri / h);
  const toile = peinture('#e9e9e4', { rugosite: 0.7, vernis: 0 });
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3, f = groupe(g, 0, pied, 0, 'toile'); f.rotation.y = a;
    const p = groupe(f, 0, 0, ri); p.rotation.x = -incl; // la face pivote autour de son bord bas
    plaque(p, l, h, mat, 0, h / 2, 0.003).userData.plan = false;
    face(p, [[-l / 2, 0], [l / 2, 0], [0, h]], 0.004, toile, { z: 0, arrondi: 0 });
    // tige d'arête (commune à 2 faces) prolongée jusqu'au sol
    const ax = Math.sin(a + Math.PI / 3) * rc, az = Math.cos(a + Math.PI / 3) * rc, k = pied / hv;
    barre(g, [ax * (1 + k), 0.01, az * (1 + k)], [0, pied + hv + 0.02, 0], 0.012, MAT.galva, { rond: true, seg: 8 });
    boite(g, 0.05, 0.012, 0.05, MAT.caoutchouc, ax * (1 + k), 0.006, az * (1 + k), 0.004);
  }
  tube(g, [[-0.03, pied + hv, 0], [-0.04, pied + hv + 0.07, 0], [0.04, pied + hv + 0.07, 0], [0.03, pied + hv, 0]], 0.006, MAT.galva, { lisse: 0.3, seg: 6 });
  return patiner(g, { hauteur: 0.5, force: 0.4 });
}

/** Support à 3 lattes rouges et blanches (3 m), pied en acier ; avecSignal : signal Travaux et lampe accrochés (2e bloc). */
function creerLattes(cle, avecSignal) {
  const g = new THREE.Group(), b = boiteBloc(cle), H = 3.0;
  const R = peinture('#d63a3a', { rugosite: 0.35, vernis: 0.5, carte: texReflechissant(2, 6) }), B = peinture('#f4f4f0', { rugosite: 0.35, vernis: 0.5, carte: texReflechissant(2, 6) });
  const F = peinture('#6a7178', { rugosite: 0.5, vernis: 0.2, metal: 0.5, genre2D: 'metal' });
  // pied : cadre en fer plat, 3 fourreaux, 2 jambes de force vers l'arrière
  boite(g, 0.96, 0.012, 0.5, F, 0, 0.006, -0.15, 0.003);
  boite(g, 0.9, 0.05, 0.05, F, 0, 0.3, -0.045, 0.006);
  for (const [i, x] of [-0.31, 0, 0.31].entries()) {
    boite(g, 0.2, 0.2, 0.06, F, x, 0.11, 0, 0.008); // fourreau
    const dec = i === 1 ? 0.5 : 0; // la latte du milieu est décalée d'une bande
    for (let k = 0; k * 0.5 < H - 0.06; k++) {
      const y0 = 0.06 + k * 0.5, y1 = Math.min(H, y0 + 0.5), rouge = (k + (dec ? 1 : 0)) % 2 === 0;
      boite(g, 0.15, y1 - y0, 0.028, rouge ? R : B, x, (y0 + y1) / 2, 0, 0.004);
    }
    boite(g, 0.155, 0.02, 0.032, MAT.plastique, x, H + 0.008, 0, 0.004).userData.plan = false;
  }
  for (const s of [-1, 1]) barre(g, [s * 0.45, 0.012, -0.38], [s * 0.4, 1.25, -0.03], 0.035, F, { section: [0.035, 0.008] });
  boite(g, 0.9, 0.035, 0.012, F, 0, 1.25, -0.022, 0.003);
  if (avecSignal) {
    const l = b[2] - b[0], h = l * 0.876, yBas = (0.12 - b[1]) / (b[3] - b[1]) * 3.08; // place du triangle dans le dessin
    const mat = matDessin(cle, prims(cle).filter((p) => !/^#d63a3a$/i.test(p.k ?? '')), [b[0], b[3] - h, b[2], b[3]], { couleur2D: '#d31818' });
    plaqueSignal(g, 'triangle', l, h, mat, 0, Math.min(yBas, H - h + 0.08) + h / 2, 0.04, { rails: false });
    lampe(g, -l * 0.33, 1.42, 0.05);
  }
  return patiner(g, { hauteur: 0.6, force: 0.35 });
}

/** Panneau rectangulaire (tout le dessin du bloc) sur 2 poteaux et 2 pieds. haut : hauteur du haut du panneau. */
function surDeuxPoteaux(nom, primitives, { haut = 2.1, couleur2D = '#ffffff', ecart = 0.3, forme = 'carre' } = {}) {
  const g = new THREE.Group(), b = boitePrimitives(primitives), l = b[2] - b[0], h = b[3] - b[1], yc = haut - h / 2;
  const s = plaqueSignal(g, forme, l, h, matDessin(nom, primitives, b, { couleur2D }), 0, yc, 0);
  for (const sx of [-1, 1]) {
    const x = sx * l * ecart, p = piedCaoutchouc(g, x, Z_POTEAU - 0.1); p.rotation.y = Math.PI / 2; p.position.z = Z_POTEAU;
    poteau(g, x, Z_POTEAU, yc + s.userData.railHaut + 0.08);
    for (const k of ['railBas', 'railHaut']) collier(g, x, yc + s.userData[k], Z_POTEAU);
  }
  return g;
}

/** Balise de guidage : lame rouge et blanche (le dessin du bloc) sur un pied en caoutchouc, poignée découpée en haut. */
function creerBalise(cle) {
  const g = new THREE.Group(), b = boiteBloc(cle), l = b[2] - b[0], h = b[3] - b[1], bas = 0.14;
  const mat = matDessin(cle, prims(cle), b, { couleur2D: ROUGE });
  plaqueSignal(g, 'carre', l, h, mat, 0, bas + h / 2, 0.012, { rails: false });
  const dos = plaqueSignal(g, 'carre', l, h, mat, 0, bas + h / 2, -0.012, { rails: false }); dos.rotation.y = Math.PI; // lisible des 2 côtés
  piedCaoutchouc(g, 0, 0, { l: 0.75, p: 0.38 });
  boite(g, 0.1, 0.16, 0.02, peinture('#232427', { rugosite: 0.9, vernis: 0, genre2D: 'caoutchouc' }), 0, 0.17, 0, 0.01);
  return patiner(g, { hauteur: 0.5, force: 0.4 });
}

/** Extincteur à poudre de 6 kg sur son support de chantier, panneau « extincteur » (le dessin du bloc) au-dessus. */
function creerExtincteur() {
  const cle = 'base:Extincteur', g = surPoteau(cle, 'carre', { haut: 1.95, entier: true, couleur2D: '#c62828' });
  const R = peinture('#c8141b', { rugosite: 0.3, vernis: 0.7 });
  const e = groupe(g, 0.19, 0.11, 0.02, 'extincteur');
  boite(g, 0.26, 0.012, 0.22, MAT.galva, 0.17, 0.104, 0.0, 0.003); // tablette du support
  revolution(e, [[0, 0], [0.075, 0], [0.08, 0.012], [0.08, 0.4], [0.074, 0.44], [0.05, 0.475], [0.026, 0.49], [0.026, 0.52]], R, 'y', 0, 0, 0, 24);
  cylindre(e, 0.082, 0.012, MAT.plastique, 'y', 0, 0.008, 0, { seg: 24 }).userData.plan = false; // socle
  boite(e, 0.05, 0.05, 0.06, MAT.plastique, 0, 0.545, 0, 0.008); // tête de vanne
  boite(e, 0.03, 0.012, 0.15, R, 0, 0.585, 0.045, 0.004); // levier
  boite(e, 0.026, 0.012, 0.13, MAT.plastique, 0, 0.555, 0.06, 0.004).userData.plan = false; // poignée
  cylindre(e, 0.02, 0.012, MAT.chrome, 'x', -0.03, 0.545, 0, { seg: 12 }).userData.plan = false; // manomètre
  cylindre(e, 0.004, 0.03, peinture('#f2c400'), 'x', 0.03, 0.575, 0.02, { seg: 6 }).userData.plan = false; // goupille
  tube(e, [[0.025, 0.54, 0], [0.085, 0.5, 0.02], [0.098, 0.3, 0.03], [0.094, 0.14, 0.03]], 0.011, MAT.caoutchouc, { lisse: 0.4, seg: 8 }); // flexible
  cylindre(e, 0.016, 0.08, MAT.plastique, 'y', 0.094, 0.1, 0.03, { seg: 10 }).userData.plan = false; // tromblon
  plaque(e, 0.11, 0.2, peinture('#f4f1e4', { rugosite: 0.5, vernis: 0.2 }), 0, 0.24, 0.0808).userData.plan = false; // étiquette
  boite(g, 0.012, 0.03, 0.2, MAT.galva, 0.19, 0.42, -0.02, 0.003).userData.plan = false; // sangle de maintien
  tube(g, [[0.03, 0.42, Z_POTEAU], [0.19, 0.42, -0.07], [0.275, 0.42, 0.02], [0.19, 0.42, 0.105], [0.105, 0.42, 0.02], [0.19, 0.42, -0.07]], 0.006, MAT.caoutchouc, { lisse: 0.3, seg: 6 }).userData.plan = false;
  return patiner(g, { hauteur: 0.5, force: 0.35 });
}

/** Premiers secours : panneau (le dessin du bloc) sur poteau, coffret de premiers secours fixé dessous. */
function creerInfirmerie() {
  const cle = 'base:Infir', g = surPoteau(cle, 'carre', { haut: 2.05, entier: true, couleur2D: '#7cb518' });
  const c = groupe(g, 0, 1.0, Z_POTEAU + 0.1, 'coffret');
  const BL = peinture('#f2f3ef', { rugosite: 0.4, vernis: 0.4 }), V = peinture('#1e8f4e', { rugosite: 0.4, vernis: 0.4 });
  boite(c, 0.34, 0.26, 0.12, BL, 0, 0, 0, 0.02);
  boite(c, 0.345, 0.012, 0.125, MAT.plastiqueGris, 0, 0.02, 0, 0.004).userData.plan = false; // joint du couvercle
  boite(c, 0.11, 0.035, 0.006, V, 0, -0.05, 0.062, 0.002).userData.plan = false; boite(c, 0.035, 0.11, 0.006, V, 0, -0.05, 0.062, 0.002).userData.plan = false; // croix
  for (const s of [-1, 1]) boite(c, 0.04, 0.05, 0.014, MAT.plastiqueGris, s * 0.1, 0.03, 0.064, 0.004).userData.plan = false; // fermoirs
  tube(c, [[-0.06, 0.13, 0], [-0.05, 0.165, 0], [0.05, 0.165, 0], [0.06, 0.13, 0]], 0.008, MAT.plastiqueGris, { lisse: 0.3, seg: 6 }); // poignée
  collier(g, 0, 1.0, Z_POTEAU);
  return patiner(g, { hauteur: 0.5, force: 0.35 });
}

/** Point de rassemblement : panneau vert (le dessin du bloc, 80 cm) sur poteau au milieu d'une zone de 10 × 10 m marquée au sol (4 angles peints). */
function creerRassemblement() {
  const cle = 'base:Base Vie Rassemblement', g = new THREE.Group(), b = boiteBloc(cle), c = (b[2] - b[0]) / 2;
  const V = peinture('#2e8b57', { rugosite: 0.8, vernis: 0 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { // angles peints au sol
    boite(g, 1.6, 0.004, 0.15, V, sx * (c - 0.8), 0.002, sz * (c - 0.075), 0.001);
    boite(g, 0.15, 0.004, 1.6, V, sx * (c - 0.075), 0.002, sz * (c - 0.8), 0.001);
  }
  const l = 0.8, haut = 2.6, yc = haut - l / 2;
  const s = plaqueSignal(g, 'carre', l, l, matDessin(cle, prims(cle), b, { couleur2D: '#2e8b57', pxParM: 100 }), 0, yc, 0);
  piedCaoutchouc(g, 0, Z_POTEAU);
  poteau(g, 0, Z_POTEAU, yc + s.userData.railHaut + 0.08);
  for (const k of ['railBas', 'railHaut']) collier(g, 0, yc + s.userData[k], Z_POTEAU);
  return patiner(g, { hauteur: 0.5, force: 0.35 });
}

/** Flèche double : marquage au sol en résine verte (3 mm), tige et 2 pointes, comme le dessin. */
function creerFleche() {
  const g = new THREE.Group(), b = boiteBloc('base:Flèche Double'), l = (b[2] - b[0]) / 2, L = (b[3] - b[1]) / 2;
  const V = peinture('#3aa635', { rugosite: 0.85, vernis: 0 }), V2 = peinture('#2f8f2c', { rugosite: 0.85, vernis: 0 });
  const tete = 0.95, tige = 0.14;
  dessus(g, [[-tige, -L + tete], [tige, -L + tete], [tige, L - tete], [-tige, L - tete]], 0.003, V, { y: 0, arrondi: 0 });
  for (const s of [-1, 1]) {
    dessus(g, s > 0 ? [[-l, L - tete], [l, L - tete], [0, L]] : [[l, -L + tete], [-l, -L + tete], [0, -L]], 0.003, V2, { y: 0, arrondi: 0 });
    dessus(g, [[-tige, s * (L - tete - 0.25)], [tige, s * (L - tete - 0.25)], [tige, s * (L - tete - 0.2)], [-tige, s * (L - tete - 0.2)]].sort(() => 0), 0.0035, V2, { y: 0, arrondi: 0 });
  }
  return g;
}

/** Portique de gabarit : 2 mâts en treillis lestés par des blocs de béton, poutre en treillis, barre rouge et blanche pendue à des chaînes, 2 lampes. */
function creerPortique() {
  const g = new THREE.Group(), b = boiteBloc('base:Portique'), L = b[2] - b[0], H = 4.8, c = 0.4;
  const A = peinture('#b9bfc4', { rugosite: 0.4, vernis: 0.2, metal: 0.6, genre2D: 'metal' });
  const R = peinture('#d63a3a', { rugosite: 0.35, vernis: 0.5 }), B = peinture('#f4f4f0', { rugosite: 0.35, vernis: 0.5 });
  /** Treillis carré de côté c entre a et b (4 membrures, diagonales en zigzag sur les 4 faces). */
  const treillis = (a, bb, axe) => {
    const long = Math.hypot(bb[0] - a[0], bb[1] - a[1], bb[2] - a[2]), n = Math.max(2, Math.round(long / 0.55));
    const P = (t, u, v) => axe === 'y' ? [a[0] + u, a[1] + t * long, a[2] + v] : [a[0] + t * long, a[1] + u, a[2] + v];
    for (const u of [-c / 2, c / 2]) for (const v of [-c / 2, c / 2]) barre(g, P(0, u, v), P(1, u, v), 0.045, A, { rond: true, seg: 8 });
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, s = i % 2 ? 1 : -1;
      for (const k of [-c / 2, c / 2]) {
        barre(g, P(t0, s * c / 2, k), P(t1, -s * c / 2, k), 0.022, A, { rond: true, seg: 6 });
        barre(g, P(t0, k, s * c / 2), P(t1, k, -s * c / 2), 0.022, A, { rond: true, seg: 6 });
      }
    }
  };
  for (const s of [-1, 1]) {
    const x = s * (L / 2 - 0.45);
    boite(g, 0.9, 0.6, 0.75, MAT.beton, x, 0.3, 0, 0.03); // lest
    for (const t of [-1, 1]) tube(g, [[x + t * 0.2, 0.6, 0], [x + t * 0.2, 0.72, 0], [x + t * 0.08, 0.72, 0], [x + t * 0.08, 0.6, 0]], 0.012, MAT.acier, { lisse: 0.3, seg: 6 }).userData.plan = false; // anneaux de levage
    boite(g, 0.6, 0.02, 0.6, A, x, 0.61, 0, 0.004);
    treillis([x, 0.62, 0], [x, H, 0], 'y');
    barre(g, [x - s * 0.02, 0.62, 0.3], [x, 2.2, 0.2], 0.04, A, { rond: true, seg: 8 }); barre(g, [x - s * 0.02, 0.62, -0.3], [x, 2.2, -0.2], 0.04, A, { rond: true, seg: 8 });
  }
  treillis([-L / 2 + 0.05, H + c / 2, 0], [L / 2 - 0.05, H + c / 2, 0], 'x');
  // barre de gabarit pendue : tube rouge et blanc, 4 chaînes
  const lb = L - 2.2, yb = H - 0.55, n = 12;
  for (let i = 0; i < n; i++) cylindre(g, 0.05, lb / n, i % 2 ? B : R, 'x', -lb / 2 + (i + 0.5) * (lb / n), yb, 0, { seg: 14 });
  for (const x of [-lb / 2 + 0.3, -lb / 6, lb / 6, lb / 2 - 0.3]) cylindre(g, 0.007, H - c / 2 - yb + 0.2, MAT.acier, 'y', x, (H + yb) / 2 - 0.02, 0, { seg: 5 });
  for (const s of [-1, 1]) lampe(g, s * (lb / 2 - 0.6), H + c + 0.08, 0);
  return patiner(g, { hauteur: 0.8, force: 0.35 });
}

/** Panneau de déviation : la flèche orange du bloc (texte et sens de la pose) sur 2 poteaux. */
function creerDeviation({ pose } = {}) {
  const sym = panneauDeviation({ texte: pose?.texte ?? 'Lugano', sens: pose?.sens ?? 'droite' });
  return patiner(surDeuxPoteaux(`deviation|${pose?.texte}|${pose?.sens}`, sym.primitives, { haut: 1.7, couleur2D: '#f28c1a', ecart: 0.24, forme: sym.sens === 'gauche' || pose?.sens === 'gauche' ? 'flecheG' : (pose?.sens ?? 'droite') === 'droite' ? 'flecheD' : 'carre' }), { hauteur: 0.5, force: 0.35 });
}

const fini = (g) => patiner(g, { hauteur: 0.5, force: 0.35 });
const M_POTEAU = 'sur poteau galvanisé de 60 mm et pied de chantier en caoutchouc';
/** Un signal sur poteau : [nom du bloc, forme, couleur principale]. */
const SUR_POTEAU = [
  ['Signal Chaussée rétrécie', 'triangle', ROUGE], ['Signal Signaux lumineux', 'triangle', ROUGE],
  ['Signal Vitesse maximale 30', 'rond', ROUGE], ['Signal Vitesse maximale 50', 'rond', ROUGE], ['Signal Interdiction de dépasser', 'rond', ROUGE],
  ['Signal Circulation interdite', 'rond', ROUGE], ['Signal Accès interdit', 'rond', ROUGE],
  ['Signal Obstacle à contourner par la droite', 'rond', BLEU], ['Signal Obstacle à contourner par la gauche', 'rond', BLEU],
  ['Signal Priorité au trafic en sens inverse – flèche noire à gauche', 'rond', ROUGE], ['Signal Priorité au trafic en sens inverse – flèche noire à droite', 'rond', ROUGE],
  ['Signal Priorité sur le trafic en sens inverse – flèche blanche à gauche', 'carre', BLEU], ['Signal Priorité sur le trafic en sens inverse – flèche blanche à droite', 'carre', BLEU],
  ['Casque obligatoire', 'rond', BLEU, 2.05], ['Chaussures de sécurité obligatoires', 'rond', BLEU, 2.05],
];
const signal = (cle, machine, creer, plus = {}) => ({ plan2D: 'bloc', vue2D: 'face', cle, machine, creer, ...plus });

export const variantes = [
  ...SUR_POTEAU.slice(1).map(([nom, forme, k, haut = 2.1]) => signal(`base:${nom}`, `Signal ${forme === 'rond' ? 'rond' : forme === 'carre' ? 'carré' : 'triangulaire'} en aluminium ${M_POTEAU}`, () => fini(surPoteau(`base:${nom}`, forme, { couleur2D: k, haut })))),
  signal('base:2.50interdictiondeparquer', `Signal rond de 60 cm ${M_POTEAU}`, () => fini(surPoteau('base:2.50interdictiondeparquer', 'rond', { haut: 2.0, entier: true, couleur2D: BLEU })), { emprise: false }),
  signal('base:Panneau Travaux', 'Signal de travaux triangulaire sur chevalet pliant, avec lampe de chantier clignotante', creerTravaux),
  signal('base:TRI', 'Signal pliant à 3 faces (type Triopan) : toile sur 3 tiges d\'acier, poignée', creerPliant),
  signal('base:Tri Lattes', 'Support à 3 lattes rouges et blanches de 3 m, pied en acier', () => creerLattes('base:Tri Lattes', false)),
  signal('base:Tri lattes + travaux', 'Support à 3 lattes rouges et blanches de 3 m, avec signal de travaux et lampe', () => creerLattes('base:Tri lattes + travaux', true)),
  signal('base:Panneau Chantier interdit au public', 'Panneau « chantier interdit au public » sur 2 poteaux et pieds en caoutchouc', () => fini(surDeuxPoteaux('base:Panneau Chantier interdit au public', prims('base:Panneau Chantier interdit au public'), { haut: 2.15 }))),
  signal('base:Balise de guidage – bandes montant vers la droite', 'Balise de guidage rouge et blanche sur pied en caoutchouc', () => creerBalise('base:Balise de guidage – bandes montant vers la droite')),
  signal('base:Balise de guidage – bandes montant vers la gauche', 'Balise de guidage rouge et blanche sur pied en caoutchouc', () => creerBalise('base:Balise de guidage – bandes montant vers la gauche')),
  signal('base:Extincteur', 'Extincteur à poudre de 6 kg sur support de chantier, panneau au-dessus', creerExtincteur, { emprise: false }),
  signal('base:Infir', 'Panneau premiers secours sur poteau, coffret de premiers secours', creerInfirmerie, { emprise: false }),
  signal('dyn:deviation', 'Panneau de déviation (flèche orange, texte au choix) sur 2 poteaux et pieds en caoutchouc', creerDeviation, { emprise: false }),
  { plan2D: 'bloc', cle: 'base:Base Vie Rassemblement', machine: 'Point de rassemblement : panneau sur poteau au milieu d\'une zone de 10 × 10 m marquée au sol', creer: creerRassemblement },
  { plan2D: 'bloc', cle: 'base:Flèche Double', machine: 'Flèche double de circulation, marquage au sol en résine verte', creer: creerFleche },
  { plan2D: 'bloc', cle: 'base:Portique', machine: 'Portique de gabarit : 2 mâts en treillis lestés, poutre en treillis, barre rouge et blanche pendue', creer: creerPortique },
];

export default signal(`base:${SUR_POTEAU[0][0]}`, `Signal triangulaire en aluminium ${M_POTEAU}`, () => fini(surPoteau(`base:${SUR_POTEAU[0][0]}`, 'triangle', { couleur2D: ROUGE })));
