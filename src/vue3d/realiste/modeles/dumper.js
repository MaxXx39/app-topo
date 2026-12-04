// Dumper (bloc « Dumper Vide », 2,06 × 4,27 m, benne vers le bas du bloc = +z). Modèle réaliste d'après un dumper articulé
// de 5 t courant (type Wacker Neuson DW50) : benne basculante à l'avant, VIDE (tôles évasées, nervures, bord renforcé),
// châssis articulé au milieu, 4 grosses roues, poste de conduite ouvert derrière la benne (siège, volant, tableau de bord),
// arceau de sécurité repliable, capot moteur à l'arrière, garde-boue arrière, marchepied, phares, gyrophare.
// Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, profil, dessus, plaque, sphere, patiner } from '../formes.js';
import { roue, verin, flexible, axe, siege, phareTravail, gyrophare, marche, mainCourante, feuArriere } from '../pieces.js';
import { tas } from './commun-charge.js';
import { arcDessus, volant, toleProfil, tole3d, phareRoute, arceau } from './commun-lot-a.js';
import { ANGLE_BENNE, pivoter, pointPivote, verinSorti } from './commun-pose.js';

function creer({ couleur = COULEUR_PERRIN, charge = '', benneLevee = false } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.88)), G = MAT.grisEngin, N = MAT.chassis;
  const R = 0.48, W = 0.34, XR = 0.8; // roue : rayon, largeur, demi-voie
  const ZAV = 0.95, ZAR = -1.17, ZART = -0.12; // essieu avant, essieu arrière, articulation
  const PL = 0.98; // plancher du poste de conduite

  // ---------------------------------------------------------------- roues et essieux
  for (const z of [ZAV, ZAR]) {
    for (const s of [-1, 1]) roue(g, R, W, s * XR, z, { cote: s, sculpture: 'chantier', jante: 'creuse' });
    const e = groupe(g, 0, R, z, 'essieu');
    cylindre(e, 0.085, 1.3, N, 'x', 0, 0, 0, { seg: 14 });
    sphere(e, 0.17, N, 0, 0, 0, { ex: 1.1, seg: 14 });
  }

  // ---------------------------------------------------------------- châssis avant (porte la benne)
  const av = groupe(g, 0, 0, 0, 'chassis-avant');
  boite(av, 0.8, 0.42, 1.78, N, 0, 0.62, 0.84, 0.04);
  for (const y of [0.5, 0.78]) boite(av, 0.4, 0.06, 0.34, N, 0, y, ZART + 0.1, 0.02); // langue de l'articulation
  for (const s of [-1, 1]) { // chapes du basculement, tout à l'avant
    profil(av, [[1.6, 0.6], [1.86, 0.6], [1.9, 0.84], [1.8, 0.94], [1.66, 0.9]], 0.04, N, { x: s * 0.36, arrondi: 0.01 });
    axe(av, s * 0.36, 0.84, 1.8, 0.14, 0.03);
  }
  boite(av, 0.78, 0.12, 0.08, N, 0, 0.5, 1.74, 0.02); // pare-chocs avant

  // ---------------------------------------------------------------- benne basculante, vide
  const benne = groupe(g, 0, 0, 0, 'benne');
  const F = { ar: [0.62, 0.96, 0.2], av: [0.6, 0.93, 1.45] }; // fond : coin arrière, coin avant (côté +x)
  const H = { ar: [0.98, 1.74, -0.08], mi: [1.03, 1.64, 1.3], bec: [0.72, 1.42, 2.14] }; // bord du haut (côté +x)
  const mir = ([x, y, z]) => [-x, y, z];
  const ep = 0.025;
  tole3d(benne, [mir(F.ar), F.ar, F.av, mir(F.av)], ep, J); // fond
  tole3d(benne, [mir(H.ar), H.ar, F.ar, mir(F.ar)], ep, J); // dos (protège le conducteur)
  tole3d(benne, [mir(F.av), F.av, H.bec, mir(H.bec)], ep, J); // bec de déversement
  for (const s of [-1, 1]) {
    const c = (p) => (s > 0 ? p : mir(p));
    tole3d(benne, s > 0 ? [F.ar, H.ar, H.mi, F.av] : [c(F.av), c(H.mi), c(H.ar), c(F.ar)], ep, J); // flanc évasé
    tole3d(benne, s > 0 ? [F.av, H.mi, H.bec, H.bec] : [c(H.bec), c(H.mi), c(F.av), c(F.av)], ep, J); // pan coupé de l'avant
    // nervures du flanc (dehors) et longerons sous le fond
    const n = [0.89 * s, -0.45, 0]; // vers le dehors du flanc, à peu près
    for (const z of [0.5, 1.05]) {
      const b = [s * (0.62 - (0.02 * (z - 0.2)) / 1.25), 0.96 - (0.03 * (z - 0.2)) / 1.25, z], h = [s * (0.98 + (0.05 * (z + 0.08)) / 1.38), 1.74 - (0.1 * (z + 0.08)) / 1.38, z - 0.12];
      barre(benne, [b[0] + n[0] * 0.03, b[1] + n[1] * 0.03, b[2]], [h[0] + n[0] * 0.03, h[1] + n[1] * 0.03 - 0.03, h[2]], 0.05, JF, { section: [0.07, 0.05] });
    }
    barre(benne, [s * 0.34, 0.9, 0.24], [s * 0.34, 0.875, 1.5], 0.07, JF, { section: [0.08, 0.08] }); // longeron
    barre(benne, [s * 0.34, 0.875, 1.5], [s * 0.36, 0.86, 1.8], 0.07, JF, { section: [0.08, 0.07] }); // bras vers la charnière
    barre(benne, [s * 0.4, 1.0, 0.16], [s * 0.62, 1.7, -0.12], 0.05, JF, { section: [0.07, 0.045] }); // nervures du dos
  }
  barre(benne, [-0.6, 0.905, 0.85], [0.6, 0.905, 0.85], 0.06, JF, { section: [0.06, 0.07] }); // traverse sous le fond
  // bord du haut renforcé (tube carré tout autour)
  const bord = [mir(H.ar), H.ar, H.mi, H.bec, mir(H.bec), mir(H.mi)];
  bord.forEach((p, i) => barre(benne, p, bord[(i + 1) % bord.length], 0.055, J, { section: [0.06, 0.05] }));
  for (const p of bord) sphere(benne, 0.036, J, ...p, { seg: 8 });

  // vérin de basculement sous la benne ; benne levée : elle bascule vers l'avant autour de la charnière du nez
  const charniere = [0, 0.86, 1.8], aB = benneLevee ? (ANGLE_BENNE * Math.PI) / 180 : 0;
  if (benneLevee) { pivoter(benne, charniere, 'x', aB); verinSorti(av, [0, 0.74, 1.3], pointPivote([0, 0.86, 0.5], charniere, 'x', aB), 0.05, N, 0.5); }
  else verin(av, [0, 0.74, 1.3], [0, 0.86, 0.5], 0.05, N, { part: 0.62 });

  // ---------------------------------------------------------------- châssis arrière : caisson, capot moteur, garde-boue
  const ar = groupe(g, 0, 0, 0, 'chassis-arriere');
  boite(ar, 0.84, 0.52, 1.86, N, 0, 0.66, -1.16, 0.04);
  for (const y of [0.44, 0.84]) boite(ar, 0.44, 0.06, 0.3, N, 0, y, ZART - 0.1, 0.02); // chapes de l'articulation
  cylindre(ar, 0.045, 0.56, MAT.acier, 'y', 0, 0.64, ZART, { seg: 12 });
  for (const s of [-1, 1]) verin(ar, [s * 0.3, 0.6, -0.8], [s * 0.3, 0.6, 0.1], 0.035, N, { part: 0.6, oeil: 'y' }); // vérins de direction
  for (const s of [-1, 1]) flexible(ar, [[s * 0.12, 0.9, -0.4], [s * 0.14, 1.02, -0.14], [s * 0.12, 0.86, 0.14]], 0.014);
  boite(ar, 1.16, 0.05, 1.3, N, 0, PL - 0.025, -0.92, 0.012); // plancher du poste
  plaque(ar, 1.0, 0.7, toleLarmee('#3a3e42'), 0, PL + 0.002, -0.62, 0, -Math.PI / 2);
  dessus(ar, [[-0.62, -1.9], [0.62, -1.9], ...arcDessus(0, -1.95, 0.62, 0.2, 0, -Math.PI, 20)], 0.4, N, { y: 0.44, arrondi: 0.04 }); // contrepoids / pare-chocs arrière
  boite(ar, 0.3, 0.1, 0.08, N, 0, 0.5, -2.13, 0.02); // attelage
  // capot moteur (gris foncé, comme sur le bloc) : arrondi vers l'arrière
  const capot = groupe(g, 0, 0, 0, 'capot');
  profil(capot, [[-2.12, 0.9], [-1.5, 0.9], [-1.5, 1.5], [-1.62, 1.58], [-1.95, 1.56], [-2.1, 1.42]], 1.16, G, { arrondi: 0.05 });
  plaque(capot, 0.9, 0.36, grilleFentes('#3c4044', 7), 0, 1.16, -2.126, Math.PI, 0.03);
  for (const s of [-1, 1]) plaque(capot, 0.44, 0.3, grilleFentes('#3c4044', 6), s * 0.582, 1.22, -1.8, (s * Math.PI) / 2);
  boite(capot, 0.9, 0.012, 0.3, N, 0, 1.585, -1.8, 0.004).rotation.x = 0.05; // trappe
  cylindre(capot, 0.035, 0.5, MAT.acierSombre, 'y', -0.46, 1.8, -1.72, { seg: 12 }); // échappement
  cylindre(capot, 0.045, 0.06, MAT.acierSombre, 'z', -0.46, 2.06, -1.75, { seg: 12 });
  for (const s of [-1, 1]) feuArriere(capot, s * 0.4, 0.98, -2.145, 0.2, 0.09);
  // garde-boue arrière anguleux (jaunes), avec leur jupe
  const ailes = groupe(g, 0, 0, 0, 'garde-boue');
  for (const s of [-1, 1]) {
    profil(ailes, toleProfil([[-1.89, 0.7], [-1.74, 1.03], [-0.6, 1.03], [-0.46, 0.7]], 0.03), 0.46, J, { x: s * 0.78, arrondi: 0.008 });
    profil(ailes, [[-1.74, 1.03], [-0.6, 1.03], [-0.52, 0.86], [-1.82, 0.86]], 0.025, J, { x: s * 0.995, arrondi: 0.006 }); // rebord extérieur
    phareRoute(ailes, s * 0.8, 1.2, -0.52, s);
    barre(ailes, [s * 0.8, 1.04, -0.56], [s * 0.8, 1.14, -0.56], 0.03, N, { rond: true });
  }
  marche(ailes, 0.3, 0.2, 0.74, 0.5, -0.36, { h: 0.5, mat: N }); // marchepied (à gauche)

  // ---------------------------------------------------------------- poste de conduite ouvert
  const poste = groupe(g, 0, 0, 0, 'poste');
  siege(poste, 0, PL, -1.24);
  boite(poste, 0.56, 0.5, 0.2, G, 0, PL + 0.25, -0.44, 0.04); // console (tableau de bord)
  boite(poste, 0.4, 0.02, 0.16, MAT.plastique, 0, PL + 0.505, -0.45, 0.004).rotation.x = -0.2;
  volant(poste, 0, PL + 0.46, -0.5, { hauteur: 0.32, rayon: 0.18 });
  boite(poste, 0.14, 0.3, 0.42, G, -0.4, PL + 0.15, -1.16, 0.03); // console des leviers (à droite)
  for (const z of [-1.06, -1.2]) { barre(poste, [-0.4, PL + 0.3, z], [-0.4, PL + 0.52, z + 0.04], 0.022, MAT.plastique, { rond: true }); sphere(poste, 0.028, MAT.plastique, -0.4, PL + 0.54, z + 0.04, { seg: 8 }); }
  mainCourante(poste, [[0.56, PL, -0.4], [0.56, PL + 0.62, -0.4], [0.56, PL + 0.62, -0.75], [0.56, PL, -0.78]], { mat: N, rayon: 0.016 });
  // arceau de sécurité repliable (derrière le siège)
  const rops = groupe(g, 0, 0, 0, 'arceau');
  arceau(rops, [[-0.5, PL, -1.6], [-0.5, 2.62, -1.6], [0.5, 2.62, -1.6], [0.5, PL, -1.6]], 0.04, N);
  for (const s of [-1, 1]) {
    boite(rops, 0.11, 0.2, 0.12, N, s * 0.5, PL + 0.1, -1.6, 0.015); // pied
    boite(rops, 0.1, 0.16, 0.11, MAT.acierSombre, s * 0.5, 1.78, -1.6, 0.012); // charnière de repli
    cylindre(rops, 0.016, 0.14, MAT.acier, 'x', s * 0.5, 1.78, -1.6, { seg: 8 });
    phareTravail(rops, s * 0.34, 2.68, -1.58, [0, -0.35, 1], 0.09);
  }
  gyrophare(rops, 0, 2.66, -1.6);

  if (charge && !benneLevee) tas(g, { l: 1.42, L: 1.62, y: 1.24, z: 0.96, h: 0.62, matiere: charge, cailloux: 45, graine: 5 }); // benne pleine de terre
  return patiner(g, { hauteur: 1.2, force: 0.55 });
}

export default {
  plan2D: 'bloc', 
  cle: 'base:Dumper Vide',
  machine: 'Dumper articulé de 5 t (type Wacker Neuson DW50), benne vide, aux dimensions de ton bloc',
  creer,
};

export const variantes = [{ plan2D: 'bloc', cle: 'base:Dumper plein', machine: 'Dumper articulé de 5 t (type Wacker Neuson DW50), benne pleine de terre, aux dimensions de ton bloc', creer: (o = {}) => creer({ ...o, charge: 'terre' }) }];
