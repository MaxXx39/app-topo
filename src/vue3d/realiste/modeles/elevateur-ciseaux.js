// Élévateur à ciseaux (bloc « Élévateur à ciseaux », 2,50 × 1,60 m, couché : long côté le long de x). D'après une
// plate-forme à ciseaux électrique de 8 à 10 m (type Genie GS-2646 / Haulotte Compact 10) : châssis bas à 4 petites
// roues pleines, tiroirs de batteries, ciseaux repliés (4 étages de bras croisés et leurs axes), plate-forme avec
// garde-corps à lisse et sous-lisse, plinthe, portillon, pupitre, échelle d'accès. Dimensions de ton bloc, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, patiner } from '../formes.js';
import { roue, mainCourante, gyrophare } from '../pieces.js';
import { echelle } from './commun-lot-a.js';

function creer({ couleur = '#f5c518' } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.85)), N = MAT.chassis, G = MAT.grisEngin;
  const L = 2.4, W = 1.14, R = 0.2; // châssis : longueur (x), largeur (z) ; rayon des roues
  // ---------------------------------------------------------------- châssis, roues, tiroirs
  const ch = groupe(g, 0, 0, 0, 'chassis');
  boite(ch, L, 0.5, W, G, 0, 0.42, 0, 0.04);
  for (const s of [-1, 1]) { boite(ch, L * 0.42, 0.34, 0.02, J, -0.1, 0.44, s * (W / 2 + 0.006), 0.01); boite(ch, 0.14, 0.03, 0.03, N, -0.1, 0.52, s * (W / 2 + 0.03), 0.006).userData.plan = false; } // tiroirs des batteries
  const rr = groupe(ch, 0, 0, 0); rr.rotation.y = Math.PI / 2; // les roues sont faites d'axe x : on les tourne (la machine roule le long de x)
  for (const sx of [-1, 1]) for (const s of [-1, 1]) roue(rr, R, 0.16, s * 0.7, sx * 0.85, { cote: s, sculpture: 'lisse', jante: 'tole' });
  boite(ch, 0.06, 0.2, 0.4, peinture('#e03131'), -L / 2 - 0.02, 0.5, 0, 0.01); // coffret de commande au sol
  gyrophare(ch, L / 2 - 0.1, 0.67, W / 2 - 0.1);
  // ---------------------------------------------------------------- ciseaux repliés : 4 étages de bras croisés
  const ci = groupe(g, 0, 0, 0, 'ciseaux');
  const lb = 2.0, y0 = 0.72, pas = 0.12;
  for (let e = 0; e < 4; e++) for (const s of [-1, 1]) {
    const y = y0 + e * pas, z = s * (0.3 + (e % 2) * 0.07);
    barre(ci, [-lb / 2, y, z], [lb / 2, y + pas, z], 0.06, J, { section: [0.05, 0.09] });
    barre(ci, [-lb / 2, y + pas, z + s * 0.055], [lb / 2, y, z + s * 0.055], 0.06, JF, { section: [0.05, 0.09] });
  }
  for (let e = 0; e <= 4; e++) for (const x of [-lb / 2, lb / 2]) cylindre(ci, 0.025, 0.86, MAT.acier, 'z', x, y0 + e * pas, 0, { seg: 10 }).userData.plan = false; // axes des bouts
  for (let e = 0; e < 4; e++) cylindre(ci, 0.03, 0.9, MAT.acier, 'z', 0, y0 + e * pas + pas / 2, 0, { seg: 10 }).userData.plan = false; // axes du milieu
  cylindre(ci, 0.05, 0.9, N, 'x', -0.2, y0 + 0.2, 0, { seg: 12 }).userData.plan = false; // vérin de levage couché
  // ---------------------------------------------------------------- plate-forme : plancher, garde-corps, plinthe, pupitre
  const pf = groupe(g, 0, y0 + 4 * pas + 0.06, 0, 'plateforme');
  const lp = 1.2, dp = 0.56;
  boite(pf, 2 * lp, 0.06, 2 * dp, toleLarmee('#3a3f45'), 0, 0, 0, 0.01);
  for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) barre(pf, [sx * lp, 0, sz * dp], [sx * lp, 1.1, sz * dp], 0.035, J, { section: [0.035, 0.035] });
  for (const y of [0.55, 1.1]) mainCourante(pf, [[-lp, y, -dp], [lp, y, -dp], [lp, y, dp], [-lp, y, dp], [-lp, y, -dp]], { mat: J, rayon: 0.016 });
  for (const sz of [-1, 1]) boite(pf, 2 * lp, 0.15, 0.012, J, 0, 0.1, sz * dp, 0.003);
  for (const sx of [-1, 1]) boite(pf, 0.012, 0.15, 2 * dp, J, sx * lp, 0.1, 0, 0.003);
  boite(pf, 0.16, 0.24, 0.3, G, lp - 0.1, 1.0, dp - 0.2, 0.03); // pupitre
  echelle(g, -L / 2 - 0.05, 0.25, 0, y0 + 4 * pas - 0.2, { l: 0.4, n: 3, axe: 'z' });
  return patiner(g, { hauteur: 0.7, force: 0.4 });
}

export default { plan2D: 'bloc', cle: 'base:Élévateur à ciseaux', machine: 'Plate-forme à ciseaux électrique de 8 à 10 m (type Genie GS-2646 / Haulotte Compact 10), repliée', creer };
