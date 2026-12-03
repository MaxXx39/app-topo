// Compacteur monocylindre de terrassement (bloc « Compacteur monocylindre (terrassement) », 2,30 × 5,90 m, avant vers +z).
// D'après un rouleau de 12 à 13 t courant (type Hamm 3412 / Bomag BW 213) : grosse bille lisse devant dans son cadre,
// articulation centrale, deux gros pneus de tracteur derrière, capot moteur galbé plongeant, cabine vitrée au-dessus de
// l'articulation, racleurs, échelles, mains courantes, garde-boue. Dimensions de ton bloc, hauteur ~3,0 m, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, profil, coque, sectionZ, revolution, patiner } from '../formes.js';
import { roue, verin, cabine, phareTravail, gyrophare, mainCourante, retroviseur, feuArriere, axe } from '../pieces.js';
import { echelle, gardeBoue } from './commun-lot-a.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), N = MAT.chassis, G = MAT.grisEngin;
  const R = 0.76, L = 2.12, ZB = 1.78; // bille : rayon, largeur, position
  const RR = 0.8, ZR = -1.55, PL = 1.5; // roues arrière : rayon, position ; plancher de la cabine

  // ---------------------------------------------------------------- bille lisse et son cadre (demi-châssis avant)
  const av = groupe(g, 0, 0, 0, 'avant');
  const bille = groupe(av, 0, 0, ZB, 'bille');
  revolution(bille, [[0, -L / 2 + 0.1], [R - 0.3, -L / 2 + 0.1], [R - 0.06, -L / 2 + 0.03], [R - 0.035, -L / 2], [R, -L / 2 + 0.02], [R, L / 2 - 0.02], [R - 0.035, L / 2], [R - 0.06, L / 2 - 0.03], [R - 0.3, L / 2 - 0.1], [0, L / 2 - 0.1]], MAT.acier, 'x', 0, R, 0, 56);
  for (const c of [-1, 1]) { // moyeux : moteur d'avancement d'un côté, moteur de vibration de l'autre, sur silentblocs
    cylindre(bille, 0.3, 0.08, N, 'x', c * (L / 2 - 0.07), R, 0, { seg: 24 });
    cylindre(bille, 0.17, 0.1, G, 'x', c * (L / 2 - 0.02), R, 0, { seg: 20 });
    for (let i = 0; i < 6; i++) cylindre(bille, 0.05, 0.05, MAT.caoutchouc, 'x', c * (L / 2 - 0.04), R + Math.sin(i * 1.047) * 0.23, Math.cos(i * 1.047) * 0.23, { seg: 10 }).userData.plan = false;
  }
  for (const c of [-1, 1]) { // longerons du cadre, plus hauts au droit du moyeu
    profil(av, [[0.62, 0.62], [0.62, 1.08], [1.1, 1.14], [ZB - 0.3, 1.2], [ZB + 0.3, 1.2], [2.6, 1.12], [2.92, 1.02], [2.92, 0.72], [2.6, 0.62], [ZB + 0.34, 0.52], [ZB - 0.34, 0.52], [1.1, 0.62]], 0.075, J, { x: c * (L / 2 + 0.05), arrondi: 0.03 }).userData.piece = 'cadre';
    cylindre(av, 0.2, 0.03, N, 'x', c * (L / 2 + 0.1), R, ZB, { seg: 20 });
    for (let i = 0; i < 6; i++) cylindre(av, 0.018, 0.02, MAT.acier, 'x', c * (L / 2 + 0.12), R + Math.sin(i * 1.047) * 0.15, ZB + Math.cos(i * 1.047) * 0.15, { seg: 6 }).userData.plan = false;
  }
  boite(av, L + 0.25, 0.4, 0.2, J, 0, 0.87, 2.83, 0.05); // traverse avant (pare-chocs)
  boite(av, L + 0.25, 0.5, 0.22, J, 0, 0.85, 0.72, 0.05); // traverse arrière du cadre
  boite(av, 0.5, 0.05, 0.03, N, 0, 0.95, 2.94, 0.01).userData.plan = false; // anneau de remorquage
  for (const s of [-1, 1]) phareTravail(av, s * 0.8, 1.14, 2.86, [0, -0.1, 1], 0.09);
  for (const k of [-1, 1]) { // racleurs devant et derrière la bille
    boite(av, L - 0.06, 0.014, 0.12, MAT.acierSombre, 0, R + 0.08, ZB + k * (R + 0.03), 0.003).rotation.x = k * 1.25;
    boite(av, L + 0.1, 0.05, 0.05, N, 0, R + 0.16, ZB + k * (R + 0.1), 0.006);
  }
  // col du cadre vers l'articulation
  profil(av, [[0.2, 0.7], [0.2, 1.1], [0.66, 1.1], [0.66, 0.6], [0.4, 0.6]], 0.7, J, { arrondi: 0.04 });

  // ---------------------------------------------------------------- articulation centrale et vérins de direction
  const art = groupe(g, 0, 0, 0.12, 'articulation');
  cylindre(art, 0.12, 0.66, MAT.acierSombre, 'y', 0, 0.9, 0, { seg: 18 });
  for (const y of [0.62, 1.16]) boite(art, 0.5, 0.07, 0.5, N, 0, y, 0, 0.03);
  for (const s of [-1, 1]) verin(art, [s * 0.42, 0.78, 0.5], [s * 0.42, 0.78, -0.55], 0.045, N, { part: 0.6 });

  // ---------------------------------------------------------------- demi-châssis arrière : caisson, pont, roues, garde-boue
  const ar = groupe(g, 0, 0, 0, 'arriere');
  profil(ar, [[-0.02, 0.6], [-0.02, PL], [-2.7, PL - 0.1], [-2.93, 1.2], [-2.93, 0.72], [-2.6, 0.55], [-0.3, 0.5]], 1.02, N, { arrondi: 0.05 });
  cylindre(ar, 0.17, 1.2, N, 'x', 0, RR, ZR, { seg: 16 }).userData.plan = false; // pont
  for (const s of [-1, 1]) {
    roue(ar, RR, 0.58, s * 0.86, ZR, { cote: s, sculpture: 'tracteur', jante: 'creuse', couleurJante: JF, y: RR + 0.02 });
    gardeBoue(ar, s * 0.86, ZR, RR + 0.12, 28, 152, 0.6, J, { y: RR });
    boite(ar, 0.6, 0.05, 0.5, J, s * 0.86, RR * 2 + 0.105, ZR, 0.02); // dessus plat du garde-boue
  }
  boite(ar, 2.1, 0.28, 0.16, N, 0, 0.9, -2.9, 0.05); // pare-chocs arrière (lest)
  for (const s of [-1, 1]) feuArriere(ar, s * 0.8, 1.14, -2.92, 0.22, 0.09);

  // ---------------------------------------------------------------- capot moteur galbé, plongeant vers l'arrière
  const capot = groupe(g, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(-0.86, 0, 1.98, 1.06, 1.0, 0.1), sectionZ(-1.6, 0, 1.94, 1.06, 0.94, 0.12), sectionZ(-2.4, 0, 1.78, 1.04, 0.66, 0.16), sectionZ(-2.86, 0, 1.6, 0.96, 0.36, 0.14)], J);
  for (const s of [-1, 1]) boite(capot, 0.016, 0.5, 1.1, grilleFentes(couleur, 10), s * 0.532, 1.95, -1.55, 0.004);
  boite(capot, 0.74, 0.26, 0.016, grilleFentes('#22262b', 6), 0, 1.6, -2.865, 0.004); // grille de radiateur
  cylindre(capot, 0.055, 0.6, MAT.acierSombre, 'y', 0.34, 2.72, -1.05, { seg: 14 }); cylindre(capot, 0.07, 0.16, MAT.acierSombre, 'y', 0.34, 2.5, -1.05, { seg: 14 }); // échappement
  cylindre(capot, 0.09, 0.22, MAT.plastique, 'y', -0.32, 2.56, -1.1, { seg: 14 }); // préfiltre à air
  mainCourante(capot, [[-0.46, 2.42, -1.0], [-0.46, 2.56, -1.1], [-0.46, 2.5, -2.0], [-0.46, 2.3, -2.1]]);

  // ---------------------------------------------------------------- cabine ROPS vitrée, accès par les deux côtés
  boite(g, 1.5, 0.1, 1.2, N, 0, PL, -0.26, 0.02); // plancher
  cabine(g, { largeur: 1.4, mat: J, allege: 1.95, montant: 0.07,
    cote: [[-0.84, PL + 0.05], [0.32, PL + 0.05], [0.4, 2.1], [0.24, 2.94], [0.14, 3.02], [-0.76, 3.02], [-0.84, 2.94]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: -0.42, siegeY: PL + 0.1 });
  boite(g, 1.54, 0.07, 1.34, N, 0, 3.04, -0.3, 0.03).userData.piece = 'toit';
  for (const s of [-1, 1]) {
    echelle(g, s * 0.82, 0.5, -0.22, PL - 0.5, { l: 0.42, n: 3, axe: 'z' });
    mainCourante(g, [[s * 0.75, PL + 0.1, 0.36], [s * 0.75, 2.4, 0.36]], { mat: N });
    phareTravail(g, s * 0.5, 3.11, 0.26, [0, -0.25, 1], 0.09); phareTravail(g, s * 0.5, 3.11, -0.86, [0, -0.25, -1], 0.09);
    retroviseur(g, s * 0.72, 2.5, 0.3, s, { portee: 0.3 });
    axe(g, s * 0.5, PL - 0.2, -0.3, 0.1, 0.02);
  }
  gyrophare(g, 0.4, 3.08, -0.7);
  return patiner(g, { hauteur: 1.4, force: 0.5 });
}

export default { plan2D: 'bloc', cle: 'base:Compacteur monocylindre (terrassement)', machine: 'Compacteur monocylindre de terrassement de 12 à 13 t (type Hamm 3412 / Bomag BW 213), aux dimensions de ton bloc', creer };
