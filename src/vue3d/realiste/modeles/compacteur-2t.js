// Petit compacteur tandem (bloc « Compacteur 2t », 1,15 × 2,32 m, avant vers +z). D'après un rouleau tandem articulé de
// 1,5 à 2,5 t courant (type Bomag BW 80 / Hamm HD 8) : deux billes lisses de 0,90 m, articulation centrale, réservoir
// d'eau galbé devant, capot moteur galbé derrière, poste ouvert (siège, volant, leviers), arceau repliable, racleurs,
// rampes d'arrosage, anneaux de levage. Dimensions de ton bloc, hauteur ~2,4 m arceau levé, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, profil, coque, sectionZ, revolution, tube, sphere, patiner } from '../formes.js';
import { verin, siege, phareTravail, gyrophare, mainCourante, feuArriere } from '../pieces.js';
import { volant, arceau } from './commun-lot-a.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), N = MAT.chassis, G = MAT.grisEngin;
  const R = 0.36, L = 0.9, ZB = 0.74, PL = 0.86; // bille : rayon, largeur, position ; plancher

  for (const s of [-1, 1]) { // ---------------------------------------------- billes dans leur demi-châssis
    const d = groupe(g, 0, 0, 0, s > 0 ? 'avant' : 'arriere');
    revolution(d, [[0, -L / 2 + 0.05], [R - 0.14, -L / 2 + 0.05], [R - 0.03, -L / 2 + 0.015], [R - 0.02, -L / 2], [R, -L / 2 + 0.012], [R, L / 2 - 0.012], [R - 0.02, L / 2], [R - 0.03, L / 2 - 0.015], [R - 0.14, L / 2 - 0.05], [0, L / 2 - 0.05]], MAT.acier, 'x', 0, R, s * ZB, 44);
    for (const c of [-1, 1]) { // flasques qui tiennent la bille, moyeu
      profil(d, [[0.04, 0.5], [0.04, 0.84], [1.12, 0.84], [1.15, 0.7], [ZB + 0.16, 0.28], [ZB - 0.16, 0.28]].map(([z, y]) => [s * z, y]), 0.045, J, { x: c * (L / 2 + 0.045), arrondi: 0.02 }).userData.piece = 'flasque';
      cylindre(d, 0.12, 0.03, N, 'x', c * (L / 2 + 0.075), R, s * ZB, { seg: 18 });
      for (let i = 0; i < 5; i++) cylindre(d, 0.012, 0.014, MAT.acier, 'x', c * (L / 2 + 0.092), R + Math.sin(i * 1.257) * 0.085, s * ZB + Math.cos(i * 1.257) * 0.085, { seg: 6 }).userData.plan = false;
    }
    boite(d, L + 0.18, 0.12, 0.08, J, 0, 0.76, s * 1.12, 0.03); // traverse du bout (pare-chocs)
    boite(d, L - 0.04, 0.01, 0.07, MAT.caoutchouc, 0, R + 0.24, s * (ZB + R * 0.72), 0.003).rotation.x = s * 0.8; // racleur
    boite(d, L - 0.04, 0.01, 0.07, MAT.caoutchouc, 0, R + 0.24, s * (ZB - R * 0.72), 0.003).rotation.x = -s * 0.8;
    tube(d, [[-L / 2 + 0.04, R + 0.42, s * ZB], [L / 2 - 0.04, R + 0.42, s * ZB]], 0.009, MAT.galva); // rampe d'arrosage
    for (let i = 0; i < 4; i++) cylindre(d, 0.011, 0.03, MAT.plastique, 'y', -0.3 + i * 0.2, R + 0.4, s * ZB, { seg: 6 }).userData.plan = false;
    boite(d, L + 0.1, 0.06, 1.1, N, 0, 0.86, s * 0.6, 0.02).userData.plan = false; // dessus du demi-châssis
    for (const c of [-1, 1]) { const o = tube(d, [[c * 0.42, 0.86, s * 1.08], [c * 0.42, 0.95, s * 1.08], [c * 0.42, 0.95, s * 1.0], [c * 0.42, 0.86, s * 1.0]], 0.012, N, { lisse: 0.05 }); o.userData.plan = false; } // anneaux d'arrimage
  }
  // ---------------------------------------------------------------- articulation centrale
  const art = groupe(g, 0, 0, 0, 'articulation');
  cylindre(art, 0.07, 0.5, MAT.acierSombre, 'y', 0, 0.62, 0, { seg: 16 });
  for (const y of [0.42, 0.8]) boite(art, 0.36, 0.05, 0.3, N, 0, y, 0, 0.02);
  verin(art, [0.26, 0.56, 0.34], [0.26, 0.56, -0.3], 0.03, N, { part: 0.6 });

  // ---------------------------------------------------------------- réservoir d'eau (avant), galbé
  const eau = groupe(g, 0, 0, 0, 'reservoir');
  coque(eau, [sectionZ(1.13, 0, 1.0, 0.8, 0.22, 0.09), sectionZ(0.98, 0, 1.06, 0.94, 0.36, 0.1), sectionZ(0.6, 0, 1.12, 0.98, 0.48, 0.09), sectionZ(0.3, 0, 1.14, 0.98, 0.52, 0.07)], J);
  cylindre(eau, 0.07, 0.04, N, 'y', -0.26, 1.4, 0.6, { seg: 16 }); // bouchon de remplissage
  for (const s of [-1, 1]) phareTravail(eau, s * 0.3, 1.02, 1.12, [0, 0, 1], 0.07);
  // ---------------------------------------------------------------- capot moteur (arrière), galbé, avec ses grilles
  const capot = groupe(g, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(-0.42, 0, 1.2, 0.98, 0.64, 0.07), sectionZ(-0.8, 0, 1.18, 0.98, 0.6, 0.09), sectionZ(-1.02, 0, 1.12, 0.92, 0.46, 0.11), sectionZ(-1.13, 0, 1.04, 0.78, 0.28, 0.1)], J);
  for (const s of [-1, 1]) boite(capot, 0.012, 0.28, 0.42, grilleFentes(couleur, 7), s * 0.492, 1.24, -0.7, 0.003);
  boite(capot, 0.56, 0.16, 0.012, grilleFentes('#22262b', 5), 0, 1.06, -1.135, 0.003);
  cylindre(capot, 0.03, 0.3, MAT.acierSombre, 'y', 0.34, 1.62, -0.6, { seg: 12 }); // échappement
  for (const s of [-1, 1]) feuArriere(capot, s * 0.34, 0.9, -1.13, 0.14, 0.06);

  // ---------------------------------------------------------------- poste de conduite ouvert
  const poste = groupe(g, 0, 0, 0, 'poste');
  boite(poste, 1.0, 0.05, 0.72, N, 0, PL + 0.03, -0.06, 0.012); // plancher
  boite(poste, 0.56, 0.3, 0.44, G, 0, PL + 0.2, -0.22, 0.04); // socle du siège
  siege(poste, 0, PL + 0.3, -0.24);
  volant(poste, 0, PL + 0.06, 0.26, { hauteur: 0.62, rayon: 0.16 });
  boite(poste, 0.3, 0.14, 0.12, G, 0, PL + 0.62, 0.3, 0.03); // tableau de bord
  for (const s of [-1, 1]) { // leviers d'avancement de chaque côté du siège, accoudoirs en tube
    boite(poste, 0.1, 0.2, 0.3, G, s * 0.36, PL + 0.4, -0.16, 0.03);
    tube(poste, [[s * 0.36, PL + 0.5, -0.1], [s * 0.36, PL + 0.72, -0.06]], 0.012, MAT.acier); sphere(poste, 0.03, MAT.plastique, s * 0.36, PL + 0.74, -0.06, { seg: 10 });
    mainCourante(poste, [[s * 0.49, PL + 0.05, 0.28], [s * 0.49, PL + 0.5, 0.28], [s * 0.49, PL + 0.5, -0.05]], { mat: N });
  }
  // arceau de sécurité repliable derrière le siège
  const rops = groupe(g, 0, 0, 0, 'arceau');
  arceau(rops, [[-0.44, PL, -0.44], [-0.44, 2.36, -0.44], [0.44, 2.36, -0.44], [0.44, PL, -0.44]], 0.03, N);
  for (const s of [-1, 1]) { boite(rops, 0.08, 0.12, 0.08, MAT.acierSombre, s * 0.44, 1.56, -0.44, 0.01); boite(rops, 0.09, 0.16, 0.1, N, s * 0.44, PL + 0.08, -0.44, 0.012); }
  gyrophare(rops, 0, 2.39, -0.44);
  return patiner(g, { hauteur: 0.8, force: 0.45 });
}

export default { plan2D: 'bloc', cle: 'base:Compacteur 2t', machine: 'Petit compacteur tandem articulé de 1,5 à 2,5 t (type Bomag BW 80 / Hamm HD 8), aux dimensions de ton bloc', creer };
