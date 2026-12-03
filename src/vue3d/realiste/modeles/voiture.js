// Voiture (blocs « Voiture Grise / Blanche / Rouge / Verte », 1,91 × 4,15 m rétroviseurs compris). Modèle réaliste d'après une
// citadine 5 portes courante (type Renault Clio, décidé le 01.12) : 4,10 m de long, 1,76 m de large (1,91 m avec les
// rétroviseurs), 1,44 m de haut, empattement 2,58 m. Avant vers +z (le bas du bloc). Conduite à gauche (volant à x > 0).
// Carrosserie galbée (caisse + pavillon vitré, voir commun-lot-c.js). Sans logo. Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { groupe, boite, cylindre, barre, sphere, patiner } from '../formes.js';
import { roue, siege } from '../pieces.js';
import { caisse, pavillon, doublureArche, immatriculation, volant, optique, joint, matOptique, pastille, zSurface, ySurface } from './commun-lot-c.js';

/** Voiture citadine : couleur = teinte de la carrosserie. */
export function creerVoiture({ couleur = '#8a9096' } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur, { rugosite: 0.32, vernis: 0.75, metal: 0.15 }), P = MAT.plastique, SOMBRE = peinture('#16181a', { rugosite: 0.35, vernis: 0.5, genre2D: 'caoutchouc' });
  const RAYON = 0.315, ZAV = 1.2, ZAR = -1.36, VOIE = 0.77;

  // ---------------------------------------------------------------- caisse
  const HAUT = [[-2.0, 0.93], [-1.95, 0.985], [-1.84, 1.0], [-1.3, 0.97], [0.6, 0.93], [0.8, 0.915], [1.6, 0.84], [1.88, 0.785], [2.0, 0.72]];
  const corps = groupe(g, 0, 0, 0, 'caisse');
  const cs = caisse(corps, {
    zAvant: 2.0, zArriere: -2.0, pas: 0.06, bombe: 0.035, epaule: 0.05, seuil: 0.025,
    demiLargeur: [[-2.0, 0.76], [-1.85, 0.83], [-1.55, 0.87], [-1.0, 0.88], [0.9, 0.88], [1.45, 0.865], [1.8, 0.82], [2.0, 0.76]],
    dessous: [[-2.0, 0.33], [-1.8, 0.27], [-1.5, 0.17], [1.5, 0.16], [1.85, 0.19], [2.0, 0.23]],
    haut: HAUT,
    arches: [{ z: ZAV, rayon: 0.365, y: RAYON, creux: 0.25 }, { z: ZAR, rayon: 0.365, y: RAYON, creux: 0.25 }],
    arcAvant: { debut: 1.42, fleche: 0.2 }, arcArriere: { debut: -1.62, fleche: 0.1 }, boutAvant: 0.05, boutArriere: 0.05,
  }, C);
  const nez = cs.faceAvant, poupe = cs.faceArriere; // z de l'avant et de l'arrière à la largeur x
  for (const s of [-1, 1]) for (const z of [ZAV, ZAR]) doublureArche(g, 0.36, s * (cs.largeur(z) - 0.25), s * (cs.largeur(z) - 0.03), RAYON, z);

  // ---------------------------------------------------------------- pavillon vitré, toit, montants
  const base = HAUT.map(([z, y]) => [z, y - 0.03]);
  const arcPav = (z) => (z >= 0.05 ? 0.17 : z > -0.3 ? 0.17 * ((z + 0.3) / 0.35) : z < -1.5 ? 0.06 : 0);
  const pav = pavillon(g, {
    zAvant: 0.8, zArriere: -1.86, pas: 0.07, bombe: 0.032, base, arc: arcPav, enPlus: [0.05, -1.2, -1.48],
    toit: [[-1.86, 0.975], [-1.48, 1.33], [-1.2, 1.385], [-0.5, 1.41], [0.05, 1.395], [0.8, 0.89]],
    demiBas: [[-1.86, 0.665], [-1.6, 0.755], [-1.0, 0.79], [0.6, 0.79], [0.8, 0.78]],
    demiHaut: [[-1.86, 0.63], [-1.5, 0.585], [-1.2, 0.6], [0.05, 0.6], [0.8, 0.74]],
  });
  const habillage = groupe(g, 0, 0, 0, 'toit');
  pav.toit(habillage, 0.05, -1.5, C);
  for (const s of [-1, 1]) {
    // montant de pare-brise (le long du bord incliné), montant du milieu (noir), custode arrière (peinte)
    barre(g, pav.point(0.79, s, 'bas', 0.0), pav.point(0.03, s, 'haut', 0.002), 0.05, C, { section: [0.075, 0.055] });
    barre(g, pav.point(-0.3, s, 'bas', 0.006), pav.point(-0.3, s, 'haut', 0.006), 0.05, SOMBRE, { section: [0.03, 0.1] });
    barre(g, pav.point(-1.04, s, 'bas', 0.006), pav.point(-1.12, s, 'haut', 0.006), 0.05, SOMBRE, { section: [0.03, 0.06] });
    pav.panneau(g, -1.34, -1.85, s, C);
    joint(g, [0.7, 0.3, -0.3, -1.0, -1.34].map((z) => pav.point(z, s, 'bas', 0.006)), 0.011); // jonc noir de bas de vitre
    joint(g, [0.0, -0.3, -0.8, -1.2, -1.34].map((z) => pav.point(z, s, 'haut', 0.004)), 0.011); // jonc de haut de vitre
  }
  boite(g, 1.08, 0.028, 0.13, C, 0, 1.35, -1.5, 0.012).rotation.x = -0.2; // becquet de toit
  boite(g, 0.5, 0.012, 0.03, MAT.feuRouge, 0, 1.325, -1.6, 0.004); // troisième feu stop
  { const a = cylindre(g, 0.004, 0.14, P, 'y', 0, 1.43 + 0.058, -1.27 - 0.04, { seg: 6 }); a.rotation.x = -0.6; cylindre(g, 0.018, 0.02, P, 'y', 0, 1.425, -1.27, { seg: 8 }); } // antenne courte, penchée vers l'arrière

  // ---------------------------------------------------------------- habitacle (vu à travers les vitres)
  const hab = groupe(g, 0, 0, 0, 'habitacle');
  boite(hab, 1.5, 0.05, 2.2, P, 0, 0.895, -0.62, 0.02); // garnitures au niveau des vitres
  boite(hab, 1.4, 0.14, 0.3, MAT.plastiqueGris, 0, 0.875, 0.34, 0.06); // planche de bord
  boite(hab, 0.34, 0.06, 0.16, P, 0.37, 0.96, 0.33, 0.025); // casquette des compteurs
  boite(hab, 0.2, 0.13, 0.03, MAT.ombre, 0, 1.0, 0.24, 0.01).rotation.x = -0.3; // écran central
  volant(hab, 0.37, 0.98, 0.15, 0.175, 0.4);
  for (const s of [-1, 1]) siege(hab, s * 0.37, 0.27, -0.22);
  boite(hab, 1.26, 0.5, 0.13, MAT.tissu, 0, 0.98, -1.02, 0.05).rotation.x = -0.2; // dossier de la banquette
  for (const s of [-1, 1]) boite(hab, 0.24, 0.16, 0.08, MAT.tissu, s * 0.36, 1.26, -1.1, 0.035);
  boite(hab, 1.3, 0.03, 0.42, P, 0, 0.975, -1.45, 0.01); // tablette arrière
  boite(hab, 0.2, 0.05, 0.03, P, 0, 1.33, 0.0, 0.01); // rétroviseur intérieur

  // ---------------------------------------------------------------- roues
  for (const s of [-1, 1]) for (const z of [ZAV, ZAR]) roue(g, RAYON, 0.2, s * VOIE, z, { cote: s, sculpture: 'route', jante: 'voiture', rayonJante: 0.212 });

  // ---------------------------------------------------------------- face avant (pièces plaquées sur la carrosserie)
  const av = groupe(g, 0, 0, 0, 'avant');
  const M = cs.maillage, LENT = matOptique();
  for (const s of [-1, 1]) {
    // phare effilé qui remonte vers l'aile, filet de feu de jour dessous, clignotant au bout
    const t = (x) => (Math.abs(x) - 0.3) / 0.43;
    pastille(av, M, LENT, { x0: s * 0.3, x1: s * 0.73, bas: (x) => 0.612 + 0.035 * t(x) ** 2, haut: (x) => 0.668 + 0.085 * t(x) ** 1.3, n: 12, m: 4 });
    pastille(av, M, MAT.phare, { x0: s * 0.34, x1: s * 0.66, bas: (x) => 0.622 + 0.03 * t(x) ** 2, haut: (x) => 0.636 + 0.03 * t(x) ** 2, n: 8, m: 1, dehors: 0.009, bord: 0.004 });
    pastille(av, M, MAT.clignotant, { x0: s * 0.66, x1: s * 0.725, bas: (x) => 0.63 + 0.035 * t(x) ** 2, haut: (x) => 0.655 + 0.035 * t(x) ** 2, n: 3, m: 2, dehors: 0.009, bord: 0.004 });
    pastille(av, M, LENT, { x0: s * 0.52, x1: s * 0.64, bas: 0.335, haut: 0.385, n: 4, m: 2, bord: 0.01 }); // antibrouillard
    pastille(av, M, P, { x0: s * 0.49, x1: s * 0.67, bas: 0.31, haut: 0.41, n: 4, m: 2, dehors: 0.003, bord: 0.01 });
  }
  pastille(av, M, SOMBRE, { x0: -0.3, x1: 0.3, bas: 0.616, haut: 0.668, n: 10, m: 2, dehors: 0.004 }); // calandre fine entre les phares
  pastille(av, M, SOMBRE, { x0: -0.45, x1: 0.45, bas: (x) => 0.285 + 0.05 * (x / 0.45) ** 2, haut: (x) => 0.445 - 0.02 * (x / 0.45) ** 2, n: 14, m: 3, dehors: 0.004 }); // prise d'air basse
  for (const y of [0.33, 0.375, 0.42]) pastille(av, M, MAT.plastiqueGris, { x0: -0.4, x1: 0.4, bas: y - 0.006, haut: y + 0.006, n: 10, m: 1, dehors: 0.008, bord: 0.004 }); // lames
  pastille(av, M, P, { x0: -0.6, x1: 0.6, bas: 0.232, haut: 0.262, n: 12, m: 1, dehors: 0.01, bord: 0.01 }); // lame de bouclier
  immatriculation(av, 0, 0.52, (zSurface(M, 0, 0.52, 1) ?? nez(0)) + 0.008);
  // joints du capot (posés sur la tôle)
  const surCapot = (x, z) => [x, (ySurface(M, x, z) ?? 0.9) + 0.001, z];
  joint(g, [-0.72, -0.4, 0, 0.4, 0.72].map((x) => surCapot(x, 0.86 - 0.17 * (x / 0.79) ** 2)), 0.004); // arrière du capot
  for (const s of [-1, 1]) joint(g, [[0.73, 0.7], [0.74, 1.1], [0.72, 1.5], [0.66, 1.76]].map(([x, z]) => surCapot(s * x, z)), 0.004); // bords du capot
  // essuie-glaces (posés sur le bas du pare-brise)
  const pb = (x, t) => [x, 0.9 + t * 0.5 + 0.02, 0.79 - t * 0.74 - 0.17 * (x / 0.79) ** 2 + 0.012]; // point du pare-brise : t = 0 en bas, 1 en haut
  for (const [x0, x1] of [[0.6, 0.12], [0.0, -0.48]]) {
    barre(g, pb(x0, 0.03), pb(x1, 0.07), 0.012, P, { rond: true, seg: 6 });
    barre(g, pb((x0 + x1) / 2 + 0.1, 0.04), pb(x1 - 0.05, 0.16), 0.014, P, { section: [0.012, 0.02] });
  }

  // ---------------------------------------------------------------- face arrière
  const ar = groupe(g, 0, 0, 0, 'arriere');
  const RECUL = peinture('#e8ecef', { rugosite: 0.2, vernis: 0.8, genre2D: 'phare' });
  for (const s of [-1, 1]) {
    // feu en C : partie haute large sur l'aile, partie qui revient sur le hayon
    const t = (x) => (Math.abs(x) - 0.36) / 0.37;
    pastille(ar, M, MAT.feuRouge, { x0: s * 0.36, x1: s * 0.73, bas: (x) => 0.845 - 0.07 * t(x) ** 2, haut: (x) => 0.9 + 0.045 * t(x), n: 10, m: 3, sens: -1 });
    pastille(ar, M, RECUL, { x0: s * 0.42, x1: s * 0.56, bas: 0.856, haut: 0.884, n: 4, m: 1, sens: -1, dehors: 0.009, bord: 0.004 }); // feu de recul
    pastille(ar, M, MAT.clignotant, { x0: s * 0.6, x1: s * 0.7, bas: 0.83, haut: 0.86, n: 3, m: 1, sens: -1, dehors: 0.009, bord: 0.004 });
    pastille(ar, M, MAT.feuRouge, { x0: s * 0.46, x1: s * 0.6, bas: 0.4, haut: 0.43, n: 4, m: 1, sens: -1, dehors: 0.008, bord: 0.006 }); // catadioptre
  }
  pastille(ar, M, P, { x0: -0.62, x1: 0.62, bas: (x) => 0.285 + 0.04 * (x / 0.62) ** 2, haut: 0.37, n: 14, m: 2, sens: -1, dehors: 0.005 }); // bas de bouclier noir
  const zH = (x, y) => (zSurface(M, x, y, -1) ?? poupe(x)) - 0.003;
  immatriculation(ar, 0, 0.7, zH(0, 0.7) - 0.005, { arriere: true });
  pastille(ar, M, P, { x0: -0.09, x1: 0.09, bas: 0.79, haut: 0.812, n: 3, m: 1, sens: -1, dehors: 0.012, bord: 0.01 }); // poignée de hayon
  for (const s of [-1, 1]) joint(g, [[0.6, 0.56], [0.64, 0.7], [0.66, 0.8]].map(([x, y]) => [s * x, y, zH(s * x, y)]), 0.004); // côtés du hayon
  joint(g, [-0.6, -0.3, 0, 0.3, 0.6].map((x) => [x, 0.56, zH(x, 0.56)]), 0.004); // seuil du hayon
  barre(g, [0.1, 1.03, -1.865], [0.42, 1.07, -1.83], 0.012, P, { rond: true, seg: 6 }); // essuie-glace arrière
  cylindre(g, 0.028, 0.1, MAT.chrome, 'z', -0.42, 0.25, -1.96, { seg: 12 }); // sortie d'échappement

  // ---------------------------------------------------------------- flancs : joints de portes, poignées, rétroviseurs, bas de caisse
  for (const s of [-1, 1]) {
    const fl = (z, y) => [s * (cs.flanc(z, y) + 0.002), y, z];
    joint(g, [fl(0.72, 0.3), fl(0.74, 0.6), fl(0.76, 0.87)]); // avant de la porte avant
    joint(g, [fl(-0.3, 0.22), fl(-0.3, 0.6), fl(-0.3, 0.91)]); // entre les deux portes
    joint(g, [fl(-0.92, 0.22), fl(-0.96, 0.5), fl(-1.16, 0.74), fl(-1.2, 0.93)]); // arrière de la porte arrière (suit l'aile)
    joint(g, [fl(0.72, 0.22), fl(0.2, 0.215), fl(-0.92, 0.22)]); // bas des portes
    for (const z of [-0.12, -0.9]) { const p = fl(z, 0.84); boite(g, 0.03, 0.03, 0.17, C, p[0] + s * 0.008, p[1], p[2], 0.012); }
    // rétroviseur : pied + coque de la couleur de la caisse + miroir
    const pr = pav.point(0.62, s, 'bas', 0);
    barre(g, [pr[0], pr[1] + 0.03, pr[2] + 0.04], [pr[0] + s * 0.1, pr[1] + 0.06, pr[2] + 0.06], 0.03, P, { section: [0.05, 0.03] });
    sphere(g, 0.5, C, s * 0.875, pr[1] + 0.09, pr[2] + 0.06, { ex: 0.16, ey: 0.12, ez: 0.1, seg: 14 });
    boite(g, 0.1, 0.06, 0.01, MAT.chrome, s * 0.875, pr[1] + 0.09, pr[2] + 0.06 - 0.036, 0.003).castShadow = false;
    boite(g, 0.025, 0.05, 1.5, P, s * (cs.flanc(0, 0.2) - 0.012), 0.2, -0.07, 0.01); // bas de caisse noir
    optique(g, s * cs.flanc(0.84, 0.72), 0.72, 0.84, MAT.clignotant, { l: 0.02, h: 0.03, p: 0.07 }); // répétiteur
  }
  return patiner(g, { hauteur: 0.6, force: 0.16 });
}

export default {
  plan2D: 'bloc', 
  cle: 'base:Voiture Grise',
  machine: 'Citadine 5 portes (type Renault Clio), sans logo',
  creer: ({ couleur } = {}) => creerVoiture({ couleur: couleur ?? '#8a9096' }),
};
