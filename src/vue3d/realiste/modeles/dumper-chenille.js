// Dumper sur chenilles (bloc « Dumper Chenille », 4,97 × 2,84 m, couché : cabine vers −x, benne vers +x). D'après un
// transporteur à chenilles en caoutchouc de 6 à 8 t de charge (type Morooka MST 800) : deux longues chenilles en
// caoutchouc, cabine vitrée à l'avant d'un côté, capot moteur galbé à côté, benne basculante en acier aux flancs évasés
// derrière, vérins de bennage, échelle, mains courantes, rétroviseurs. Dimensions de ton bloc, hauteur ~2,7 m, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, coque, sectionZ, patiner } from '../formes.js';
import { chenille, verin, cabine, phareTravail, gyrophare, mainCourante, retroviseur, feuArriere, marche } from '../pieces.js';
import { bandeCreuse, tole3d, echelle } from './commun-lot-a.js';
import { ANGLE_BENNE, pivoter, pointPivote, verinSorti } from './commun-pose.js';

function creer({ couleur = COULEUR_PERRIN, benneLevee = false } = {}) {
  const aB = benneLevee ? (-ANGLE_BENNE * Math.PI) / 180 : 0; // benne levée : elle bascule vers l'arrière
  const g = new THREE.Group();
  const m = groupe(g, 0, 0, 0); m.rotation.y = -Math.PI / 2; // la machine est faite avant vers +z, puis tournée vers −x comme le bloc
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), JI = peinture(nuancer(couleur, 0.8), { rugosite: 0.7, vernis: 0, salete: 0.25 }), N = MAT.chassis;
  const PL = 1.0; // dessus du châssis

  // ---------------------------------------------------------------- train de chenilles en caoutchouc
  const bas = groupe(m, 0, 0, -0.125, 'chenilles');
  const train = { entraxe: 3.72, rayonBarbotin: 0.36, rayonFolle: 0.34, largeur: 0.68 };
  for (const s of [-1, 1]) bandeCreuse(chenille(bas, s * 1.08, { ...train, type: 'caoutchouc', cote: s, couleur: N, galets: 6 }), train);
  boite(bas, 1.5, 0.4, 3.6, N, 0, 0.62, 0, 0.05); // caisson entre les chenilles
  for (const z of [-1.3, 0, 1.3]) boite(bas, 2.0, 0.16, 0.3, N, 0, 0.5, z, 0.03).userData.plan = false; // traverses vers les longerons
  // châssis supérieur (porte la cabine, le moteur et la benne)
  profil(m, [[-2.3, PL - 0.2], [-2.3, PL], [2.46, PL], [2.46, PL - 0.3], [2.2, PL - 0.36], [-2.0, PL - 0.36]], 1.9, N, { arrondi: 0.03 });
  for (const s of [-1, 1]) boite(m, 0.72, 0.04, 4.5, N, s * 1.06, PL - 0.02, -0.1, 0.012); // garde-boue plats au-dessus des chenilles
  boite(m, 2.3, 0.3, 0.12, N, 0, PL - 0.2, 2.42, 0.04); // pare-chocs avant
  for (const s of [-1, 1]) phareTravail(m, s * 0.9, PL - 0.2, 2.47, [0, 0, 1], 0.09);

  // ---------------------------------------------------------------- capot moteur galbé (à droite de la cabine)
  const capot = groupe(m, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(2.44, -0.44, PL + 0.36, 1.5, 0.72, 0.14), sectionZ(2.2, -0.44, PL + 0.5, 1.62, 1.0, 0.14), sectionZ(1.5, -0.44, PL + 0.56, 1.66, 1.12, 0.1), sectionZ(0.98, -0.44, PL + 0.56, 1.66, 1.12, 0.08)], J);
  boite(capot, 0.016, 0.6, 0.9, grilleFentes(couleur, 11), -1.275, PL + 0.6, 1.55, 0.004);
  boite(capot, 1.1, 0.42, 0.016, grilleFentes('#22262b', 8), -0.44, PL + 0.42, 2.45, 0.004);
  cylindre(capot, 0.05, 0.62, MAT.acierSombre, 'y', -1.0, PL + 1.4, 1.2, { seg: 14 }); cylindre(capot, 0.065, 0.16, MAT.acierSombre, 'y', -1.0, PL + 1.2, 1.2, { seg: 14 }); // échappement
  cylindre(capot, 0.085, 0.2, MAT.plastique, 'y', -0.5, PL + 1.2, 1.3, { seg: 14 }); // préfiltre à air
  mainCourante(capot, [[-1.2, PL + 1.1, 2.1], [-1.2, PL + 1.3, 2.0], [-1.2, PL + 1.3, 1.1]]);

  // ---------------------------------------------------------------- cabine ROPS vitrée (à gauche)
  cabine(m, { x: 0.875, largeur: 0.9, mat: J, allege: PL + 0.75, montant: 0.06,
    cote: [[0.98, PL + 0.04], [2.4, PL + 0.04], [2.46, PL + 0.8], [2.2, PL + 1.62], [2.1, PL + 1.68], [1.06, PL + 1.68], [0.98, PL + 1.6]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'toit', 'verre'], siegeZ: 1.5, siegeY: PL + 0.1 });
  boite(m, 1.0, 0.06, 1.3, N, 0.875, PL + 1.7, 1.62, 0.03).userData.piece = 'toit';
  for (const z of [2.16, 1.1]) phareTravail(m, 0.875, PL + 1.77, z, [0, -0.25, z > 1.5 ? 1 : -1], 0.09);
  gyrophare(m, 1.1, PL + 1.74, 1.3);
  retroviseur(m, 1.34, PL + 1.3, 2.3, 1, { portee: 0.3 }); retroviseur(m, -1.3, PL + 1.0, 2.3, -1, { portee: 0.25 });
  echelle(m, 1.44, 0.3, 1.7, PL - 0.3, { l: 0.4, n: 2, axe: 'z' });
  marche(m, 0.3, 0.5, 1.2, PL - 0.02, 1.7, { h: 0.02 });
  mainCourante(m, [[1.33, PL + 0.1, 1.02], [1.33, PL + 1.2, 1.02]], { mat: N });

  // ---------------------------------------------------------------- benne basculante (derrière), flancs évasés
  const b = groupe(m, 0, 0, 0, 'benne');
  const F = { av: [0.92, PL + 0.14, 0.72], ar: [0.92, PL + 0.14, -1.95] }, H = { av: [1.22, PL + 0.92, 0.84], ar: [1.22, PL + 0.92, -2.2], bec: [1.0, PL + 0.5, -2.46] };
  const mir = ([x, y, z]) => [-x, y, z], ep = 0.03;
  tole3d(b, [mir(F.ar), F.ar, F.av, mir(F.av)], ep, JI); // fond
  tole3d(b, [mir(F.av), F.av, H.av, mir(H.av)], ep, J); // face avant
  tole3d(b, [mir(H.av), H.av, [1.0, PL + 1.14, 1.0], [-1.0, PL + 1.14, 1.0]], ep, J); // casquette qui protège la cabine
  tole3d(b, [mir(F.ar), mir(H.bec), H.bec, F.ar], ep, J); // bec arrière en pente
  for (const s of [-1, 1]) {
    const c = (p) => (s > 0 ? p : mir(p));
    tole3d(b, s > 0 ? [F.av, F.ar, H.ar, H.av] : [c(H.av), c(H.ar), c(F.ar), c(F.av)], ep, J); // flanc
    tole3d(b, s > 0 ? [F.ar, H.bec, H.ar, H.ar] : [c(H.ar), c(H.bec), c(F.ar), c(F.ar)], ep, J); // pan arrière du flanc
    barre(b, c(H.av), c(H.ar), 0.07, J, { section: [0.08, 0.07] }); barre(b, c(H.ar), c(H.bec), 0.07, J, { section: [0.08, 0.07] }); // bord renforcé
    for (const z of [0.3, -0.35, -1.0, -1.65]) barre(b, [s * 0.95, PL + 0.15, z], [s * 1.25, PL + 0.9, z], 0.06, JF, { section: [0.09, 0.05] }); // raidisseurs
    barre(b, [s * 0.45, PL + 0.07, 0.6], [s * 0.45, PL + 0.07, -1.9], 0.1, N, { section: [0.1, 0.12] }); // longerons de benne
    if (benneLevee) verinSorti(m, [s * 0.62, PL - 0.1, 0.3], pointPivote([s * 0.62, PL + 0.1, -0.9], [0, PL + 0.02, -2.0], 'x', aB), 0.055, N, 0.7);
    else verin(b, [s * 0.62, PL - 0.1, 0.3], [s * 0.62, PL + 0.1, -0.9], 0.055, N, { part: 0.62 }); // vérins de bennage (rentrés)
    feuArriere(m, s * 0.8, PL - 0.18, -2.31, 0.2, 0.08);
  }
  barre(b, H.av, mir(H.av), 0.07, J, { section: [0.08, 0.07] });
  if (benneLevee) pivoter(b, [0, PL + 0.02, -2.0], 'x', aB);
  boite(m, 1.9, 0.26, 0.1, N, 0, PL - 0.2, -2.26, 0.03); // traverse arrière (axe de bennage)
  cylindre(m, 0.05, 1.7, MAT.acierSombre, 'x', 0, PL + 0.02, -2.0, { seg: 12 });
  patiner(m, { hauteur: 1.2, force: 0.55 });
  return g;
}

export default { plan2D: 'bloc', cle: 'base:Dumper Chenille', machine: 'Dumper sur chenilles en caoutchouc, 6 à 8 t de charge (type Morooka MST 800), aux dimensions de ton bloc', creer };
