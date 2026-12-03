// Mât d'éclairage (bloc « Mât d'éclairage », 3,60 × 2,20 m). Tour d'éclairage de chantier sur remorque : caisson du groupe
// électrogène, timon, 4 béquilles sorties, mât télescopique de 7 m, 4 projecteurs à LED. Détail « moyen ». À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, grilleFentes } from '../matieres.js';
import { boite, cylindre, barre, patiner } from '../formes.js';
import { roue } from '../pieces.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), N = MAT.chassis;
  boite(g, 1.1, 0.9, 1.5, J, 0, 0.95, -0.1, 0.06).userData.piece = 'caisson';
  for (const s of [-1, 1]) { boite(g, 0.02, 0.5, 0.8, grilleFentes(couleur, 8), s * 0.555, 1.0, -0.1, 0.004); roue(g, 0.3, 0.18, s * 0.66, -0.1, { cote: s, sculpture: 'route', jante: 'tole' }); }
  boite(g, 1.0, 0.1, 1.6, N, 0, 0.45, -0.1, 0.02);
  barre(g, [0, 0.45, 0.6], [0, 0.45, 1.08], 0.08, N, { section: [0.08, 0.08] }); cylindre(g, 0.03, 0.4, N, 'y', 0, 0.25, 1.0, { seg: 8 }); // timon et roue jockey
  for (const s of [-1, 1]) for (const z of [0.55, -0.75]) { // béquilles
    barre(g, [s * 0.5, 0.5, z], [s * 1.7, 0.5, z * 1.35], 0.07, N, { section: [0.07, 0.07] });
    cylindre(g, 0.03, 0.5, MAT.galva, 'y', s * 1.7, 0.25, z * 1.35, { seg: 8 }); cylindre(g, 0.1, 0.02, N, 'y', s * 1.7, 0.01, z * 1.35, { seg: 10 }); }
  [[0.07, 1.4, 3.2], [0.055, 3.0, 5.0], [0.04, 4.8, 6.9]].forEach(([r, y0, y1]) => cylindre(g, r, y1 - y0, MAT.galva, 'y', 0, (y0 + y1) / 2, -0.75, { seg: 12 })); // mât en 3 éléments
  boite(g, 1.5, 0.06, 0.06, N, 0, 6.9, -0.75, 0.01);
  const led = peinture('#f8f8f0', { emissif: '#fff6d0', force: 0.8, vernis: 0.2 });
  for (const x of [-0.56, 0.56]) for (const y of [6.72, 7.14]) { const p = boite(g, 0.5, 0.34, 0.1, N, x, y, -0.7, 0.01); p.rotation.x = 0.3; const v = boite(g, 0.44, 0.28, 0.02, led, x, y - 0.015, -0.645, 0.004); v.rotation.x = 0.3; }
  return patiner(g, { hauteur: 0.9, force: 0.4 });
}

export default { cle: "base:Mât d'éclairage", machine: 'Tour d\'éclairage sur remorque, mât de 7 m, 4 projecteurs LED', creer };
