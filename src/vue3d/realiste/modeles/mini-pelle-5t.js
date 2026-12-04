// Mini-pelle 5 t (bloc « Pelle Chenille 5t », 2,00 × 4,86 m). Modèle réaliste d'après une mini-pelle de 5 à 5,5 t courante
// (type Kubota U55) : chenilles en caoutchouc de 2,47 m, largeur 1,96 m, arrière qui ne dépasse presque pas des chenilles,
// lame de remblayage devant, flèche articulée sur un pivot (déport), cabine à gauche du conducteur (x > 0).
// Pose : flèche levée d'environ 30°, balancier presque vertical, godet posé au sol. Avant (godet, lame) vers +z.
// Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { couleurEngins } from '../couleurs-engins.js';
import { MAT, peinture, nuancer, grilleFentes, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, profil, dessus, plaque, patiner } from '../formes.js';
import { bandeCreuse } from './commun-lot-a.js';
import { chenille, verin, flexible, axe, cabine, phareTravail, gyrophare, retroviseur, marche, mainCourante, godetPelle } from '../pieces.js';

/** Arc arrière de la tourelle vu de dessus : demi-ellipse de demi-largeur l, profondeur p, à partir de z0 (vers −z). */
function arcArriere(l, p, z0, n = 48) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = Math.PI + (Math.PI * i) / n; pts.push([Math.cos(a) * l, z0 + Math.sin(a) * p]); }
  return pts;
}

function creer({ couleur = couleurEngins(), tourelle = 0, brasDeplie = false } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.9)), G = MAT.grisEngin, N = MAT.chassis;
  const ZC = -1.115; // milieu des chenilles (z)
  const ZP = -1.35; // centre de rotation de la tourelle (z)

  // ---------------------------------------------------------------- châssis inférieur
  const bas = groupe(g, 0, 0, ZC);
  const train = { entraxe: 1.9, rayonBarbotin: 0.25, rayonFolle: 0.23, largeur: 0.4 };
  for (const s of [-1, 1]) bandeCreuse(chenille(bas, s * 0.78, { ...train, type: 'caoutchouc', cote: s, couleur: N, galets: 4 }), train);
  boite(bas, 0.95, 0.3, 1.2, N, 0, 0.42, 0, 0.04); // caisson central
  for (const sx of [-1, 1]) boite(bas, 0.3, 0.2, 0.9, N, sx * 0.55, 0.36, 0, 0.03); // traverses vers les longerons
  cylindre(bas, 0.46, 0.1, N, 'y', 0, 0.55, ZP - ZC, { seg: 36 }); // couronne d'orientation
  cylindre(bas, 0.5, 0.04, MAT.acierSombre, 'y', 0, 0.6, ZP - ZC, { seg: 36 });

  // lame de remblayage (devant) : tôle cintrée, bras, vérin
  const lame = groupe(g, 0, 0, 0, 'lame');
  profil(lame, [[0.6, 0.0], [0.67, 0.0], [0.7, 0.08], [0.69, 0.24], [0.64, 0.38], [0.6, 0.42], [0.57, 0.42], [0.57, 0.36], [0.62, 0.24], [0.63, 0.1]], 1.96, N, { arrondi: 0.01 });
  boite(lame, 1.96, 0.03, 0.09, MAT.acier, 0, 0.018, 0.665, 0.004); // lame d'usure
  for (const s of [-1, 1]) {
    boite(lame, 0.03, 0.4, 0.14, N, s * 0.965, 0.21, 0.63, 0.006); // joues
    profil(lame, [[-0.42, 0.28], [-0.3, 0.4], [0.6, 0.3], [0.6, 0.1], [0.3, 0.1]], 0.07, N, { x: s * 0.44, arrondi: 0.015 }); // bras
    boite(lame, 0.07, 0.2, 0.05, N, s * 0.44, 0.22, 0.585, 0.008);
  }
  boite(lame, 0.95, 0.07, 0.07, N, 0, 0.26, 0.3, 0.015); // entretoise des bras
  verin(lame, [0, 0.5, -0.38], [0, 0.3, 0.56], 0.045, N, { part: 0.5 });

  // ---------------------------------------------------------------- tourelle (origine : centre de rotation, dessus des chenilles)
  const haut = groupe(g, 0, 0.62, ZP);
  haut.userData.tourelle = true; // le nouveau 2D garde la tourelle à part (elle tourne sur le plan)
  haut.rotation.y = (Number(tourelle) || 0) * Math.PI / 180; // tourelle tournée comme sur le plan
  const L = 0.9; // demi-largeur
  // plateau, contrepoids arrondi (gris), capot arrière (jaune)
  dessus(haut, [[-L, 0.8], [-L, -0.15], ...arcArriere(L, 0.93, -0.15).slice(1, -1), [L, -0.15], [L, 0.8]], 0.1, N, { y: 0, arrondi: 0.02 });
  dessus(haut, [[-L, -0.15], ...arcArriere(L, 0.93, -0.15).slice(1, -1), [L, -0.15], [L, -0.5], [0.55, -0.72], [-0.55, -0.72], [-L, -0.5]], 0.42, G, { y: 0.08, arrondi: 0.05 }); // contrepoids (bandeau arrière)
  dessus(haut, [[-L + 0.02, -0.6], ...arcArriere(L - 0.02, 0.44, -0.62, 48).slice(1, -1), [L - 0.02, -0.6], [L - 0.02, -0.62]], 0.5, J, { y: 0.48, arrondi: 0.06 }); // capot moteur arrière
  plaque(haut, 0.9, 0.3, grilleFentes(couleur, 6), 0, 0.75, -1.068, Math.PI); // grille arrière
  for (const s of [-1, 1]) boite(haut, 0.16, 0.06, 0.02, MAT.feuRouge, s * 0.6, 0.38, -0.99, 0.006).rotation.y = s * -0.75; // feux
  cylindre(haut, 0.035, 0.22, MAT.acierSombre, 'y', -0.6, 1.08, -0.85, { seg: 12 }); // échappement
  // côté droit (x < 0) : capot latéral en gradins (réservoirs), trappe, main courante
  boite(haut, 0.64, 0.62, 0.72, J, -0.57, 0.4, -0.26, 0.05);
  boite(haut, 0.64, 0.42, 0.66, J, -0.57, 0.3, 0.42, 0.05);
  boite(haut, 0.5, 0.012, 0.5, JF, -0.57, 0.714, -0.26, 0.004); // trappe
  plaque(haut, 0.5, 0.36, grilleFentes(couleur, 6), -0.892, 0.42, -0.26, -Math.PI / 2);
  cylindre(haut, 0.04, 0.04, N, 'y', -0.6, 0.53, 0.5, { seg: 12 }); // bouchon de réservoir
  boite(haut, 0.02, 0.03, 0.1, N, -0.895, 0.36, 0.42, 0.005); // poignée du coffre
  mainCourante(haut, [[-0.86, 0.51, 0.72], [-0.86, 0.95, 0.66], [-0.86, 1.0, 0.1], [-0.86, 0.71, 0.06]], { mat: N, rayon: 0.013 });

  // cabine (x > 0)
  const C = 0.33;
  boite(haut, 1.0, 0.1, 1.42, N, C, 0.13, 0.1, 0.02); // socle
  cabine(haut, {
    x: C, largeur: 0.98, mat: J, allege: 0.86, montant: 0.055,
    cote: [[-0.6, 0.18], [0.78, 0.18], [0.82, 0.9], [0.66, 1.78], [0.5, 1.88], [-0.6, 1.88]],
    faces: ['vide', 'verre', 'verre', 'toit', 'toit', 'verre'], siegeZ: -0.02, siegeY: 0.2,
  });
  boite(haut, 0.88, 0.04, 0.95, peinture('#e9e9e4', { rugosite: 0.5, vernis: 0.2 }), C, 1.92, -0.08, 0.015); // toit clair
  for (const s of [-1, 1]) phareTravail(haut, C + s * 0.3, 1.95, 0.52, [0, -0.3, 1], 0.09);
  gyrophare(haut, C + 0.3, 1.94, -0.45);
  barre(haut, [C - 0.1, 0.92, 0.84], [C + 0.2, 1.6, 0.72], 0.012, N, { rond: true }); // essuie-glace
  boite(haut, 0.02, 0.03, 0.12, N, C + 0.5, 0.8, 0.5, 0.005); // poignée de porte
  boite(haut, 0.008, 1.4, 0.01, N, C + 0.494, 1.0, 0.1, 0.002); // joint de porte
  mainCourante(haut, [[C + 0.51, 0.35, 0.66], [C + 0.55, 0.4, 0.66], [C + 0.55, 1.15, 0.72], [C + 0.51, 1.2, 0.72]], { mat: N, rayon: 0.011 });
  retroviseur(haut, C + 0.46, 1.45, 0.72, 1, { portee: 0.08 });
  marche(haut, 0.26, 0.16, C + 0.28, 0.02, 0.9, { h: 0.01, mat: N });

  // ---------------------------------------------------------------- équipement : pivot de flèche, flèche, balancier, godet
  const X0 = -0.13; // plan de la flèche (un peu à droite du milieu, comme sur le bloc)
  const PZ = 0.98, FY = 0.36; // axe vertical du pivot (z), hauteur du pied de flèche
  // chapes fixes de la tourelle (deux oreilles) + pivot (pièce moulée qui tourne à gauche / à droite)
  for (const y of [0.1, 0.52]) boite(haut, 0.34, 0.06, 0.34, N, X0, y, PZ - 0.1, 0.02);
  cylindre(haut, 0.05, 0.56, MAT.acier, 'y', X0, 0.31, PZ - 0.02, { seg: 14 });
  const pivot = groupe(haut, 0, 0, 0, 'pivot');
  for (const s of [-1, 1]) profil(pivot, [[PZ - 0.1, 0.14], [PZ + 0.34, 0.1], [PZ + 0.4, 0.2], [PZ + 0.22, 0.5], [PZ + 0.02, 0.5], [PZ - 0.1, 0.4]], 0.045, J, { x: X0 + s * 0.13, arrondi: 0.012 });
  boite(pivot, 0.22, 0.3, 0.12, J, X0, 0.3, PZ - 0.04, 0.03);
  const FZ = PZ + 0.1, alpha = ((brasDeplie ? 58 : 30) * Math.PI) / 180, ca = Math.cos(alpha), sa = Math.sin(alpha), LB = 2.85, ks = 2.6 / 2.85; // flèche de 2,60 m (dessinée pour 2,85 m puis réduite en longueur)
  const Bp = (s, n) => [FZ + s * ks * ca - n * sa, FY + s * ks * sa + n * ca]; // point de la flèche : s le long de la corde, n au-dessus
  axe(haut, X0, FY, FZ, 0.34, 0.035);
  // flèche (col de cygne)
  const fleche = [[-0.1, -0.09], [-0.12, 0.05], [-0.05, 0.13], [0.4, 0.28], [0.95, 0.5], [1.25, 0.56], [1.6, 0.5], [2.3, 0.24], [2.8, 0.12], [2.93, 0.06], [2.96, -0.03], [2.9, -0.11], [2.6, -0.07], [1.9, 0.04], [1.25, 0.16], [0.6, 0.02], [0.1, -0.1]];
  profil(haut, fleche.map(([s, n]) => Bp(s, n)), 0.2, J, { x: X0, arrondi: 0.02 });
  for (const s of [-1, 1]) {
    profil(haut, [[0.95, 0.04], [1.45, 0.1], [1.35, 0.3], [1.05, 0.3]].map(([a, b]) => Bp(a, b)), 0.025, JF, { x: X0 + s * 0.11, arrondi: 0.006 }); // chape du vérin de flèche
    profil(haut, [[1.3, 0.5], [1.7, 0.44], [1.6, 0.68], [1.46, 0.7]].map(([a, b]) => Bp(a, b)), 0.025, J, { x: X0 + s * 0.07, arrondi: 0.006 }); // chape du vérin de balancier
    profil(haut, [[2.68, 0.15], [2.98, 0.07], [3.0, -0.03], [2.93, -0.12], [2.7, -0.09]].map(([a, b]) => Bp(a, b)), 0.03, J, { x: X0 + s * 0.105, arrondi: 0.008 }); // fourche du bout
  }
  // vérin de flèche (un seul, sous la flèche) avec sa tôle de protection
  { const pied = [PZ + 0.33, 0.17], tete = Bp(1.2, 0.14);
    verin(haut, [X0, pied[1], pied[0]], [X0, tete[1], tete[0]], 0.06, J, { part: 0.55 });
    axe(haut, X0, tete[1], tete[0], 0.26, 0.03); axe(haut, X0, pied[1], pied[0], 0.3, 0.03); }
  // balancier
  const T = Bp(LB, 0), th = ((brasDeplie ? 38 : -6) * Math.PI) / 180, st = Math.sin(th), ct = Math.cos(th), LS = 1.55;
  const Sp = (s, n) => [T[0] + s * st + n * ct, T[1] - s * ct + n * st]; // s vers le godet, n vers l'avant
  const bal = [[-0.42, 0.07], [-0.12, 0.17], [0.18, 0.17], [1.5, 0.08], [1.62, 0.01], [1.55, -0.08], [0.25, -0.17], [0.0, -0.17], [-0.3, -0.1], [-0.46, -0.05], [-0.47, 0.02]];
  profil(haut, bal.map(([s, n]) => Sp(s, n)), 0.16, J, { x: X0, arrondi: 0.018 });
  for (const s of [-1, 1]) profil(haut, [[-0.25, 0.14], [0.12, 0.16], [0.04, 0.3], [-0.12, 0.3]].map(([a, b]) => Sp(a, b)), 0.022, J, { x: X0 + s * 0.05, arrondi: 0.006 }); // chape du vérin de godet
  axe(haut, X0, T[1], T[0], 0.27, 0.035);
  { const a = Bp(1.5, 0.62), b = Sp(-0.4, 0.01); verin(haut, [X0, a[1], a[0]], [X0, b[1], b[0]], 0.055, J, { part: 0.6 }); } // vérin de balancier
  // godet (le grand godet, réduit) et biellettes
  const Bg = Sp(LS, 0), k = 0.63;
  // inclinaison du godet : juste ce qu'il faut pour que le bout des dents touche le sol (la tourelle est à 0,62 m)
  const tg = brasDeplie ? (-44 * Math.PI) / 180 : Math.atan2(1.273, 0.95) - Math.acos(Math.min(1, (Bg[1] + 0.62 - 0.03) / k / Math.hypot(1.273, 0.95)));
  const god = godetPelle(haut, 0.95, { profondeur: 1.0, hauteur: 0.92, dents: 4, mat: N });
  god.position.set(X0, Bg[1], Bg[0]); god.rotation.x = tg; god.scale.setScalar(k);
  const Gp = (z, y) => [Bg[0] + (y * Math.sin(tg) + z * Math.cos(tg)) * k, Bg[1] + (y * Math.cos(tg) - z * Math.sin(tg)) * k];
  const oreille = Gp(0.42, 0.04), K = Sp(1.25, 0.34), pivotB = Sp(1.3, 0.05);
  for (const s of [-1, 1]) barre(haut, [X0 + s * 0.1, pivotB[1], pivotB[0]], [X0 + s * 0.1, K[1], K[0]], 0.05, J, { section: [0.02, 0.06] }); // biellettes
  barre(haut, [X0, K[1], K[0]], [X0, oreille[1], oreille[0]], 0.07, J, { section: [0.14, 0.06] }); // bielle du godet
  axe(haut, X0, K[1], K[0], 0.26, 0.025); axe(haut, X0, oreille[1], oreille[0], 0.26, 0.025); axe(haut, X0, Bg[1], Bg[0], 0.26, 0.03); axe(haut, X0, pivotB[1], pivotB[0], 0.26, 0.022);
  { const a = Sp(-0.05, 0.26); verin(haut, [X0, a[1], a[0]], [X0, K[1], K[0]], 0.045, J, { part: 0.56 }); } // vérin de godet
  // tuyaux le long de la flèche, flexibles au pied et au balancier
  for (const s of [-1, 1]) {
    const x = X0 + s * 0.06;
    const suivre = [[0.4, 0.3], [0.95, 0.52], [1.25, 0.58], [1.6, 0.52], [2.3, 0.26], [2.6, 0.19]].map(([a, b]) => { const p = Bp(a, b + 0.02); return [x, p[1], p[0]]; });
    tube(haut, suivre, 0.011, MAT.acierSombre, { lisse: 0.3, seg: 6 });
    const p0 = Bp(0.4, 0.32), p1 = Bp(2.6, 0.21), q = Sp(-0.15, 0.19), q2 = Sp(0.12, 0.18);
    flexible(haut, [[x * 1.5 - 0.2 * s * 0, 0.45, PZ - 0.2], [x, 0.62, PZ + 0.02], [x, p0[1] + 0.05, p0[0] - 0.08], [x, p0[1], p0[0]]], 0.012);
    flexible(haut, [[x, p1[1], p1[0]], [x, p1[1] + 0.14, p1[0] + 0.18], [x * 0.95, q[1] + 0.06, q[0] + 0.08], [x * 0.95, q2[1], q2[0] + 0.015]], 0.012);
  }
  void toleLarmee;
  return patiner(g, { hauteur: 1.1, force: 0.5 });
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Pelle Chenille 5t',
  machine: 'Mini-pelle de 5 t (type Kubota U55), aux dimensions de ton bloc',
  creer,
};
