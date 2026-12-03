// Fourgon benne (bloc « Fourgon benne », 2,69 × 5,63 m rétroviseurs compris, avant vers +z). Type Iveco Daily à benne :
// cabine simple avancée, capot court, benne basse à ridelles derrière, roues jumelées à l'arrière. Détail « moyen ». À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { groupe, boite, profil, cylindre, patiner } from '../formes.js';
import { roue, retroviseur, feuArriere, phareTravail } from '../pieces.js';

function creer({ couleur = '#f2f2ee' } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur), N = MAT.chassis, R = 0.36, LX = 1.0;
  const V = peinture('#22313b', { rugosite: 0.08, vernis: 1, genre2D: 'verre' }); // vitres teintées (bien visibles sur une cabine blanche)
  for (const s of [-1, 1]) { roue(g, R, 0.22, s * 0.88, 1.75, { cote: s, sculpture: 'route', jante: 'tole' }); roue(g, R, 0.2, s * 0.8, -1.55, { cote: s, sculpture: 'route', jante: 'tole', jumelee: true }); }
  boite(g, 0.9, 0.2, 5.2, N, 0, 0.6, -0.1, 0.03); // longerons
  const cab = groupe(g, 0, 0, 0, 'cabine');
  profil(cab, [[0.75, 0.42], [2.72, 0.42], [2.78, 0.75], [2.7, 1.15], [2.1, 1.38], [1.62, 2.2], [1.5, 2.26], [0.8, 2.26], [0.75, 2.2]], 2 * LX, C, { arrondi: 0.06 });
  profil(cab, [[2.06, 1.42], [1.64, 2.14], [1.62, 1.42]], 2 * LX + 0.01, V, { arrondi: 0.02 }).userData.piece = 'vitres'; // vitres de côté
  profil(cab, [[1.55, 1.42], [1.55, 2.14], [0.95, 2.14], [0.95, 1.42]], 2 * LX + 0.01, V, { arrondi: 0.03 }).userData.piece = 'vitres';
  profil(cab, [[2.13, 1.44], [1.7, 2.16], [1.66, 2.14], [2.09, 1.42]], 1.8, V, { arrondi: 0.01 }).userData.piece = 'pare-brise';
  boite(cab, 1.2, 0.22, 0.08, MAT.plastique, 0, 0.93, 2.75, 0.01); // calandre
  boite(cab, 2.02, 0.26, 0.2, MAT.plastique, 0, 0.5, 2.72, 0.05); // pare-chocs
  for (const s of [-1, 1]) { boite(cab, 0.3, 0.16, 0.1, MAT.phare, s * 0.8, 0.95, 2.74, 0.02); retroviseur(cab, s * LX, 1.55, 2.0, s, { grand: true, portee: 0.3 }); }
  const b = groupe(g, 0, 0, 0, 'benne'); // benne : plancher, 3 ridelles, grille de protection de la cabine
  boite(b, 2.1, 0.08, 3.4, C, 0, 0.98, -1.05, 0.01);
  for (const s of [-1, 1]) boite(b, 0.04, 0.4, 3.4, C, s * 1.03, 1.2, -1.05, 0.01);
  boite(b, 2.1, 0.4, 0.04, C, 0, 1.2, -2.73, 0.01); boite(b, 2.1, 0.4, 0.04, C, 0, 1.2, 0.63, 0.01);
  for (const s of [-1, 1]) boite(b, 0.05, 1.0, 0.05, N, s * 0.98, 1.9, 0.66, 0.01);
  boite(b, 2.0, 0.05, 0.05, N, 0, 2.4, 0.66, 0.01); for (let i = -3; i <= 3; i++) boite(b, 0.02, 1.0, 0.02, N, i * 0.26, 1.9, 0.66, 0.004);
  for (const s of [-1, 1]) feuArriere(g, s * 0.85, 0.8, -2.72);
  cylindre(g, 0.2, 0.5, N, 'x', -0.7, 0.62, 0.2, { seg: 14 }); // réservoir
  return patiner(g, { hauteur: 0.9, force: 0.35 });
}

export default { cle: 'base:Fourgon benne', machine: 'Fourgon à benne basculante (type Iveco Daily), aux dimensions de ton bloc', creer };
