// Compacteur tandem (bloc « Compact Tandem », 1,86 × 4,30 m, avant vers +z). D'après le Bomag BW 154 AP (lien du 03.12) :
// deux billes lisses de 1,50 m tenues chacune par une fourche pivotante, châssis d'une pièce, cabine vitrée au milieu,
// capot moteur galbé derrière, réservoir d'eau galbé devant, rampes d'arrosage, racleurs, échelles, mains courantes.
// Refait le 03.12 au niveau des premiers modèles (la version « légère » a été refusée). Dimensions À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, profil, coque, sectionZ, tube, revolution, patiner } from '../formes.js';
import { roue, cabine, phareTravail, gyrophare, mainCourante, retroviseur, feuArriere, axe } from '../pieces.js';
import { echelle } from './commun-lot-a.js';

function creer({ couleur = COULEUR_PERRIN, mixte = false } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), N = MAT.chassis, G = MAT.grisEngin;
  const R = 0.6, L = 1.5, ZB = 1.47, PL = 1.3; // bille : rayon, largeur, position ; plancher du poste

  for (const s of [-1, 1]) { // ------------------------------------------------ billes, fourches, racleurs, arrosage
    const b = groupe(g, 0, 0, s * ZB, s > 0 ? 'bille-avant' : 'bille-arriere');
    if (mixte && s < 0) { // compacteur mixte : 4 pneus lisses à la place de la bille arrière
      for (const x of [-0.57, -0.19, 0.19, 0.57]) roue(b, R, 0.34, x, 0, { sculpture: 'lisse', jante: 'tole' });
      cylindre(b, 0.09, L, N, 'x', 0, R, 0, { seg: 14 }).userData.plan = false; // essieu
    } else revolution(b, [[0, -L / 2 + 0.06], [R - 0.2, -L / 2 + 0.06], [R - 0.05, -L / 2 + 0.02], [R - 0.03, -L / 2], [R, -L / 2 + 0.015], [R, L / 2 - 0.015], [R - 0.03, L / 2], [R - 0.05, L / 2 - 0.02], [R - 0.2, L / 2 - 0.06], [0, L / 2 - 0.06]], MAT.acier, 'x', 0, R, 0, 48);
    for (const c of [-1, 1]) {
      cylindre(b, 0.2, 0.1, N, 'x', c * (L / 2 - 0.0), R, 0, { seg: 20 }); // moyeu (moteur de vibration)
      cylindre(b, 0.11, 0.06, G, 'x', c * (L / 2 + 0.07), R, 0, { seg: 16 });
      profil(b, [[-0.26, 1.34], [0.26, 1.34], [0.2, 0.9], [0.14, 0.5], [0.0, 0.42], [-0.14, 0.5], [-0.2, 0.9]], 0.07, J, { x: c * (L / 2 + 0.085), arrondi: 0.03 }).userData.piece = 'fourche';
      for (let i = 0; i < 5; i++) cylindre(b, 0.016, 0.02, MAT.acier, 'x', c * (L / 2 + 0.125), R + Math.sin(i * 1.257) * 0.14, Math.cos(i * 1.257) * 0.14, { seg: 6 }).userData.plan = false; // boulons
    }
    boite(b, L + 0.24, 0.14, 0.5, J, 0, 1.36, 0, 0.04); // traverse de la fourche
    cylindre(b, 0.2, 0.1, N, 'y', 0, 1.46, 0, { seg: 24 }); // couronne du pivot
    for (const k of [-1, 1]) { // racleurs devant et derrière la bille
      boite(b, L - 0.04, 0.012, 0.09, MAT.caoutchouc, 0, R + 0.3, k * (R - 0.06), 0.003).rotation.x = k * 0.9;
      boite(b, L - 0.04, 0.03, 0.03, N, 0, R + 0.36, k * (R - 0.02), 0.004);
    }
    tube(b, [[-L / 2 + 0.05, R + 0.5, s * 0.46], [L / 2 - 0.05, R + 0.5, s * 0.46]], 0.012, MAT.galva); // rampe d'arrosage
    for (let i = 0; i < 6; i++) cylindre(b, 0.014, 0.04, MAT.plastique, 'y', -0.6 + i * 0.24, R + 0.475, s * 0.46, { seg: 6 }).userData.plan = false;
  }

  const ch = groupe(g, 0, 0, 0, 'chassis'); // ------------------------------------ châssis central (entre les billes)
  profil(ch, [[-0.72, 0.5], [-0.6, 0.34], [0.6, 0.34], [0.72, 0.5], [0.8, PL], [-0.8, PL]], 1.3, N, { arrondi: 0.04 });
  boite(ch, 1.46, 0.1, 1.9, N, 0, PL + 0.02, 0, 0.02); // plancher
  for (const s of [-1, 1]) { boite(ch, 0.05, 0.5, 1.1, JF, s * 0.66, 0.85, 0, 0.02); echelle(ch, s * 0.8, 0.42, 0.05, 0.84, { l: 0.4, n: 3, axe: 'z' }); }
  boite(ch, 0.9, 0.36, 3.3, N, 0, 1.5, 0, 0.04).userData.plan = false; // poutre qui porte les deux pivots

  // ---------------------------------------------------------------- capot moteur (arrière), galbé
  const capot = groupe(g, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(-0.78, 0, 1.92, 1.44, 0.9, 0.1), sectionZ(-1.5, 0, 1.9, 1.44, 0.86, 0.12), sectionZ(-1.95, 0, 1.82, 1.38, 0.7, 0.16), sectionZ(-2.12, 0, 1.74, 1.2, 0.5, 0.18)], J);
  for (const s of [-1, 1]) { boite(capot, 0.016, 0.42, 0.85, grilleFentes(couleur, 9), s * 0.722, 1.95, -1.3, 0.004); boite(capot, 0.02, 0.1, 1.3, N, s * 0.722, 1.56, -1.4, 0.004).userData.plan = false; }
  boite(capot, 0.9, 0.3, 0.016, grilleFentes('#22262b', 7), 0, 1.78, -2.125, 0.004); // grille arrière
  cylindre(capot, 0.05, 0.5, MAT.acierSombre, 'y', 0.5, 2.6, -1.2, { seg: 14 }); cylindre(capot, 0.062, 0.12, MAT.acierSombre, 'y', 0.5, 2.42, -1.2, { seg: 14 }); // échappement
  for (const s of [-1, 1]) feuArriere(capot, s * 0.5, 1.56, -2.13, 0.2, 0.08);
  mainCourante(capot, [[-0.6, 2.36, -0.85], [-0.6, 2.5, -0.95], [-0.6, 2.5, -1.7], [-0.6, 2.33, -1.8]]);

  // ---------------------------------------------------------------- réservoir d'eau (avant), galbé et bas pour bien voir la bille
  const eau = groupe(g, 0, 0, 0, 'reservoir');
  coque(eau, [sectionZ(2.12, 0, 1.64, 1.16, 0.3, 0.14), sectionZ(1.9, 0, 1.7, 1.36, 0.44, 0.16), sectionZ(1.4, 0, 1.78, 1.44, 0.6, 0.14), sectionZ(0.78, 0, 1.82, 1.44, 0.7, 0.1)], J); // sections de l'avant vers l'arrière (sens de la peau)
  cylindre(eau, 0.09, 0.05, N, 'y', -0.4, 2.1, 1.3, { seg: 16 }); // bouchon de remplissage
  boite(eau, 1.2, 0.05, 0.02, N, 0, 1.6, 2.125, 0.004).userData.plan = false;
  for (const s of [-1, 1]) phareTravail(eau, s * 0.48, 1.74, 2.1, [0, 0, 1], 0.08);
  for (const s of [-1, 1]) boite(g, 0.012, 0.08, 4.1, N, s * 0.728, 1.62, 0, 0.002).userData.plan = false; // filet noir le long de la machine

  // ---------------------------------------------------------------- cabine ROPS vitrée
  cabine(g, { largeur: 1.42, mat: J, allege: 1.75, montant: 0.065,
    cote: [[-0.76, PL + 0.06], [0.76, PL + 0.06], [0.8, 2.0], [0.66, 2.96], [0.56, 3.04], [-0.66, 3.04], [-0.76, 2.96]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: -0.15, siegeY: PL + 0.1 });
  boite(g, 1.56, 0.07, 1.5, N, 0, 3.06, -0.05, 0.03).userData.piece = 'toit';
  for (const s of [-1, 1]) {
    phareTravail(g, s * 0.52, 3.13, 0.62, [0, -0.25, 1], 0.09); phareTravail(g, s * 0.52, 3.13, -0.7, [0, -0.25, -1], 0.09);
    retroviseur(g, s * 0.73, 2.5, 0.7, s, { portee: 0.22 });
    mainCourante(g, [[s * 0.76, 1.5, 0.84], [s * 0.76, 2.3, 0.84]], { mat: N });
    axe(g, s * 0.5, 1.5, 0.0, 0.1, 0.02);
  }
  gyrophare(g, 0.4, 3.1, -0.5);
  return patiner(g, { hauteur: 1.3, force: 0.45 });
}

export default { plan2D: 'bloc', cle: 'base:Compact Tandem', machine: 'Compacteur tandem à pivots (type Bomag BW 154 AP), aux dimensions de ton bloc', creer };

export const variantes = [{ plan2D: 'bloc', cle: 'base:Compact Mixte', machine: 'Compacteur mixte (type Bomag BW 154 ACP : bille lisse devant, 4 pneus lisses derrière), aux dimensions de ton bloc', creer: (o = {}) => creer({ ...o, mixte: true }) }];
