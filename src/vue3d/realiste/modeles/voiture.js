// Voiture (blocs « Voiture Grise / Blanche / Rouge / Verte », 1,91 × 4,15 m rétroviseurs compris). Modèle réaliste d'après une
// citadine 5 portes courante (type Renault Clio, décidé le 01.12) : 4,10 m de long, 1,76 m de large (1,91 m avec les
// rétroviseurs), 1,44 m de haut, empattement 2,58 m. Avant vers +z (le bas du bloc). Conduite à gauche (volant à x > 0).
// Carrosserie galbée (caisse + pavillon vitré, voir commun-lot-c.js). Sans logo. Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleTrous } from '../matieres.js';
import { groupe, boite, cylindre, barre, plaque, sphere, patiner } from '../formes.js';
import { roue, siege } from '../pieces.js';
import { interp, caisse, pavillon, doublureArche, immatriculation, volant, optique, joint } from './commun-lot-c.js';

/** Voiture citadine : couleur = teinte de la carrosserie. */
export function creerVoiture({ couleur = '#8a9096' } = {}) {
  const g = new THREE.Group();
  const C = peinture(couleur, { rugosite: 0.3, vernis: 0.9, metal: 0.35 }), P = MAT.plastique;
  const RAYON = 0.315, ZAV = 1.22, ZAR = -1.36, VOIE = 0.765;

  // ---------------------------------------------------------------- caisse
  const HAUT = [[-2.05, 0.9], [-2.0, 0.97], [-1.86, 1.0], [-1.3, 0.97], [0.6, 0.93], [0.8, 0.91], [1.7, 0.79], [1.95, 0.72], [2.05, 0.66]];
  const corps = groupe(g, 0, 0, 0, 'caisse');
  const cs = caisse(corps, {
    zAvant: 2.05, zArriere: -2.05, pas: 0.06, bombe: 0.035, epaule: 0.05, seuil: 0.025,
    demiLargeur: [[-2.05, 0.72], [-1.9, 0.81], [-1.6, 0.865], [-1.0, 0.88], [0.9, 0.88], [1.5, 0.86], [1.8, 0.81], [2.05, 0.74]],
    dessous: [[-2.05, 0.34], [-1.8, 0.26], [-1.5, 0.17], [1.5, 0.16], [1.9, 0.19], [2.05, 0.24]],
    haut: HAUT,
    arches: [{ z: ZAV, rayon: 0.365, y: RAYON, creux: 0.25 }, { z: ZAR, rayon: 0.365, y: RAYON, creux: 0.25 }],
    arcAvant: { debut: 1.5, fleche: 0.2 }, arcArriere: { debut: -1.65, fleche: 0.13 },
  }, C);
  const nez = (x) => 2.05 - 0.2 * (x / 0.74) ** 2, poupe = (x) => -2.05 + 0.13 * (x / 0.72) ** 2; // z de l'avant et de l'arrière à la largeur x
  for (const s of [-1, 1]) for (const z of [ZAV, ZAR]) doublureArche(g, 0.36, s * (cs.largeur(z) - 0.25), s * (cs.largeur(z) - 0.03), RAYON, z);

  // ---------------------------------------------------------------- pavillon vitré, toit, montants
  const base = HAUT.map(([z, y]) => [z, y - 0.03]);
  const arcPav = (z) => (z >= 0.05 ? 0.17 : z > -0.3 ? 0.17 * ((z + 0.3) / 0.35) : z < -1.5 ? 0.06 : 0);
  const pav = pavillon(g, {
    zAvant: 0.8, zArriere: -1.88, pas: 0.07, bombe: 0.032, base, arc: arcPav, enPlus: [0.05, -1.2, -1.48],
    toit: [[-1.88, 0.975], [-1.48, 1.33], [-1.2, 1.385], [-0.5, 1.41], [0.05, 1.395], [0.8, 0.885]],
    demiBas: [[-1.88, 0.7], [-1.6, 0.775], [-1.0, 0.79], [0.6, 0.79], [0.8, 0.78]],
    demiHaut: [[-1.88, 0.66], [-1.5, 0.585], [-1.2, 0.6], [0.05, 0.6], [0.8, 0.74]],
  });
  const habillage = groupe(g, 0, 0, 0, 'toit');
  pav.toit(habillage, 0.05, -1.5, C);
  for (const s of [-1, 1]) {
    // montant de pare-brise (le long du bord incliné), montant du milieu (noir), custode arrière (peinte)
    barre(g, pav.point(0.79, s, 'bas', 0.004), pav.point(0.05, s, 'haut', 0.004), 0.05, C, { section: [0.07, 0.05] });
    barre(g, pav.point(-0.3, s, 'bas', 0.006), pav.point(-0.3, s, 'haut', 0.006), 0.05, P, { section: [0.03, 0.09] });
    barre(g, pav.point(-1.02, s, 'bas', 0.006), pav.point(-1.12, s, 'haut', 0.006), 0.05, P, { section: [0.03, 0.06] });
    pav.panneau(g, -1.36, -1.86, s, C);
    // jonc noir de bas de vitre
    joint(g, [0.7, 0.3, -0.3, -1.0, -1.4].map((z) => pav.point(z, s, 'bas', 0.006)), 0.012);
  }
  boite(g, 1.08, 0.03, 0.16, C, 0, 1.352, -1.5, 0.012).rotation.x = -0.25; // becquet de toit
  cylindre(g, 0.006, 0.22, P, 'y', 0, 1.5, -1.3, { seg: 6 }).rotation.x = -0.5; // antenne

  // ---------------------------------------------------------------- habitacle (vu à travers les vitres)
  const hab = groupe(g, 0, 0, 0, 'habitacle');
  boite(hab, 1.5, 0.05, 2.45, P, 0, 0.9, -0.5, 0.02); // garnitures au niveau des vitres
  boite(hab, 1.46, 0.16, 0.42, P, 0, 0.95, 0.52, 0.06); // planche de bord
  boite(hab, 0.34, 0.07, 0.2, P, 0.37, 1.02, 0.5, 0.03); // casquette des compteurs
  volant(hab, 0.37, 1.0, 0.28, 0.18, 0.4);
  for (const s of [-1, 1]) siege(hab, s * 0.37, 0.27, -0.12);
  boite(hab, 1.26, 0.5, 0.13, MAT.tissu, 0, 0.98, -1.02, 0.05).rotation.x = -0.2; // dossier de la banquette
  for (const s of [-1, 1]) boite(hab, 0.24, 0.16, 0.08, MAT.tissu, s * 0.36, 1.26, -1.1, 0.035);
  boite(hab, 1.3, 0.03, 0.42, P, 0, 0.98, -1.45, 0.01); // tablette arrière
  boite(hab, 0.22, 0.05, 0.03, P, 0, 1.33, 0.02, 0.01); // rétroviseur intérieur

  // ---------------------------------------------------------------- roues
  for (const s of [-1, 1]) for (const z of [ZAV, ZAR]) roue(g, RAYON, 0.2, s * VOIE, z, { cote: s, sculpture: 'route', jante: 'voiture' });

  // ---------------------------------------------------------------- face avant
  const av = groupe(g, 0, 0, 0, 'avant');
  for (const s of [-1, 1]) {
    optique(av, s * 0.56, 0.7, nez(0.56) - 0.07, MAT.phare, { l: 0.36, h: 0.11, p: 0.2, lacet: s * 0.5, roulis: s * 0.12 }); // phare
    optique(av, s * 0.69, 0.66, nez(0.69) - 0.1, MAT.clignotant, { l: 0.1, h: 0.05, p: 0.12, lacet: s * 0.9 }); // clignotant
    optique(av, s * 0.6, 0.36, nez(0.6) - 0.045, MAT.phare, { l: 0.12, h: 0.05, p: 0.08, lacet: s * 0.5 }); // antibrouillard
  }
  const calandre = boite(av, 0.62, 0.1, 0.05, P, 0, 0.62, 2.035, 0.02); void calandre;
  plaque(av, 0.56, 0.07, grilleTrous('#15171a'), 0, 0.62, 2.062);
  boite(av, 1.0, 0.15, 0.06, P, 0, 0.36, 2.02, 0.03); // prise d'air basse
  plaque(av, 0.9, 0.11, grilleTrous('#15171a'), 0, 0.36, 2.052);
  boite(av, 1.2, 0.035, 0.1, P, 0, 0.255, 1.98, 0.012); // lame de bouclier
  immatriculation(av, 0, 0.49, 2.062);
  joint(g, [[-0.66, 0.845, 0.8], [-0.3, 0.9, 0.82], [0.3, 0.9, 0.82], [0.66, 0.845, 0.8]], 0.004); // arrière du capot
  for (const s of [-1, 1]) joint(g, [[s * 0.75, 0.855, 0.78], [s * 0.74, 0.8, 1.3], [s * 0.7, 0.755, 1.72], [s * 0.6, 0.73, 1.86]], 0.004); // bords du capot
  // essuie-glaces
  for (const [x0, x1] of [[0.62, 0.1], [0.02, -0.5]]) {
    barre(g, [x0, 0.925, 0.74 - 0.17 * (x0 / 0.79) ** 2], [x1, 0.975, 0.72 - 0.17 * (x1 / 0.79) ** 2], 0.012, P, { rond: true, seg: 6 });
    barre(g, [(x0 + x1) / 2 + 0.05, 0.965, 0.7], [x1 - 0.04, 1.01, 0.66 - 0.17 * (x1 / 0.79) ** 2], 0.014, P, { section: [0.012, 0.02] });
  }

  // ---------------------------------------------------------------- face arrière
  const ar = groupe(g, 0, 0, 0, 'arriere');
  for (const s of [-1, 1]) {
    optique(ar, s * 0.6, 0.88, poupe(0.6) + 0.07, MAT.feuRouge, { l: 0.34, h: 0.14, p: 0.2, lacet: -s * 0.55, roulis: -s * 0.1 });
    optique(ar, s * 0.4, 0.88, poupe(0.4) + 0.03, MAT.feuRouge, { l: 0.2, h: 0.09, p: 0.1, lacet: -s * 0.15 });
    boite(ar, 0.12, 0.03, 0.02, MAT.feuRouge, s * 0.52, 0.42, poupe(0.52) + 0.012, 0.006).rotation.y = -s * 0.3; // catadioptre
  }
  boite(ar, 1.15, 0.2, 0.07, P, 0, 0.36, -2.0, 0.035); // bas de bouclier noir
  immatriculation(ar, 0, 0.72, -2.062, { arriere: true });
  boite(ar, 0.16, 0.025, 0.03, P, 0, 0.81, -2.06, 0.008); // poignée de hayon
  joint(g, [[-0.6, 0.6, -2.02], [-0.66, 0.8, -1.99], [-0.68, 0.96, -1.9]], 0.004);
  joint(g, [[0.6, 0.6, -2.02], [0.66, 0.8, -1.99], [0.68, 0.96, -1.9]], 0.004);
  joint(g, [[-0.6, 0.6, -2.035], [0, 0.6, -2.06], [0.6, 0.6, -2.035]], 0.004);
  barre(g, [0.1, 1.02, -1.9], [0.42, 1.06, -1.86], 0.012, P, { rond: true, seg: 6 }); // essuie-glace arrière
  cylindre(g, 0.03, 0.1, MAT.chrome, 'z', -0.42, 0.27, -2.0, { seg: 12 }); // sortie d'échappement

  // ---------------------------------------------------------------- flancs : joints de portes, poignées, rétroviseurs, bas de caisse
  for (const s of [-1, 1]) {
    const fl = (z, y) => [s * (cs.flanc(z, y) + 0.002), y, z];
    joint(g, [fl(0.74, 0.3), fl(0.76, 0.6), fl(0.78, 0.88)]); // avant de la porte avant
    joint(g, [fl(-0.3, 0.22), fl(-0.3, 0.6), fl(-0.3, 0.92)]); // entre les deux portes
    joint(g, [fl(-0.92, 0.22), fl(-0.96, 0.5), fl(-1.16, 0.74), fl(-1.2, 0.94)]); // arrière de la porte arrière (suit l'aile)
    joint(g, [fl(0.74, 0.22), fl(0.2, 0.215), fl(-0.92, 0.22)]); // bas des portes
    for (const z of [-0.12, -0.9]) { const p = fl(z, 0.84); boite(g, 0.03, 0.03, 0.17, C, p[0] + s * 0.008, p[1], p[2], 0.012); }
    // rétroviseur : pied + coque de la couleur de la caisse + miroir
    const pr = pav.point(0.62, s, 'bas', 0);
    barre(g, [pr[0], pr[1] + 0.03, pr[2] + 0.04], [pr[0] + s * 0.1, pr[1] + 0.06, pr[2] + 0.06], 0.03, P, { section: [0.05, 0.03] });
    sphere(g, 0.5, C, s * 0.885, pr[1] + 0.09, pr[2] + 0.06, { ex: 0.16, ey: 0.12, ez: 0.1, seg: 14 });
    boite(g, 0.12, 0.085, 0.01, MAT.chrome, s * 0.885, pr[1] + 0.09, pr[2] + 0.015, 0.003).castShadow = false;
    boite(g, 0.025, 0.05, 1.5, P, s * (cs.flanc(0, 0.2) - 0.012), 0.2, -0.07, 0.01); // bas de caisse noir
    optique(g, s * (cs.flanc(0.86, 0.72) + 0.0), 0.72, 0.86, MAT.clignotant, { l: 0.02, h: 0.03, p: 0.07 }); // répétiteur
  }
  return patiner(g, { hauteur: 0.7, force: 0.22 });
}

export default {
  cle: 'base:Voiture Grise',
  machine: 'Citadine 5 portes (type Renault Clio), sans logo',
  creer: ({ couleur } = {}) => creerVoiture({ couleur: couleur ?? '#8a9096' }),
};
void interp; void nuancer;
