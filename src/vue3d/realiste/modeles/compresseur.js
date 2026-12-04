// Compresseur de chantier (bloc « Compresseur », 4,25 × 1,96 m, couché : timon vers −x). D'après un compresseur
// mobile sur essieu de 5 à 7 m³/min (type Atlas Copco XAS 137 / Kaeser M 70) : capot galbé qui s'ouvre, grilles
// d'aération, échappement, essieu à 2 roues avec garde-boue, timon avec roue jockey et anneau d'attelage, béquille,
// robinets de sortie d'air derrière, anneau de levage. Couleur du bloc (jaune). Dimensions de ton bloc, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, barre, coque, sectionZ, tube, patiner } from '../formes.js';
import { roue, feuArriere } from '../pieces.js';
import { gardeBoue } from './commun-lot-a.js';

function creer({ couleur = '#f5c518' } = {}) {
  const g = new THREE.Group();
  const m = groupe(g, 0, 0, 0); m.rotation.y = -Math.PI / 2; // fait timon vers +z, puis tourné vers −x comme le bloc
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.85)), N = MAT.chassis;
  const R = 0.33, ZR = -0.78; // roues (z = −x du bloc : l'essieu est à x = +0,78)
  // ---------------------------------------------------------------- châssis, essieu, roues, timon
  const ch = groupe(m, 0, 0, 0, 'chassis');
  boite(ch, 1.3, 0.1, 3.0, N, 0, 0.5, -0.58, 0.02);
  cylindre(ch, 0.05, 1.7, N, 'x', 0, R, ZR, { seg: 12 }).userData.plan = false;
  for (const s of [-1, 1]) { roue(ch, R, 0.22, s * 0.86, ZR, { cote: s, sculpture: 'route', jante: 'tole' }); gardeBoue(ch, s * 0.86, ZR, R + 0.07, 10, 170, 0.26, N, { y: R }); }
  for (const s of [-1, 1]) barre(ch, [s * 0.5, 0.5, 0.9], [0, 0.5, 1.95], 0.08, N, { section: [0.07, 0.09] }); // timon en V
  barre(ch, [0, 0.5, 1.9], [0, 0.5, 2.05], 0.07, N, { section: [0.08, 0.08] });
  tube(ch, [[0, 0.5, 2.03], [0.07, 0.5, 2.09], [0, 0.5, 2.13], [-0.07, 0.5, 2.09], [0, 0.5, 2.03]], 0.018, MAT.acier, { lisse: 0.3, ferme: true }); // anneau d'attelage
  cylindre(ch, 0.025, 0.5, MAT.galva, 'y', 0.16, 0.36, 1.5, { seg: 10 }); cylindre(ch, 0.1, 0.06, MAT.caoutchouc, 'x', 0.16, 0.1, 1.5, { seg: 16 }); // roue jockey
  boite(ch, 0.1, 0.03, 0.03, MAT.acier, 0.16, 0.62, 1.5, 0.006).userData.plan = false; // manivelle
  cylindre(ch, 0.022, 0.44, MAT.galva, 'y', 0, 0.26, -1.95, { seg: 8 }); boite(ch, 0.14, 0.02, 0.14, MAT.galva, 0, 0.03, -1.95, 0.004); // béquille arrière
  // ---------------------------------------------------------------- capot galbé, grilles, échappement, sorties d'air
  const cp = groupe(m, 0, 0, 0, 'capot');
  coque(cp, [sectionZ(0.96, 0, 1.0, 1.26, 0.86, 0.16), sectionZ(0.7, 0, 1.08, 1.4, 1.04, 0.16), sectionZ(-1.7, 0, 1.08, 1.4, 1.04, 0.14), sectionZ(-2.1, 0, 1.0, 1.3, 0.88, 0.16)], J);
  boite(cp, 1.3, 0.06, 2.95, N, 0, 0.56, -0.58, 0.02).userData.plan = false; // socle noir
  for (const s of [-1, 1]) { boite(cp, 0.014, 0.4, 0.8, grilleFentes(couleur, 8), s * 0.702, 1.1, -1.2, 0.004); boite(cp, 0.03, 0.03, 0.2, N, s * 0.71, 0.86, 0.1, 0.008); boite(cp, 0.012, 0.9, 0.012, JF, s * 0.703, 1.08, -0.4, 0); } // grille, poignée, joint du capot
  boite(cp, 0.9, 0.4, 0.014, grilleFentes('#22262b', 7), 0, 1.06, 0.975, 0.004); // grille du radiateur (côté timon)
  cylindre(cp, 0.035, 0.22, MAT.acierSombre, 'y', 0.4, 1.7, -1.5, { seg: 12 }); // échappement
  tube(cp, [[-0.1, 1.6, -0.5], [-0.1, 1.72, -0.5], [0.1, 1.72, -0.5], [0.1, 1.6, -0.5]], 0.022, N, { lisse: 0.06 }); // anneau de levage
  boite(cp, 0.5, 0.3, 0.02, N, 0, 0.95, -2.11, 0.01); // tableau des sorties
  for (const x of [-0.15, 0, 0.15]) { cylindre(cp, 0.025, 0.08, MAT.acier, 'z', x, 0.9, -2.15, { seg: 10 }); boite(cp, 0.02, 0.05, 0.012, peinture('#d31818'), x, 0.96, -2.17, 0.003); } // robinets
  for (const s of [-1, 1]) feuArriere(cp, s * 0.48, 0.7, -2.12, 0.14, 0.06);
  patiner(m, { hauteur: 0.7, force: 0.4 });
  return g;
}

export default { plan2D: 'bloc', cle: 'base:Compresseur', machine: 'Compresseur mobile sur essieu de 5 à 7 m³/min (type Atlas Copco XAS 137 / Kaeser M 70), aux dimensions de ton bloc', creer };
