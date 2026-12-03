// Chargeuse sur pneus (bloc « Chargeuse », 6,35 × 1,88 m, dessiné COUCHÉ : godet à droite, donc l'avant de la machine est
// vers +x). Modèle réaliste d'après une chargeuse compacte articulée courante (type Liebherr L 506 / Volvo L30), allongée
// aux dimensions du bloc : 4 roues à gros pavés, articulation centrale, cabine vitrée derrière l'articulation, bras de
// levage avec cinématique en Z (un vérin de cavage, un levier, une bielle), deux vérins de levage, godet large à lame
// posé au sol, capot moteur à grilles, contrepoids, garde-boue, échelle, phares, gyrophare.
// La machine est construite « avant vers +z » dans un groupe, puis ce groupe est tourné d'un quart de tour (avant vers +x).
// Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes, grilleTrous } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, dessus, plaque, sphere, patiner } from '../formes.js';
import { roue, verin, flexible, axe, cabine, phareTravail, gyrophare, retroviseur, mainCourante, feuArriere } from '../pieces.js';
import { arcDessus, volant, echelle, toleProfil, gardeBoue, phareRoute } from './commun-lot-a.js';

function creer({ couleur = COULEUR_PERRIN } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.9)), G = MAT.grisEngin, N = MAT.chassis;
  const m = groupe(g, 0, 0, 0); // la machine, avant vers +z
  m.rotation.y = Math.PI / 2; // … puis tournée : avant vers +x, comme le bloc
  const R = 0.58, W = 0.42, XR = 0.72; // roue : rayon, largeur, demi-voie
  const ZAV = 0.95, ZAR = -1.55, ZART = -0.25; // essieu avant, essieu arrière, articulation
  const PL = 1.26; // plancher de la cabine (au-dessus des roues)

  // ---------------------------------------------------------------- roues et essieux
  for (const z of [ZAV, ZAR]) {
    for (const s of [-1, 1]) roue(m, R, W, s * XR, z, { cote: s, sculpture: 'chantier', jante: 'creuse' });
    const e = groupe(m, 0, R, z, 'essieu');
    cylindre(e, 0.1, 1.1, N, 'x', 0, 0, 0, { seg: 16 });
    sphere(e, 0.2, N, 0, 0, 0, { ex: 1.1, ey: 1, ez: 1, seg: 16 }); // pont (différentiel)
  }

  // ---------------------------------------------------------------- châssis arrière : caisson, contrepoids, capot moteur
  const ar = groupe(m, 0, 0, 0, 'chassis-arriere');
  const capot = groupe(m, 0, 0, 0, 'capot'), dessusCapot = groupe(m, 0, 0, 0, 'dessus-capot'), ailes = groupe(m, 0, 0, 0, 'garde-boue'), poste = groupe(m, 0, 0, 0, 'poste');
  boite(ar, 0.86, 0.74, 2.4, N, 0, 0.8, -1.62, 0.04); // caisson entre les roues
  boite(ar, 1.24, 0.07, 1.34, N, 0, PL - 0.03, -0.93, 0.015); // plateforme sous la cabine
  for (const y of [0.5, 1.02]) boite(ar, 0.5, 0.07, 0.34, N, 0, y, ZART - 0.1, 0.02); // chapes de l'articulation
  cylindre(ar, 0.05, 0.72, MAT.acier, 'y', 0, 0.76, ZART, { seg: 14 }); // axe de l'articulation
  // contrepoids arrondi (gris)
  dessus(groupe(m, 0, 0, 0, 'contrepoids'), [[-0.9, -2.56], [0.9, -2.56], ...arcDessus(0, -2.84, 0.9, 0.27, 0, -Math.PI, 28)], 0.74, G, { y: 0.5, arrondi: 0.05 });
  boite(ar, 0.5, 0.12, 0.1, N, 0, 0.58, -3.08, 0.02); // crochet d'attelage
  for (const s of [-1, 1]) feuArriere(ar, s * 0.6, 1.05, -3.065, 0.24, 0.11);
  // capot moteur (jaune) : dessus plat, arrière qui redescend
  profil(capot, [[-2.86, 1.22], [-1.48, 1.22], [-1.48, 1.98], [-2.2, 1.98], [-2.72, 1.86], [-2.88, 1.66]], 1.3, J, { arrondi: 0.05 });
  for (const s of [-1, 1]) {
    plaque(capot, 0.86, 0.5, grilleFentes(couleur, 8), s * 0.652, 1.6, -2.18, (s * Math.PI) / 2); // grilles de côté
    boite(capot, 0.012, 0.03, 0.14, N, s * 0.655, 1.3, -2.18, 0.004); // poignée du capot
    gardeBoue(ailes, s * XR, ZAR, R + 0.06, 8, 172, 0.46, J); // garde-boue arrière
  }
  { const p = plaque(capot, 1.0, 0.36, grilleTrous('#2a2d30'), 0, 1.45, -2.885, Math.PI, 0.07); void p; } // calandre du radiateur
  boite(capot, 1.1, 0.012, 0.6, JF, 0, 1.986, -1.85, 0.004); // trappe du dessus
  cylindre(dessusCapot, 0.04, 0.42, MAT.acierSombre, 'y', -0.38, 2.19, -2.3, { seg: 12 }); // échappement
  cylindre(dessusCapot, 0.05, 0.06, MAT.acierSombre, 'z', -0.38, 2.4, -2.33, { seg: 12 });
  cylindre(dessusCapot, 0.085, 0.2, N, 'y', 0.38, 2.08, -2.3, { seg: 16 }); // préfiltre à air
  cylindre(dessusCapot, 0.1, 0.05, MAT.plastiqueGris, 'y', 0.38, 2.2, -2.3, { seg: 16 });
  for (const s of [-1, 1]) verin(ar, [s * 0.3, 0.62, -0.95], [s * 0.3, 0.62, 0.02], 0.04, N, { part: 0.6, oeil: 'y' }); // vérins de direction
  for (const s of [-1, 1]) flexible(ar, [[s * 0.16, 1.08, -0.5], [s * 0.18, 1.2, -0.3], [s * 0.16, 1.06, 0.02]], 0.016);

  // cabine vitrée (sur le châssis arrière, juste derrière l'articulation) et son intérieur
  cabine(poste, {
    largeur: 1.24, mat: J, allege: 1.82, montant: 0.06,
    cote: [[-1.5, PL], [-0.32, PL], [-0.24, 2.02], [-0.44, 2.8], [-0.6, 2.88], [-1.5, 2.88]],
    faces: ['tole', 'verre', 'verre', 'toit', 'toit', 'verre'], siegeZ: -1.02, siegeY: PL + 0.03,
  });
  volant(poste, 0, PL + 0.03, -0.56, { hauteur: 0.62 });
  boite(poste, 1.14, 0.045, 0.86, peinture('#e9e9e4', { rugosite: 0.5, vernis: 0.2 }), 0, 2.92, -1.06, 0.015); // toit clair
  for (const s of [-1, 1]) {
    phareTravail(poste, s * 0.42, 2.94, -0.56, [0, -0.3, 1]);
    phareTravail(poste, s * 0.42, 2.94, -1.5, [0, -0.3, -1]);
    retroviseur(poste, s * 0.62, 2.3, -0.36, s, { grand: true, portee: 0.22 });
  }
  gyrophare(poste, 0.36, 2.945, -1.22);
  barre(poste, [-0.12, 2.06, -0.2], [0.22, 2.7, -0.38], 0.012, N, { rond: true }); // essuie-glace
  boite(poste, 0.02, 0.03, 0.12, N, 0.63, 1.72, -0.55, 0.005); // poignée de porte (à gauche)
  boite(poste, 0.008, 1.5, 0.01, N, 0.624, 2.02, -0.95, 0.002); // joint de porte
  echelle(poste, 0.7, 0.42, -0.62, 0.84, { l: 0.42, n: 3, axe: 'z', mat: N });
  mainCourante(poste, [[0.64, PL + 0.06, -0.31], [0.69, PL + 0.1, -0.31], [0.69, 2.1, -0.28], [0.64, 2.14, -0.28]], { mat: N, rayon: 0.013 });

  // ---------------------------------------------------------------- châssis avant : caisson, tour des bras, garde-boue, phares
  const av = groupe(m, 0, 0, 0, 'chassis-avant'), tour = groupe(m, 0, 0, 0, 'tour');
  boite(av, 0.72, 0.64, 1.62, N, 0, 0.74, 0.7, 0.04);
  for (const y of [0.57, 0.95]) boite(av, 0.46, 0.06, 0.4, N, 0, y, ZART + 0.1, 0.02); // langue de l'articulation
  const A = [0.38, 1.82]; // axe des bras [z, y]
  for (const s of [-1, 1]) {
    profil(tour, [[-0.08, 1.0], [0.95, 1.0], [0.78, 1.42], [0.52, 1.96], [0.2, 1.96], [-0.08, 1.5]], 0.05, J, { x: s * 0.31, arrondi: 0.012 }); // flasques de la tour
    axe(tour, s * 0.37, A[1], A[0], 0.2, 0.045);
    gardeBoue(ailes, s * XR, ZAV, R + 0.06, 35, 178, 0.46, J); // garde-boue avant
    barre(av, [s * 0.36, 1.02, 0.5], [s * 0.6, 1.2, 0.5], 0.04, N);
    boite(av, 0.44, 0.34, 0.012, MAT.caoutchouc, s * XR, 0.5, ZAV - R - 0.07, 0.003); // bavette
    barre(ailes, [s * 0.62, 1.2, 1.2], [s * 0.72, 1.46, 1.3], 0.03, N, { rond: true });
    phareRoute(ailes, s * 0.72, 1.5, 1.32, s);
  }
  boite(tour, 0.62, 0.3, 0.22, J, 0, 1.55, 0.06, 0.03); // traverse de la tour (pied du vérin de cavage)

  // ---------------------------------------------------------------- bras de levage, cinématique en Z, vérins
  const bras = groupe(m, 0, 0, 0, 'bras');
  const B = [2.18, 0.32]; // charnière du godet [z, y]
  const flasque = [[0.22, 1.94], [0.5, 1.96], [1.5, 1.42], [2.1, 0.64], [2.28, 0.4], [2.27, 0.24], [2.12, 0.2], [1.9, 0.5], [1.35, 1.12], [0.55, 1.66], [0.25, 1.7]];
  for (const s of [-1, 1]) {
    profil(bras, flasque, 0.055, J, { x: s * 0.43, arrondi: 0.014 });
    verin(bras, [s * 0.42, 0.76, 0.3], [s * 0.42, 1.14, 1.32], 0.058, J, { part: 0.6 }); // vérins de levage
    axe(bras, s * 0.42, 1.14, 1.32, 0.16, 0.03); axe(bras, s * 0.42, 0.76, 0.3, 0.16, 0.03);
    axe(bras, s * 0.43, B[1], B[0], 0.16, 0.04);
  }
  cylindre(bras, 0.075, 0.84, J, 'x', 0, 1.2, 1.52, { seg: 18 }); // traverse des bras
  const P = [1.66, 1.42], U = [1.48, 2.02], Lv = [1.9, 0.95]; // levier : pivot, bout du haut, bout du bas
  for (const s of [-1, 1]) {
    profil(bras, [[1.46, 1.14], [1.62, 1.14], [1.76, 1.4], [1.7, 1.52], [1.58, 1.5]], 0.03, J, { x: s * 0.1, arrondi: 0.008 }); // support du levier
    profil(bras, [[1.4, 2.03], [1.5, 2.11], [1.58, 2.06], [1.8, 1.46], [1.99, 0.99], [1.93, 0.87], [1.83, 0.9], [1.56, 1.38]], 0.035, J, { x: s * 0.055, arrondi: 0.01 }); // levier (en Z)
  }
  axe(bras, 0, P[1], P[0], 0.28, 0.035); axe(bras, 0, U[1], U[0], 0.18, 0.03); axe(bras, 0, Lv[1], Lv[0], 0.18, 0.03);
  verin(bras, [0, 1.62, 0.12], [0, U[1], U[0]], 0.07, J, { part: 0.6 }); // vérin de cavage
  const Tg = [2.26, 0.9]; // attache haute du godet
  barre(bras, [0, Lv[1], Lv[0]], [0, Tg[1], Tg[0]], 0.07, J, { section: [0.07, 0.08] }); // bielle
  axe(bras, 0, Tg[1], Tg[0], 0.2, 0.03);
  for (const s of [-1, 1]) flexible(bras, [[s * 0.12, 1.5, 0.2], [s * 0.2, 1.7, 0.5], [s * 0.36, 1.55, 1.0], [s * 0.4, 1.3, 1.3]], 0.014);

  // ---------------------------------------------------------------- godet large (1,88 m), posé à plat, lame en avant
  const god = groupe(m, 0, 0, 0, 'godet');
  const dos = [[2.66, 1.1], [2.44, 1.0], [2.31, 0.76], [2.25, 0.45], [2.29, 0.2], [2.43, 0.03], [3.02, 0.0]];
  profil(god, toleProfil(dos, 0.03), 1.84, N, { arrondi: 0.004 });
  for (const s of [-1, 1]) {
    profil(god, [...dos, [3.12, 0.02], [3.0, 0.24], [2.78, 0.78]], 0.03, N, { x: s * 0.925, arrondi: 0.004 }); // joues
    barre(god, [s * 0.925, 0.05, 3.12], [s * 0.925, 0.77, 2.79], 0.03, MAT.acier, { section: [0.036, 0.07] }); // lames de côté
    profil(god, [[2.06, 0.2], [2.3, 0.13], [2.25, 0.5], [2.12, 0.48]], 0.03, N, { x: s * 0.385, arrondi: 0.006 }); // oreilles des bras
    profil(god, [[2.06, 0.2], [2.3, 0.13], [2.25, 0.5], [2.12, 0.48]], 0.03, N, { x: s * 0.475, arrondi: 0.006 });
    profil(god, [[2.16, 0.8], [2.3, 0.74], [2.43, 0.99], [2.26, 1.0]], 0.03, N, { x: s * 0.07, arrondi: 0.006 }); // oreilles de la bielle
    profil(god, [[2.2, 0.3], [2.29, 0.2], [2.31, 0.76], [2.42, 0.98], [2.36, 1.0], [2.24, 0.78]], 0.02, N, { x: s * 0.7, arrondi: 0.004 }); // nervures du dos
  }
  boite(god, 1.88, 0.03, 0.2, MAT.acier, 0, 0.012, 3.07, 0.004); // lame d'attaque
  boite(god, 1.86, 0.03, 0.09, N, 0, 1.1, 2.66, 0.006).rotation.x = -0.42; // bord du haut renforcé
  for (const z of [2.55, 2.85]) boite(god, 1.8, 0.016, 0.07, MAT.acier, 0, -0.004, z, 0.003); // bandes d'usure

  return patiner(g, { hauteur: 1.3, force: 0.5 });
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Chargeuse',
  avant: [1, 0, 0], // la machine regarde vers +x (bloc dessiné couché) : utile pour choisir les angles de vue
  machine: 'Chargeuse sur pneus compacte articulée (type Liebherr L 506 / Volvo L30), aux dimensions de ton bloc',
  creer,
};
