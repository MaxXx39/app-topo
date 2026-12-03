// Compacteur à pneus (bloc « Compact pneu », 1,86 × 4,30 m, avant vers +z). D'après le Bomag BW 18 RH (lien du 03.12) :
// 4 pneus lisses devant (directeurs) et 4 derrière (moteurs), décalés ; caisse basse galbée qui sert de lest et de
// réservoir d'eau, capot moteur galbé derrière, cabine vitrée, racleurs et arrosage des pneus, échelles, mains courantes.
// Refait le 03.12 au niveau des premiers modèles (la version « légère » a été refusée). Dimensions À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, profil, coque, sectionZ, tube, patiner } from '../formes.js';
import { roue, cabine, phareTravail, gyrophare, mainCourante, retroviseur, feuArriere } from '../pieces.js';
import { echelle } from './commun-lot-a.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), N = MAT.chassis;
  const R = 0.5, W = 0.4, ZE = 1.42, PL = 1.5; // pneu : rayon, largeur ; essieux à ± ZE ; plancher du poste

  for (const s of [1, -1]) { // ------------------------------------------------ trains de 4 pneus lisses
    const t = groupe(g, 0, 0, s * ZE, s > 0 ? 'train-avant' : 'train-arriere');
    const dx = s > 0 ? 0 : 0.0; // même voie devant et derrière (les pneus arrière couvrent les joints : décalage de 1/2 pneu)
    for (let i = 0; i < 4; i++) roue(t, R, W, (i - 1.5) * 0.46 + (s > 0 ? 0 : 0) + dx, 0, { cote: i < 2 ? -1 : 1, sculpture: 'lisse', jante: 'tole' });
    cylindre(t, 0.09, 1.7, N, 'x', 0, R, 0, { seg: 12 }); // essieu
    for (const c of [-1, 1]) boite(t, 0.06, 0.6, 0.2, N, c * 0.46, R + 0.3, 0, 0.02).userData.plan = false; // supports oscillants
    for (const k of [-1, 1]) { // racleurs en brosse devant et derrière, rampe d'arrosage
      boite(t, 1.78, 0.03, 0.08, MAT.caoutchouc, 0, R + 0.34, k * (R - 0.1), 0.004).rotation.x = k * 0.9;
      boite(t, 1.78, 0.03, 0.03, N, 0, R + 0.4, k * (R - 0.05), 0.004);
    }
    tube(t, [[-0.86, R + 0.52, s * 0.3], [0.86, R + 0.52, s * 0.3]], 0.012, MAT.galva);
    for (let i = 0; i < 4; i++) cylindre(t, 0.014, 0.04, MAT.plastique, 'y', (i - 1.5) * 0.46, R + 0.495, s * 0.3, { seg: 6 }).userData.plan = false;
  }

  // ---------------------------------------------------------------- caisse-lest : ventre bas entre les essieux, épaules au-dessus des pneus
  const ch = groupe(g, 0, 0, 0, 'caisse');
  profil(ch, [[-0.8, 0.52], [-0.66, 0.34], [0.66, 0.34], [0.8, 0.52], [0.86, 1.1], [-0.86, 1.1]], 1.7, N, { arrondi: 0.05 }); // ventre (noir)
  coque(ch, [sectionZ(2.14, 0, 1.28, 1.5, 0.3, 0.12), sectionZ(2.0, 0, 1.3, 1.8, 0.42, 0.14), sectionZ(0.9, 0, 1.3, 1.84, 0.46, 0.1), sectionZ(-0.9, 0, 1.3, 1.84, 0.46, 0.1), sectionZ(-2.0, 0, 1.3, 1.8, 0.42, 0.14), sectionZ(-2.14, 0, 1.28, 1.5, 0.3, 0.12)], J); // ceinture
  for (const s of [-1, 1]) { boite(ch, 0.012, 0.1, 4.0, N, s * 0.925, 1.14, 0, 0.002).userData.plan = false; echelle(ch, s * 0.96, 0.4, 0.1, 1.1, { l: 0.42, n: 4, axe: 'z' }); boite(ch, 0.05, 0.5, 1.0, JF, s * 0.86, 0.8, 0, 0.02); }
  boite(ch, 1.3, 0.1, 0.06, N, 0, 1.2, 2.16, 0.02).userData.plan = false; boite(ch, 0.3, 0.14, 0.1, N, 0, 0.9, -2.16, 0.02); // pare-chocs, crochet

  // ---------------------------------------------------------------- avant : réservoir d'eau galbé, bas, qui plonge
  const eau = groupe(g, 0, 0, 0, 'reservoir');
  coque(eau, [sectionZ(2.1, 0, 1.6, 1.3, 0.24, 0.1), sectionZ(1.85, 0, 1.68, 1.6, 0.4, 0.14), sectionZ(1.3, 0, 1.76, 1.7, 0.56, 0.14), sectionZ(0.8, 0, 1.8, 1.7, 0.64, 0.1)], J);
  cylindre(eau, 0.09, 0.05, N, 'y', -0.45, 2.08, 1.3, { seg: 16 });
  for (const s of [-1, 1]) phareTravail(eau, s * 0.5, 1.62, 2.1, [0, 0, 1], 0.08);

  // ---------------------------------------------------------------- arrière : capot moteur galbé
  const capot = groupe(g, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(-0.8, 0, 1.98, 1.7, 1.0, 0.1), sectionZ(-1.5, 0, 1.96, 1.7, 0.96, 0.12), sectionZ(-1.95, 0, 1.86, 1.6, 0.76, 0.16), sectionZ(-2.12, 0, 1.76, 1.4, 0.5, 0.18)], J);
  for (const s of [-1, 1]) boite(capot, 0.016, 0.46, 0.9, grilleFentes(couleur, 9), s * 0.852, 2.02, -1.3, 0.004);
  boite(capot, 1.0, 0.3, 0.016, grilleFentes('#22262b', 7), 0, 1.84, -2.125, 0.004);
  cylindre(capot, 0.05, 0.55, MAT.acierSombre, 'y', 0.55, 2.7, -1.2, { seg: 14 }); cylindre(capot, 0.062, 0.12, MAT.acierSombre, 'y', 0.55, 2.5, -1.2, { seg: 14 });
  for (const s of [-1, 1]) feuArriere(capot, s * 0.6, 1.6, -2.13, 0.2, 0.08);
  mainCourante(capot, [[-0.7, 2.46, -0.9], [-0.7, 2.6, -1.0], [-0.7, 2.6, -1.7], [-0.7, 2.42, -1.8]]);

  // ---------------------------------------------------------------- cabine ROPS vitrée
  boite(g, 1.72, 0.08, 1.7, N, 0, PL, 0, 0.02).userData.piece = 'plancher';
  cabine(g, { largeur: 1.5, mat: J, allege: 1.95, montant: 0.065,
    cote: [[-0.78, PL + 0.04], [0.78, PL + 0.04], [0.82, 2.2], [0.68, 3.14], [0.58, 3.22], [-0.68, 3.22], [-0.78, 3.14]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: -0.15, siegeY: PL + 0.08 });
  boite(g, 1.64, 0.07, 1.52, N, 0, 3.24, -0.05, 0.03).userData.piece = 'toit';
  for (const s of [-1, 1]) {
    phareTravail(g, s * 0.55, 3.31, 0.62, [0, -0.25, 1], 0.09); phareTravail(g, s * 0.55, 3.31, -0.7, [0, -0.25, -1], 0.09);
    retroviseur(g, s * 0.77, 2.7, 0.72, s, { portee: 0.22 });
    mainCourante(g, [[s * 0.8, 1.7, 0.86], [s * 0.8, 2.5, 0.86]], { mat: N });
  }
  gyrophare(g, 0.4, 3.28, -0.5);
  return patiner(g, { hauteur: 1.3, force: 0.45 });
}

export default { plan2D: 'bloc', cle: 'base:Compact pneu', machine: 'Compacteur à pneus (type Bomag BW 18 RH), aux dimensions de ton bloc', creer };
