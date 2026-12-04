// Manuscop (bloc « Manuscop (télescopique rotatif) », 5,51 × 7,95 m stabilisateurs sortis, fourches vers +z). D'après le
// Manitou MRT 2660 (lien du 03.12) : châssis à 4 grosses roues, 4 stabilisateurs en ciseaux sortis, tourelle avec la cabine
// à gauche et le bras télescopique à droite, tablier et fourches au bout. Niveau de détail « moyen ». Dimensions À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, barre, patiner } from '../formes.js';
import { roue, cabine, verin, phareTravail, gyrophare } from '../pieces.js';
import { pivoter } from './commun-pose.js';

function creer({ couleur = '#c8102e', tourelle = 0 } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur), N = MAT.chassis, G = MAT.grisEngin, R = 0.6;
  const Z0 = -0.9; // centre de la tourelle
  for (const z of [Z0 + 1.55, Z0 - 1.55]) { for (const s of [-1, 1]) roue(g, R, 0.42, s * 1.0, z, { cote: s, sculpture: 'chantier', jante: 'creuse' }); cylindre(g, 0.1, 1.8, N, 'x', 0, R, z, { seg: 12 }); }
  const ch = groupe(g, 0, 0, 0, 'chassis');
  boite(ch, 1.5, 0.55, 5.3, N, 0, 0.95, Z0, 0.06);
  for (const z of [Z0 + 2.75, Z0 - 2.75]) { // stabilisateurs en ciseaux, sortis, avec leur patin
    boite(ch, 2.3, 0.4, 0.34, N, 0, 0.95, z, 0.04);
    for (const s of [-1, 1]) {
      barre(ch, [s * 1.1, 1.0, z], [s * 2.45, 0.28, z], 0.2, C, { section: [0.2, 0.2] });
      verin(ch, [s * 1.0, 1.25, z], [s * 2.0, 0.6, z], 0.06, N, { part: 0.55 });
      boite(ch, 0.6, 0.06, 0.6, N, s * 2.45, 0.03, z, 0.02); cylindre(ch, 0.07, 0.22, N, 'y', s * 2.45, 0.16, z, { seg: 10 });
    }
  }
  cylindre(g, 0.75, 0.16, N, 'y', 0, 1.3, Z0, { seg: 32 }).userData.piece = 'couronne';
  const t = groupe(g, 0, 0, 0, 'tourelle');
  boite(t, 2.4, 0.3, 3.3, C, 0, 1.53, Z0 - 0.15, 0.06); // plateau
  boite(t, 0.95, 0.85, 2.2, C, 0.72, 2.1, Z0 - 0.75, 0.1).userData.piece = 'capot'; // capot moteur, à droite
  boite(t, 0.02, 0.5, 1.2, grilleFentes(couleur, 8), 1.2, 2.1, Z0 - 0.9, 0.004);
  boite(t, 2.4, 0.9, 0.5, G, 0, 1.95, Z0 - 1.95, 0.1).userData.piece = 'contrepoids';
  cabine(t, { largeur: 0.95, x: -0.72, mat: C, allege: 2.0, montant: 0.055,
    cote: [[Z0 - 1.0, 1.68], [Z0 + 1.0, 1.68], [Z0 + 0.9, 2.4], [Z0 + 0.45, 3.0], [Z0 - 1.0, 3.0]],
    faces: ['tole', 'verre', 'verre', 'toit', 'verre'], siegeZ: Z0 - 0.3, siegeY: 1.72 });
  // bras télescopique (3 éléments), articulé à l'arrière de la tourelle, couché vers l'avant
  const A = [0.1, 2.75, Z0 - 1.6], B = [0.1, 1.55, 2.45], d = [0, B[1] - A[1], B[2] - A[2]];
  const P = (k) => [A[0], A[1] + d[1] * k, A[2] + d[2] * k];
  for (const s of [-1, 1]) boite(t, 0.08, 1.1, 0.6, C, 0.1 + s * 0.3, 2.3, Z0 - 1.6, 0.03); // chapes du pied de bras
  barre(t, A, P(0.72), 0.46, C, { section: [0.46, 0.5] }).userData.piece = 'bras';
  barre(t, P(0.6), P(0.9), 0.38, G, { section: [0.38, 0.42] });
  barre(t, P(0.85), B, 0.3, G, { section: [0.3, 0.34] });
  verin(t, [0.1, 1.75, Z0 - 0.2], [A[0], P(0.42)[1] - 0.25, P(0.42)[2]], 0.09, N, { part: 0.6 }); // vérin de levage
  const tete = groupe(t, 0, 0, 0, 'tablier');
  boite(tete, 0.34, 0.9, 0.3, G, 0.1, 1.2, 2.55, 0.04);
  boite(tete, 1.3, 0.9, 0.08, N, 0.1, 0.75, 2.72, 0.02); // tablier porte-fourches
  for (const s of [-1, 1]) { boite(tete, 0.12, 0.8, 0.05, MAT.acierSombre, 0.1 + s * 0.35, 0.7, 2.78, 0.01); boite(tete, 0.12, 0.05, 1.2, MAT.acierSombre, 0.1 + s * 0.35, 0.3, 3.36, 0.01); }
  phareTravail(t, -0.72, 3.05, Z0 + 0.5, [0, -0.3, 1], 0.09); gyrophare(t, -0.72, 3.02, Z0 - 0.6);
  if (tourelle) pivoter(t, [0, 0, Z0], 'y', (Number(tourelle) || 0) * Math.PI / 180); // tourelle tournée comme sur le plan
  return patiner(g, { hauteur: 1.3, force: 0.4 });
}

export default { plan2D: 'bloc', cle: 'base:Manuscop (télescopique rotatif)', machine: 'Chariot télescopique rotatif (type Manitou MRT 2660), stabilisateurs sortis, aux dimensions de ton bloc', creer };
