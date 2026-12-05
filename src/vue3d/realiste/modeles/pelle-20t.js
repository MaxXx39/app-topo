// Pelle sur chenilles 20 t (bloc « Pelle Chenille 20T », 2,50 × 8,12 m). Modèle réaliste d'après une pelle de 20 à 22 t
// courante (type Cat 320) ramenée à l'encombrement du bloc 2D : chenilles de 4,00 m, largeur 2,50 m, rayon arrière 2,10 m,
// portée 6,02 m. Pose : flèche levée d'environ 22°, balancier presque vertical, godet posé au sol. Avant (godet) vers +z.
// Cabine à gauche du conducteur (x > 0), comme sur le bloc. Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { couleurEngins } from '../couleurs-engins.js';
import { MAT, peinture, nuancer, grilleFentes, grilleTrous, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, profil, dessus, plaque, patiner } from '../formes.js';
import { gardeBoue, toleProfil, arcProfil } from './commun-lot-a.js';
import { roue, chenille, verin, flexible, axe, cabine, phareTravail, gyrophare, retroviseur, marche, mainCourante, godetPelle } from '../pieces.js';

// Bras déplié, comme pour charger un camion : flèche levée, balancier tendu vers l'avant, godet refermé (degrés). À VALIDER.
const POSE_DEPLIEE = { fleche: 55, balancier: 40, godet: -41.5 };

function creer({ couleur = couleurEngins(), pneus = false, tourelle = 0, brasDeplie = false } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.9)), G = MAT.grisEngin, N = MAT.chassis;
  const ZP = pneus ? -1.88 : -1.96; // centre de rotation de la tourelle (z)
  const YH = pneus ? 1.22 : 1.0; // hauteur du dessous de la tourelle (la pelle sur pneus est plus haute)

  // ---------------------------------------------------------------- châssis inférieur
  const bas = groupe(g, 0, 0, ZP);
  if (pneus) { // châssis sur pneus : 2 ponts à roues jumelées, lame derrière, 2 stabilisateurs devant
    const RP = 0.53, E = 1.38;
    profil(bas, [[-1.9, 0.62], [-1.9, 1.0], [1.9, 1.0], [1.9, 0.62], [1.2, 0.5], [-1.2, 0.5]], 1.02, N, { arrondi: 0.05 }); // caisson central
    cylindre(bas, 0.66, 0.14, N, 'y', 0, 1.1, 0, { seg: 40 }); // couronne d'orientation
    cylindre(bas, 0.7, 0.05, MAT.acierSombre, 'y', 0, 1.19, 0, { seg: 40 });
    for (const sz of [-1, 1]) {
      cylindre(bas, 0.14, 1.9, N, 'x', 0, RP, sz * E, { seg: 14 }).userData.plan = false; // pont
      boite(bas, 0.5, 0.36, 0.44, N, 0, RP + 0.02, sz * E, 0.1).userData.plan = false; // nez de pont
      for (const s of [-1, 1]) {
        roue(bas, RP, 0.29, s * 0.98, sz * E, { cote: s, sculpture: 'chantier', jante: 'creuse', jumelee: true, couleurJante: JF });
        gardeBoue(bas, s * 0.98, sz * E, RP + 0.09, 20, 160, 0.64, N, { y: RP });
      }
    }
    for (const s of [-1, 1]) { // coffres à outils et marches entre les roues
      boite(bas, 0.3, 0.36, 1.1, J, s * 0.68, 0.84, 0, 0.03);
      marche(bas, 0.5, 0.26, s * 0.98, 0.62, 0, { h: 0.02 }); marche(bas, 0.5, 0.26, s * 0.98, 0.98, 0, { h: 0.02 });
    }
    // lame de nivellement (derrière) : tablier cintré, lame d'usure, 2 bras et leur vérin
    const lame = groupe(bas, 0, 0, -2.22, 'lame');
    profil(lame, toleProfil(arcProfil(0.35, 0.42, 0.45, 150, 215, 10), 0.03), 2.55, J, { arrondi: 0.004 });
    boite(lame, 2.55, 0.1, 0.03, MAT.acierSombre, 0, 0.13, -0.03, 0.004); // lame d'usure
    for (const s of [-1, 1]) {
      boite(lame, 0.04, 0.5, 0.2, J, s * 1.26, 0.4, 0.02, 0.01); // joue
      profil(lame, [[0.0, 0.3], [0.0, 0.48], [0.52, 0.86], [0.52, 0.66]], 0.08, N, { x: s * 0.42, arrondi: 0.02 }); // bras
      verin(lame, [s * 0.26, 0.42, 0.02], [s * 0.26, 0.98, 0.44], 0.045, N, { part: 0.6 });
    }
    // stabilisateurs (devant) : bras qui descend vers le dehors, patin articulé, vérin
    for (const s of [-1, 1]) {
      const st = groupe(bas, s * 0.5, 0, 1.94, 'stabilisateur');
      barre(st, [0, 0.82, 0], [s * 0.6, 0.2, 0], 0.16, N, { section: [0.16, 0.2] });
      boite(st, 0.3, 0.3, 0.3, N, 0, 0.82, 0, 0.04);
      boite(st, 0.56, 0.05, 0.62, N, s * 0.62, 0.035, 0, 0.012); // patin
      for (const k of [-1, 1]) boite(st, 0.22, 0.14, 0.03, N, s * 0.62, 0.12, k * 0.12, 0.01);
      verin(st, [0, 0.98, 0.0], [s * 0.5, 0.42, 0.0], 0.045, N, { part: 0.62 });
    }
  } else {
    for (const s of [-1, 1]) chenille(bas, s * 0.95, { entraxe: 3.2, rayonBarbotin: 0.36, rayonFolle: 0.33, largeur: 0.6, cote: s, couleur: N });
    boite(bas, 1.3, 0.42, 1.5, N, 0, 0.6, 0, 0.05); // caisson central
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) profil(bas, [[sz * 0.3, 0.42], [sz * 1.25, 0.36], [sz * 1.25, 0.62], [sz * 0.3, 0.8]], 0.5, N, { x: sx * 0.62, arrondi: 0.03 }); // bras en X vers les longerons
    cylindre(bas, 0.66, 0.14, N, 'y', 0, 0.88, 0, { seg: 40 }); // couronne d'orientation
    cylindre(bas, 0.7, 0.05, MAT.acierSombre, 'y', 0, 0.97, 0, { seg: 40 });
    for (const s of [-1, 1]) marche(bas, 0.5, 0.2, s * 0.95, 0.83, 0.55, { h: 0.01 }); // marche sur le longeron
  }
  // ---------------------------------------------------------------- tourelle
  const haut = groupe(g, 0, YH, ZP);
  haut.userData.tourelle = true; // le nouveau 2D garde la tourelle à part (elle tourne sur le plan)
  haut.rotation.y = (Number(tourelle) || 0) * Math.PI / 180; // tourelle tournée comme sur le plan (degrés, sens inverse des aiguilles vu de dessus)
  // plateau (tôle de fond) et jupes jaunes
  dessus(haut, [[-1.22, 1.3], [-0.45, 1.3], [-0.45, 0.95], [0.25, 0.95], [0.25, 1.32], [1.22, 1.32], [1.22, -1.5], [-1.22, -1.5]], 0.14, N, { y: 0, arrondi: 0.02 });
  boite(haut, 0.05, 0.3, 2.75, J, -1.225, 0.2, -0.13, 0.015); // jupe droite
  boite(haut, 0.05, 0.14, 1.0, J, 1.225, 0.1, -1.0, 0.015); // jupe gauche, derrière la cabine

  // contrepoids : forme arrondie vue de dessus, deux étages, gris
  { const f = [[-1.25, -1.45], [-1.25, -1.62]]; for (let i = 0; i <= 40; i++) { const a = Math.PI + (Math.PI * i) / 40; f.push([Math.cos(a) * 1.25, -1.62 + Math.sin(a) * 0.48]); } f.push([1.25, -1.62], [1.25, -1.45]);
    dessus(haut, f, 0.62, G, { y: 0.06, arrondi: 0.05 });
    const f2 = f.map(([x, z]) => [x * 0.985, z < -1.5 ? z + 0.03 : z]);
    dessus(haut, f2, 0.5, G, { y: 0.66, arrondi: 0.06 });
    for (const s of [-1, 1]) { cylindre(haut, 0.05, 0.03, MAT.acierSombre, 'y', s * 0.55, 1.18, -1.8, { seg: 12 }); boite(haut, 0.2, 0.07, 0.02, MAT.feuRouge, s * 0.95, 0.9, -2.0, 0.006).rotation.y = s * -0.42; }
    boite(haut, 0.12, 0.08, 0.08, MAT.plastique, 0, 1.13, -2.06, 0.02); // caméra de recul
  }
  // capot moteur : deux étages, grilles, trappes
  profil(haut, [[-1.48, 0.14], [-0.52, 0.14], [-0.52, 1.22], [-0.62, 1.3], [-1.48, 1.3]], 2.46, J, { arrondi: 0.035 });
  boite(haut, 1.5, 0.08, 0.8, JF, -0.3, 1.33, -1.0, 0.03); // capot relevable
  plaque(haut, 1.3, 0.6, grilleTrous('#2a2d30'), -0.3, 1.372, -1.0, 0, -Math.PI / 2);
  for (const s of [-1, 1]) { // portes latérales à persiennes
    plaque(haut, 0.8, 0.62, grilleFentes(couleur, 9), s * 1.232, 0.82, -1.0, s * Math.PI / 2);
    boite(haut, 0.012, 0.9, 0.012, N, s * 1.232, 0.75, -0.55, 0.002);
    boite(haut, 0.02, 0.03, 0.12, N, s * 1.24, 0.5, -0.68, 0.006); // poignée
  }
  tube(haut, [[-0.85, 1.3, -1.25], [-0.85, 1.72, -1.25], [-0.85, 1.86, -1.3], [-0.85, 1.9, -1.42]], 0.055, MAT.acierSombre, { lisse: 0.3, seg: 12 }); // échappement
  cylindre(haut, 0.075, 0.3, MAT.chrome, 'y', -0.85, 1.5, -1.25, { seg: 16 });
  cylindre(haut, 0.09, 0.16, N, 'y', 0.75, 1.42, -1.2, { seg: 16 }); cylindre(haut, 0.11, 0.05, N, 'y', 0.75, 1.52, -1.2, { seg: 16 }); // préfiltre à air

  // côté droit : réservoir, coffre à outils en gradins, marches et mains courantes
  boite(haut, 0.78, 0.86, 1.0, J, -0.84, 0.57, -0.02, 0.035); // réservoir hydraulique / gasoil
  cylindre(haut, 0.06, 0.05, N, 'y', -0.95, 1.02, 0.2, { seg: 14 }); // bouchon
  boite(haut, 0.78, 0.5, 0.72, J, -0.84, 0.39, 0.92, 0.035); // coffre avant
  boite(haut, 0.012, 0.36, 0.012, N, -1.232, 0.4, 0.9, 0.002);
  plaque(haut, 0.6, 0.5, toleLarmee('#3a3e42'), -0.84, 0.642, 0.92, 0, -Math.PI / 2);
  marche(haut, 0.3, 0.16, -0.84, 0.3, 1.36, { h: 0.01, mat: N });
  mainCourante(haut, [[-1.2, 0.64, 1.25], [-1.2, 1.25, 1.2], [-1.2, 1.45, 0.5], [-1.2, 1.9, 0.4], [-1.2, 1.9, -0.5], [-1.2, 1.3, -0.52]], { mat: N });
  mainCourante(haut, [[-1.18, 1.3, -0.6], [-1.18, 1.75, -0.62], [-1.18, 1.75, -1.4], [-1.18, 1.3, -1.42]], { mat: N });
  retroviseur(haut, -1.2, 1.75, 0.7, -1, { portee: 0.08 });

  // cabine (à gauche du conducteur : x > 0)
  const C = 0.74; // axe de la cabine
  boite(haut, 1.0, 0.16, 1.84, N, C, 0.2, 0.4, 0.03); // socle de cabine (silentblocs)
  cabine(haut, {
    x: C, largeur: 0.98, mat: J, allege: 1.02, montant: 0.065,
    cote: [[-0.5, 0.28], [1.3, 0.28], [1.33, 1.05], [1.12, 1.88], [0.9, 1.95], [-0.5, 1.95]],
    faces: ['vide', 'verre', 'verre', 'toit', 'toit', 'verre'], siegeZ: 0.22, siegeY: 0.3,
  });
  boite(haut, 0.9, 0.05, 1.2, peinture('#e9e9e4', { rugosite: 0.5, vernis: 0.2 }), C, 2.0, 0.15, 0.02); // toit clair
  boite(haut, 0.5, 0.012, 0.6, MAT.verre, C, 2.03, 0.55, 0.002).castShadow = false; // lanterneau
  for (const s of [-1, 1]) phareTravail(haut, C + s * 0.3, 2.05, 1.02, [0, -0.25, 1]);
  gyrophare(haut, C + 0.3, 2.02, -0.35);
  barre(haut, [C - 0.1, 1.05, 1.36], [C + 0.25, 1.75, 1.2], 0.014, N, { rond: true }); // essuie-glace
  boite(haut, 0.02, 0.035, 0.14, N, C + 0.5, 0.95, 0.95, 0.006); // poignée de porte
  boite(haut, 0.008, 1.5, 0.012, N, C + 0.494, 1.1, 0.35, 0.002); // joint de porte
  mainCourante(haut, [[C + 0.52, 0.45, 1.12], [C + 0.56, 0.5, 1.12], [C + 0.56, 1.3, 1.2], [C + 0.52, 1.35, 1.2]], { mat: N, rayon: 0.013 });
  retroviseur(haut, C + 0.46, 1.6, 1.2, 1, { portee: 0.1 });
  marche(haut, 0.28, 0.2, C + 0.3, 0.02, 1.42, { h: 0.01, mat: N });

  // ---------------------------------------------------------------- équipement : flèche, balancier, godet
  const FZ = 0.35, FY = 0.78, alpha = ((brasDeplie ? POSE_DEPLIEE.fleche : 22.9) * Math.PI) / 180, ca = Math.cos(alpha), sa = Math.sin(alpha), LB = 5.1;
  const Bp = (s, n) => [FZ + s * ca - n * sa, FY + s * sa + n * ca]; // point de la flèche : s le long de la corde, n au-dessus
  // chape du pied de flèche (deux flasques) et pieds des vérins
  for (const s of [-1, 1]) profil(haut, [[-0.35, 0.14], [1.05, 0.14], [1.05, 0.42], [0.55, 0.98], [0.15, 0.98], [-0.35, 0.5]], 0.05, J, { x: -0.05 + s * 0.27, arrondi: 0.012 });
  axe(haut, -0.05, FY, FZ, 0.66, 0.05);
  // flèche monobloc (col de cygne) : caisson
  const fleche = [[-0.16, -0.14], [-0.2, 0.06], [-0.1, 0.2], [0.6, 0.44], [1.5, 0.78], [2.05, 0.92], [2.6, 0.86], [4.0, 0.42], [4.95, 0.2], [5.2, 0.13], [5.27, -0.02], [5.2, -0.16], [5.0, -0.2], [4.4, -0.1], [3.2, 0.1], [2.0, 0.26], [0.9, 0.06], [0.1, -0.16]];
  profil(haut, fleche.map(([s, n]) => Bp(s, n)), 0.4, J, { x: -0.05, arrondi: 0.03 });
  // renforts soudés (plats) sur les flancs, chapes des vérins
  for (const s of [-1, 1]) {
    profil(haut, [[1.6, 0.2], [2.4, 0.2], [2.25, 0.5], [1.75, 0.5]].map(([a, b]) => Bp(a, b)), 0.03, JF, { x: -0.05 + s * 0.21, arrondi: 0.008 });
    profil(haut, [[2.15, 0.84], [2.75, 0.78], [2.62, 1.1], [2.42, 1.14]].map(([a, b]) => Bp(a, b)), 0.035, J, { x: -0.05 + s * 0.12, arrondi: 0.008 }); // chape du vérin de balancier
    profil(haut, [[4.75, 0.24], [5.3, 0.14], [5.34, -0.04], [5.22, -0.2], [4.8, -0.16]].map(([a, b]) => Bp(a, b)), 0.045, J, { x: -0.05 + s * 0.2, arrondi: 0.01 }); // fourche du bout
  }
  // vérins de flèche (deux)
  const piedV = [0.95, 0.42], teteV = Bp(2.0, 0.34);
  for (const s of [-1, 1]) verin(haut, [-0.05 + s * 0.32, piedV[1], piedV[0]], [-0.05 + s * 0.27, teteV[1], teteV[0]], 0.078, J, { part: 0.52 });
  axe(haut, -0.05, teteV[1], teteV[0], 0.72, 0.045);
  axe(haut, -0.05, piedV[1], piedV[0], 0.78, 0.045);
  // balancier
  const T = Bp(LB, 0), th = ((brasDeplie ? POSE_DEPLIEE.balancier : -1.5) * Math.PI) / 180, st = Math.sin(th), ct = Math.cos(th), LS = 2.6;
  const Sp = (s, n) => [T[0] + s * st + n * ct, T[1] - s * ct + n * st]; // s vers le godet, n vers l'avant (côté vérin de godet)
  const bal = [[-0.72, 0.12], [-0.2, 0.3], [0.3, 0.29], [2.55, 0.13], [2.72, 0.02], [2.62, -0.13], [0.4, -0.29], [0.0, -0.29], [-0.5, -0.17], [-0.78, -0.08], [-0.8, 0.04]];
  profil(haut, bal.map(([s, n]) => Sp(s, n)), 0.3, J, { x: -0.05, arrondi: 0.025 });
  for (const s of [-1, 1]) profil(haut, [[-0.42, 0.24], [0.2, 0.28], [0.06, 0.5], [-0.2, 0.5]].map(([a, b]) => Sp(a, b)), 0.03, J, { x: -0.05 + s * 0.09, arrondi: 0.008 }); // chape du vérin de godet
  axe(haut, -0.05, T[1], T[0], 0.5, 0.05);
  // vérin de balancier (sur le dos de la flèche)
  { const a = Bp(2.5, 1.02), b = Sp(-0.68, 0.02); verin(haut, [-0.05, a[1], a[0]], [-0.05, b[1], b[0]], 0.085, J, { part: 0.6 }); }
  // godet et biellettes
  const Bg = Sp(LS, 0), tg = brasDeplie ? (POSE_DEPLIEE.godet * Math.PI) / 180 : 0;
  const god = godetPelle(haut, 0.95, { profondeur: 1.0, hauteur: 0.92, dents: 5, mat: N });
  god.position.set(-0.05, Bg[1], Bg[0]); god.rotation.x = tg;
  const Gp = (z, y) => [Bg[0] + y * Math.sin(tg) + z * Math.cos(tg), Bg[1] + y * Math.cos(tg) - z * Math.sin(tg)];
  const oreille = Gp(0.42, 0.04), K = Sp(2.12, 0.56), pivotB = Sp(2.2, 0.08);
  for (const s of [-1, 1]) {
    barre(haut, [-0.05 + s * 0.19, pivotB[1], pivotB[0]], [-0.05 + s * 0.19, K[1], K[0]], 0.07, J, { section: [0.03, 0.09] }); // biellettes du balancier
  }
  barre(haut, [-0.05, K[1], K[0]], [-0.05, oreille[1], oreille[0]], 0.1, J, { section: [0.22, 0.09] }); // bielle du godet
  axe(haut, -0.05, K[1], K[0], 0.46, 0.04); axe(haut, -0.05, oreille[1], oreille[0], 0.44, 0.04); axe(haut, -0.05, Bg[1], Bg[0], 0.44, 0.045); axe(haut, -0.05, pivotB[1], pivotB[0], 0.46, 0.035);
  { const a = Sp(-0.08, 0.42); verin(haut, [-0.05, a[1], a[0]], [-0.05, K[1], K[0]], 0.07, J, { part: 0.56 }); }
  // flexibles et tuyaux le long de la flèche et du balancier
  for (const s of [-1, 1]) {
    const x = -0.05 + s * 0.13;
    const suivre = [[0.55, 0.47], [1.5, 0.81], [2.05, 0.95], [2.6, 0.89], [4.0, 0.45], [4.7, 0.29]].map(([a, b]) => { const p = Bp(a, b + 0.03); return [x, p[1], p[0]]; });
    tube(haut, suivre, 0.016, MAT.acierSombre, { lisse: 0.3, seg: 6 });
    const p0 = Bp(0.55, 0.5), p1 = Bp(4.7, 0.32), q = Sp(-0.3, 0.33), q2 = Sp(0.2, 0.31);
    flexible(haut, [[x * 1.6 + 0.03, 0.75, 0.3], [x * 1.3, 1.0, 0.42], [x, p0[1] + 0.06, p0[0] - 0.1], [x, p0[1], p0[0]]], 0.017);
    flexible(haut, [[x, p1[1], p1[0]], [x, p1[1] + 0.22, p1[0] + 0.3], [x * 0.9, q[1] + 0.1, q[0] + 0.12], [x * 0.9, q2[1], q2[0] + 0.02]], 0.017);
  }
  patiner(g, { hauteur: 1.3, force: 0.5 });
  if (!pneus) return g;
  const tourne = new THREE.Group(); g.rotation.y = -Math.PI / 2; tourne.add(g); // le bloc « Pelle Pneu » est couché : flèche vers −x
  return tourne;
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Pelle Chenille 20T',
  machine: 'Pelle sur chenilles de 20 à 22 t (type Cat 320), ramenée aux dimensions de ton bloc',
  creer,
};

export const variantes = [{ plan2D: 'nouveau', cle: 'base:Pelle Pneu', machine: 'Pelle sur pneus de 16 à 18 t (type Liebherr A 918 / Cat M318) : roues jumelées, lame et stabilisateurs, aux dimensions de ton bloc', creer: (o = {}) => creer({ ...o, pneus: true }) }];
