// Compacteur tandem (bloc « Compact Tandem », 1,86 × 4,30 m, avant vers +z). D'après le Bomag BW 154 AP (lien du 03.12) :
// deux billes lisses tenues chacune par un pivot, châssis d'une pièce, cabine vitrée au milieu, capot moteur derrière.
// Niveau de détail « moyen » (demande du 03.12) : la bonne silhouette, sans les petites pièces. Dimensions À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, profil, patiner } from '../formes.js';
import { cabine, phareTravail, gyrophare, marche } from '../pieces.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), N = MAT.chassis, R = 0.6, L = 1.5;
  for (const s of [-1, 1]) { // billes et leur étrier pivotant
    const b = groupe(g, 0, 0, s * 1.5, 'bille');
    cylindre(b, R, L, MAT.acier, 'x', 0, R, 0, { seg: 40 });
    for (const c of [-1, 1]) cylindre(b, R - 0.06, 0.02, MAT.acierSombre, 'x', c * (L / 2 + 0.005), R, 0, { seg: 32 });
    for (const c of [-1, 1]) boite(b, 0.07, 0.75, 0.3, J, c * (L / 2 + 0.07), R + 0.35, 0, 0.02); // bras de l'étrier
    boite(b, L + 0.2, 0.12, 0.42, J, 0, 2 * R + 0.14, 0, 0.03); // traverse de l'étrier
    cylindre(b, 0.16, 0.14, N, 'y', 0, 2 * R + 0.26, 0, { seg: 20 }); // pivot
    boite(b, L, 0.03, 0.05, N, 0, 0.3, s * (R + 0.02), 0.005); // racleur
  }
  const ch = groupe(g, 0, 0, 0, 'chassis');
  profil(ch, [[-2.1, 1.5], [2.1, 1.5], [2.12, 1.72], [0.7, 1.95], [-2.12, 1.95]], 1.5, J, { arrondi: 0.04 }); // châssis-pont au-dessus des billes
  boite(ch, 1.3, 0.75, 1.5, J, 0, 1.1, 0, 0.05); // caisson central (entre les billes)
  boite(ch, 1.46, 0.5, 1.25, J, 0, 2.15, -1.4, 0.08).userData.piece = 'capot'; // capot moteur
  boite(ch, 0.02, 0.3, 0.8, grilleFentes(couleur, 7), 0.74, 2.15, -1.4, 0.004);
  boite(ch, 0.02, 0.3, 0.8, grilleFentes(couleur, 7), -0.74, 2.15, -1.4, 0.004);
  boite(ch, 1.3, 0.3, 0.5, MAT.plastiqueGris, 0, 2.08, 1.75, 0.08).userData.piece = 'reservoir'; // réservoir d'eau avant
  cylindre(ch, 0.045, 0.7, MAT.acierSombre, 'y', 0.5, 2.7, -1.85, { seg: 12 }); // échappement
  cabine(g, { largeur: 1.4, mat: J, allege: 2.15, montant: 0.06,
    cote: [[-0.75, 1.95], [0.85, 1.95], [0.8, 3.0], [0.7, 3.08], [-0.7, 3.08], [-0.75, 3.0]],
    faces: ['tole', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: -0.1, siegeY: 1.98 });
  for (const s of [-1, 1]) { marche(g, 0.3, 0.2, s * 0.85, 1.2, 0.1, { h: 0.3 }); phareTravail(g, s * 0.5, 3.12, 0.7, [0, -0.3, 1], 0.09); phareTravail(g, s * 0.5, 3.12, -0.7, [0, -0.3, -1], 0.09); }
  gyrophare(g, 0, 3.1, 0);
  return patiner(g, { hauteur: 1.2, force: 0.4 });
}

export default { cle: 'base:Compact Tandem', machine: 'Compacteur tandem à pivots (type Bomag BW 154 AP), aux dimensions de ton bloc', creer };
