// Compacteur à pneus (bloc « Compact pneu », 1,86 × 4,30 m, avant vers +z). D'après le Bomag BW 18 RH (lien du 03.12) :
// 4 pneus lisses devant et 4 derrière (décalés), caisse haute en forme de coffre (lest), cabine vitrée au milieu.
// Niveau de détail « moyen ». Dimensions À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, grilleFentes } from '../matieres.js';
import { boite, profil, cylindre, patiner } from '../formes.js';
import { roue, cabine, phareTravail, gyrophare, marche } from '../pieces.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), N = MAT.chassis, R = 0.5, W = 0.36;
  for (const [z, dx] of [[1.35, 0], [-1.35, 0.22]]) { // 4 pneus par essieu, l'arrière décalé pour couvrir les joints
    for (let i = 0; i < 4; i++) roue(g, R, W, -0.66 + i * 0.44 + dx - 0.11, z, { cote: i < 2 ? -1 : 1, sculpture: 'lisse', jante: 'tole' });
    cylindre(g, 0.07, 1.7, N, 'x', 0, R, z, { seg: 12 });
  }
  profil(g, [[-2.13, 0.75], [-1.95, 0.6], [-0.75, 0.6], [-0.75, 0.3], [0.75, 0.3], [0.75, 0.6], [1.95, 0.6], [2.13, 0.75], [2.13, 1.55], [1.9, 1.75], [-2.13, 1.75]].map(([z, y]) => [z, y + 0.42]), 1.84, J, { arrondi: 0.05 }).userData.piece = 'caisse';
  boite(g, 1.6, 0.42, 1.2, J, 0, 2.38, -1.45, 0.08).userData.piece = 'capot';
  for (const s of [-1, 1]) boite(g, 0.02, 0.26, 0.8, grilleFentes(couleur, 6), s * 0.81, 2.38, -1.45, 0.004);
  cylindre(g, 0.045, 0.6, MAT.acierSombre, 'y', 0.55, 2.85, -1.8, { seg: 12 });
  cabine(g, { largeur: 1.5, mat: J, allege: 2.4, montant: 0.06,
    cote: [[-0.8, 2.17], [0.9, 2.17], [0.8, 3.15], [0.7, 3.22], [-0.75, 3.22], [-0.8, 3.15]],
    faces: ['tole', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: -0.1, siegeY: 2.2 });
  for (const s of [-1, 1]) { marche(g, 0.3, 0.2, s * 0.9, 1.0, 0.1, { h: 0.5 }); phareTravail(g, s * 0.55, 3.26, 0.7, [0, -0.3, 1], 0.09); phareTravail(g, s * 0.6, 1.9, 2.14, [0, 0, 1], 0.08); }
  gyrophare(g, 0, 3.24, -0.3);
  return patiner(g, { hauteur: 1.2, force: 0.4 });
}

export default { cle: 'base:Compact pneu', machine: 'Compacteur à pneus (type Bomag BW 18 RH), aux dimensions de ton bloc', creer };
