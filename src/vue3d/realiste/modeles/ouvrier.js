// Ouvriers de chantier (4 blocs de Sécurité : ouvrier et signaleur à la raquette, chacun vu de dessus et en silhouette).
// Modèle réaliste d'une personne debout de 1,80 m : chaussures de sécurité, pantalon de travail bleu foncé à bandes
// réfléchissantes, gilet de signalisation orange à bandes (2 ceintures, 2 bretelles), manches bleues, gants, casque jaune
// à visière et nervure. Le signaleur lève le bras gauche (à droite du dessin) et tient une raquette « accès interdit »
// lisible des deux côtés. Regard vers +z. Tailles courantes, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { groupe, boite, cylindre, sphere, coque as coqueBrute, sectionY, revolution, patiner } from '../formes.js';
import { branche, texReflechissant } from './commun-lot-f.js';

/** Coque dont les tranches sont données de bas en haut (retournées pour que la peau regarde vers le dehors). */
const coque = (parent, sections, mat) => coqueBrute(parent, [...sections].reverse(), mat);

/** Personne debout. raquette : bras levé avec la raquette de signaleur. */
function creerOuvrier({ raquette = false } = {}) {
  const g = new THREE.Group();
  const PEAU = peinture('#d9a47c', { rugosite: 0.6, vernis: 0.1 }), BLEU = peinture('#27364a', { rugosite: 0.8, vernis: 0 });
  const ORANGE = peinture('#f2601a', { rugosite: 0.7, vernis: 0.05 }), GRIS = peinture('#e6e8e3', { rugosite: 0.3, vernis: 0.5, carte: texReflechissant(4, 1) });
  const JAUNE = peinture('#f2c21a', { rugosite: 0.35, vernis: 0.6 }), CUIR = peinture('#2a2420', { rugosite: 0.7, vernis: 0.15 }), GANT = peinture('#3c4a66', { rugosite: 0.8, vernis: 0 });
  const S = (y, x, z, l, p) => sectionY(y, x, z, l * 1.04, p * 1.06, Math.min(l, p) * 0.48, 4);
  /** Bande réfléchissante qui fait le tour d'un membre ou du torse : anneau ovale l × p, haut de h, centre (x, y, z). */
  const anneau = (parent, x, y, z, l, p, h = 0.05) => { const m = cylindre(parent, 0.5, h, GRIS, 'y', x, y, z, { seg: 24, ouvert: true }); m.scale.set(l * 1.1, 1, p * 1.14); m.userData.plan = false; return m; };

  // ---------------------------------------------------------------- jambes, chaussures
  for (const s of [-1, 1]) {
    const x = s * 0.105, j = groupe(g, 0, 0, 0, 'jambe');
    coque(j, [S(0.1, x, 0, 0.125, 0.14), S(0.3, x, -0.005, 0.13, 0.145), S(0.5, x, 0.01, 0.135, 0.15), S(0.72, x * 0.98, 0, 0.165, 0.175), S(0.9, x * 0.95, -0.005, 0.19, 0.2)], BLEU);
    for (const y of [0.26, 0.36]) anneau(j, x, y, 0, 0.14, 0.156); // bandes réfléchissantes
    boite(j, 0.06, 0.1, 0.012, BLEU, x + s * 0.085, 0.62, 0.0, 0.004).userData.plan = false; // poche de cuisse
    // chaussure de sécurité : tige, bout renforcé, semelle
    coque(j, [S(0.035, x, 0.045, 0.115, 0.29), S(0.08, x, 0.04, 0.11, 0.27), S(0.115, x, 0.0, 0.115, 0.15), S(0.15, x, -0.005, 0.12, 0.14)], CUIR);
    boite(j, 0.12, 0.035, 0.3, MAT.caoutchouc, x, 0.0175, 0.045, 0.012);
  }
  // ---------------------------------------------------------------- bassin, torse (gilet), cou
  coque(g, [S(0.86, 0, 0, 0.36, 0.215), S(0.95, 0, 0, 0.37, 0.22), S(1.02, 0, 0, 0.36, 0.215)], BLEU);
  boite(g, 0.375, 0.04, 0.225, CUIR, 0, 1.01, 0, 0.012).userData.plan = false; // ceinture
  const torse = [S(1.0, 0, 0, 0.375, 0.235), S(1.12, 0, 0.005, 0.385, 0.245), S(1.3, 0, 0.01, 0.42, 0.26), S(1.42, 0, 0.005, 0.44, 0.25), S(1.5, 0, 0, 0.4, 0.2), S(1.535, 0, 0, 0.2, 0.15)];
  coque(g, torse, ORANGE);
  for (const [y, l, p] of [[1.1, 0.392, 0.252], [1.22, 0.412, 0.262]]) anneau(g, 0, y, 0.007, l, p); // 2 ceintures réfléchissantes
  for (const s of [-1, 1]) { // bretelles réfléchissantes devant et derrière
    for (const sz of [-1, 1]) { const b = boite(g, 0.05, 0.27, 0.008, GRIS, s * 0.1, 1.375, sz * 0.128 + 0.008, 0.002); b.rotation.x = sz * 0.12; b.userData.plan = false; }
  }
  cylindre(g, 0.055, 0.09, PEAU, 'y', 0, 1.565, 0, { seg: 14 });
  // ---------------------------------------------------------------- tête, casque
  const tete = groupe(g, 0, 1.69, 0.01, 'tete');
  sphere(tete, 0.1, PEAU, 0, 0, 0, { ex: 0.9, ey: 1.12, ez: 1.0, seg: 22 });
  sphere(tete, 0.018, PEAU, 0, -0.01, 0.098, { ey: 1.4, seg: 8 }).userData.plan = false; // nez
  for (const s of [-1, 1]) {
    sphere(tete, 0.022, PEAU, s * 0.09, 0, -0.005, { ex: 0.4, ey: 1.3, seg: 8 }).userData.plan = false; // oreilles
    sphere(tete, 0.01, MAT.ombre, s * 0.034, 0.018, 0.088, { seg: 8 }).userData.plan = false; // yeux
    boite(tete, 0.03, 0.006, 0.006, peinture('#5b4636'), s * 0.034, 0.038, 0.09, 0.002).userData.plan = false; // sourcils
  }
  boite(tete, 0.045, 0.007, 0.006, peinture('#a9675a'), 0, -0.05, 0.088, 0.003).userData.plan = false; // bouche
  const casque = groupe(g, 0, 1.745, 0.005, 'casque');
  revolution(casque, [[0.118, 0], [0.118, 0.03], [0.108, 0.075], [0.08, 0.108], [0.04, 0.125], [0, 0.13]], JAUNE, 'y', 0, 0, 0, 28);
  revolution(casque, [[0.118, 0.0], [0.132, -0.002], [0.134, 0.008], [0.118, 0.014]], JAUNE, 'y', 0, 0, 0, 28); // bord
  boite(casque, 0.2, 0.012, 0.08, JAUNE, 0, 0.004, 0.13, 0.006); // visière
  boite(casque, 0.03, 0.02, 0.2, JAUNE, 0, 0.118, 0, 0.009).userData.plan = false; // nervure
  for (const s of [-1, 1]) boite(casque, 0.012, 0.03, 0.06, MAT.plastiqueGris, s * 0.12, 0.02, 0, 0.004).userData.plan = false; // fentes d'accessoires

  // ---------------------------------------------------------------- bras : épaule, coude, poignet, gant
  const bras = (s, coude, main) => {
    const ep = [s * 0.225, 1.455, 0];
    sphere(g, 0.07, ORANGE, ...ep, { seg: 14 });
    branche(g, ep, coude, 0.062, 0.05, BLEU, 12);
    sphere(g, 0.05, BLEU, ...coude, { seg: 12 });
    branche(g, coude, main, 0.05, 0.038, BLEU, 12);
    const d = new THREE.Vector3(main[0] - coude[0], main[1] - coude[1], main[2] - coude[2]).normalize();
    sphere(g, 0.046, GANT, main[0] + d.x * 0.05, main[1] + d.y * 0.05, main[2] + d.z * 0.05, { ex: 0.85, ey: 1.25, ez: 0.7, seg: 12 });
    return [main[0] + d.x * 0.06, main[1] + d.y * 0.06, main[2] + d.z * 0.06];
  };
  bras(-1, [-0.275, 1.17, -0.01], [-0.285, 0.92, 0.04]);
  if (!raquette) bras(1, [0.275, 1.17, -0.01], [0.285, 0.92, 0.04]);
  else {
    const m = bras(1, [0.4, 1.5, 0.02], [0.47, 1.76, 0.05]);
    // raquette : manche, disque rouge à bord blanc et barre blanche (accès interdit), des deux côtés
    const R = peinture('#d42b2b', { rugosite: 0.3, vernis: 0.6 }), BL = peinture('#f6f6f2', { rugosite: 0.3, vernis: 0.6 });
    const yd = 2.3, xd = m[0] + 0.03;
    branche(g, [m[0], m[1] - 0.09, m[2]], [xd, yd - 0.2, m[2]], 0.016, 0.016, MAT.plastique, 10);
    cylindre(g, 0.2, 0.012, BL, 'z', xd, yd, m[2], { seg: 36 });
    for (const sz of [-1, 1]) {
      cylindre(g, 0.185, 0.004, R, 'z', xd, yd, m[2] + sz * 0.007, { seg: 36 }).userData.plan = false;
      boite(g, 0.26, 0.06, 0.003, BL, xd, yd, m[2] + sz * 0.01, 0.002).userData.plan = false;
    }
  }
  return patiner(g, { hauteur: 0.4, force: 0.3 });
}

const O = 'Ouvrier de 1,80 m : casque, gilet de signalisation à bandes réfléchissantes, chaussures de sécurité';
const SIG = 'Signaleur de 1,80 m, bras levé avec la raquette « accès interdit », casque et gilet de signalisation';
export const variantes = [
  { plan2D: 'bloc', cle: 'base:Ouvrier à la raquette (vue de dessus)', machine: SIG, creer: () => creerOuvrier({ raquette: true }) },
  { plan2D: 'bloc', vue2D: 'face', cle: 'base:Ouvrier (silhouette)', machine: O, creer: () => creerOuvrier() },
  { plan2D: 'bloc', vue2D: 'face', cle: 'base:Signaleur à la raquette (silhouette)', machine: SIG, creer: () => creerOuvrier({ raquette: true }) },
];
export default { plan2D: 'bloc', cle: 'base:Ouvrier (vue de dessus)', machine: O, creer: () => creerOuvrier() };
