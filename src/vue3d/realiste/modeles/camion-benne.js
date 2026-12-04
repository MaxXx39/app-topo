// Camion benne 8×4 vide (bloc « Camion Benne Vide », 3,24 × 8,37 m rétroviseurs compris). Modèle réaliste d'après le
// Scania série P 8×4 à benne en acier (décidé le 01.12), sans logo : cabine jaune, benne orange (couleurs du bloc 2D).
// Avant (cabine) vers +z, comme le bas du bloc. Longueur 8,37 m, largeur de caisse 2,50 m, hauteur ~3,2 m. À VALIDER.
import * as THREE from 'three';
import { PERRIN_JAUNE, PERRIN_ORANGE } from '../../../topo/symboles-outils.js';
import { MAT, peinture, nuancer } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, patiner } from '../formes.js';
import { axe } from '../pieces.js';
import { cabineCamion, chassis8x4, echappementVertical } from './commun-camion.js';
import { tas } from './commun-charge.js';
import { ANGLE_BENNE, pivoter, pointPivote, verinSorti } from './commun-pose.js';

function creer({ couleur, charge = '', benneLevee = false } = {}) {
  const g = new THREE.Group();
  const ZA = 4.19, ZR = -4.19; // pare-chocs avant, bout arrière
  const kCab = couleur ?? PERRIN_JAUNE, kBenne = couleur ?? PERRIN_ORANGE;
  cabineCamion(g, ZA, kCab);
  const { haut: H } = chassis8x4(g, ZA, ZR + 0.12, { gardeBoue: 'arc' });
  echappementVertical(g, ZA - 2.05, 2.86);

  // ---------------------------------------------------------------- benne en acier (vide)
  const B = peinture(kBenne, { rugosite: 0.45, vernis: 0.3 }), BF = peinture(nuancer(kBenne, 0.85), { rugosite: 0.5, vernis: 0.2 });
  const BI = peinture(nuancer(kBenne, 0.8), { rugosite: 0.7, vernis: 0, salete: 0.22 }); // intérieur usé par les matériaux
  const N = MAT.chassis;
  const b = groupe(g, 0, 0, 0, 'benne');
  const zAv = 1.84, zAr = -4.08, yF = H + 0.22, yH = 2.52, lExt = 2.5, ep = 0.06;
  // faux-châssis et articulation arrière
  const ds = groupe(b, 0, 0, 0, 'dessous de benne');
  for (const s of [-1, 1]) boite(ds, 0.1, 0.18, zAv - zAr - 0.3, N, s * 0.4, H + 0.09, (zAv + zAr) / 2 + 0.1, 0.01);
  for (const s of [-1, 1]) profil(ds, [[zAr + 0.2, H - 0.25], [zAr + 0.62, H - 0.25], [zAr + 0.7, H + 0.18], [zAr + 0.12, H + 0.18]], 0.05, N, { x: s * 0.48, arrondi: 0.01 });
  axe(ds, 0, H - 0.08, zAr + 0.4, 1.1, 0.045);
  // fond, traverses sous le fond
  boite(b, lExt - 0.04, 0.05, zAv - zAr, BI, 0, yF, (zAv + zAr) / 2, 0.006);
  for (let z = zAr + 0.35; z < zAv - 0.1; z += 0.52) boite(ds, lExt - 0.1, 0.12, 0.07, BF, 0, yF - 0.08, z, 0.008);
  // côtés : tôle, bas en biais, lisse haute, raidisseurs verticaux
  for (const s of [-1, 1]) {
    boite(b, ep, yH - yF, zAv - zAr, B, s * (lExt / 2 - ep / 2), (yH + yF) / 2, (zAv + zAr) / 2, 0.008);
    boite(b, 0.012, yH - yF - 0.1, zAv - zAr - 0.1, BI, s * (lExt / 2 - ep - 0.004), (yH + yF) / 2, (zAv + zAr) / 2, 0.002); // face intérieure usée
    boite(b, 0.12, 0.12, zAv - zAr + 0.02, B, s * (lExt / 2 - 0.05), yH + 0.03, (zAv + zAr) / 2, 0.02); // lisse haute
    const biais = boite(b, 0.04, 0.3, zAv - zAr - 0.04, BF, s * (lExt / 2 - 0.12), yF + 0.08, (zAv + zAr) / 2, 0.006); biais.rotation.z = s * 0.7;
    for (let z = zAr + 0.5; z < zAv - 0.2; z += 0.74) profil(b, [[-0.045, yF - 0.02], [0.045, yF - 0.02], [0.045, yH - 0.02], [-0.045, yH - 0.02]].map(([a, c]) => [a + z, c]), 0.05, B, { x: s * (lExt / 2 + 0.022), arrondi: 0.012 });
    for (const z of [zAr + 0.9, zAv - 1.3]) { boite(b, 0.02, 0.05, 0.12, N, s * (lExt / 2 + 0.03), yF + 0.25, z, 0.006); cylindre(b, 0.012, 0.16, MAT.acier, 'z', s * (lExt / 2 + 0.05), yF + 0.25, z, { seg: 8 }); } // crochets de bâche
  }
  // face avant haute et casquette au-dessus de la cabine
  const yC = 3.06, zC = 2.52;
  const cq = groupe(b, 0, 0, 0, 'casquette');
  boite(cq, lExt, yC - yF, ep, B, 0, (yC + yF) / 2, zAv - ep / 2, 0.008);
  boite(b, lExt - 0.14, yH - yF - 0.1, 0.012, BI, 0, (yH + yF) / 2, zAv - ep - 0.004, 0.002);
  for (const x of [-0.85, -0.3, 0.3, 0.85]) boite(cq, 0.07, yC - yF - 0.1, 0.06, B, x, (yC + yF) / 2, zAv + 0.03, 0.012); // raidisseurs de la face avant
  boite(cq, lExt, 0.05, zC - zAv + 0.04, B, 0, yC, (zC + zAv) / 2, 0.01); // casquette
  boite(cq, lExt, 0.14, 0.05, B, 0, yC - 0.05, zC, 0.015); // retour de la casquette
  for (const s of [-1, 1]) profil(cq, [[zAv, yC], [zC, yC], [zC, yC - 0.1], [zAv + 0.05, yH + 0.05], [zAv, yH + 0.05]], 0.05, B, { x: s * (lExt / 2 - 0.025), arrondi: 0.008 }); // joues
  for (const x of [-0.6, 0, 0.6]) boite(cq, 0.06, 0.05, zC - zAv, BF, x, yC + 0.04, (zC + zAv) / 2, 0.01);
  // porte arrière : panneau à raidisseurs, pendue par deux bras, verrous en bas
  const p = groupe(b, 0, 0, 0, 'porte arrière');
  boite(p, lExt - 0.02, yH - yF + 0.06, 0.05, B, 0, (yH + yF) / 2 + 0.02, zAr - 0.03, 0.008);
  for (const y of [yF + 0.2, (yF + yH) / 2 + 0.05, yH - 0.12]) boite(p, lExt - 0.1, 0.09, 0.06, B, 0, y, zAr - 0.08, 0.015);
  for (const x of [-0.75, 0, 0.75]) boite(p, 0.08, yH - yF - 0.1, 0.05, BF, x, (yH + yF) / 2, zAr - 0.07, 0.012);
  for (const s of [-1, 1]) {
    profil(p, [[zAr - 0.1, yH - 0.25], [zAr - 0.02, yH + 0.12], [zAr + 0.22, yH + 0.2], [zAr + 0.3, yH + 0.08], [zAr + 0.05, yH + 0.02], [zAr - 0.02, yH - 0.25]], 0.04, N, { x: s * (lExt / 2 + 0.03), arrondi: 0.008 }); // bras de porte
    cylindre(p, 0.035, 0.1, MAT.acier, 'x', s * (lExt / 2 + 0.03), yH + 0.12, zAr + 0.24, { seg: 12 });
    profil(p, [[zAr - 0.12, yF - 0.02], [zAr - 0.02, yF - 0.12], [zAr + 0.16, yF - 0.12], [zAr + 0.16, yF - 0.04], [zAr - 0.02, yF + 0.06]], 0.04, N, { x: s * 0.8, arrondi: 0.008 }); // verrou
  }
  // vérin de levage télescopique (rentré) entre la cabine et la benne, avec sa chape sur la face avant
  const v = groupe(g, 0, 0, 0, 'vérin');
  boite(v, 0.5, 0.1, 0.3, N, 0, H + 0.03, zAv + 0.17, 0.01);
  const charniere = [0, H - 0.08, zAr + 0.4], aB = benneLevee ? (-ANGLE_BENNE * Math.PI) / 180 : 0, chape = [0, H + 1.46, zAv + 0.17];
  if (benneLevee) { // benne levée : elle tourne autour de l'axe arrière, la porte pend, le vérin télescopique est sorti
    pivoter(b, charniere, 'x', aB);
    pivoter(p, [0, yH + 0.12, zAr + 0.24], 'x', -aB);
    const haut = pointPivote(chape, charniere, 'x', aB), bas = [0, H + 0.1, zAv + 0.17], d = haut.map((c, i) => c - bas[i]);
    [[0, 0.3, 0.21, N], [0.28, 0.52, 0.18, MAT.chrome], [0.5, 0.76, 0.15, MAT.chrome], [0.74, 1, 0.12, MAT.chrome]].forEach(([k0, k1, ep2, m]) => barre(v, bas.map((c, i) => c + d[i] * k0), bas.map((c, i) => c + d[i] * k1), ep2, m, { rond: true, seg: 20 }));
  } else {
    cylindre(v, 0.105, 1.0, N, 'y', 0, H + 0.55, zAv + 0.17, { seg: 20 });
    cylindre(v, 0.09, 0.2, MAT.chrome, 'y', 0, H + 1.14, zAv + 0.17, { seg: 20 });
    cylindre(v, 0.075, 0.2, MAT.chrome, 'y', 0, H + 1.32, zAv + 0.17, { seg: 20 });
  }
  cylindre(b, 0.05, 0.3, MAT.acier, 'x', ...chape, { seg: 12 });
  for (const s of [-1, 1]) profil(b, [[zAv, H + 1.25], [zAv + 0.27, H + 1.38], [zAv + 0.27, H + 1.54], [zAv, H + 1.7]], 0.03, B, { x: s * 0.14, arrondi: 0.006 });
  // échelle d'accès à la benne (côté gauche, à l'avant)
  for (let i = 0; i < 4; i++) barre(b, [lExt / 2 + 0.03, yF + 0.1 + i * 0.3, zAv - 0.55], [lExt / 2 + 0.03, yF + 0.1 + i * 0.3, zAv - 0.2], 0.022, MAT.acier, { rond: true });
  for (const z of [zAv - 0.55, zAv - 0.2]) barre(b, [lExt / 2 + 0.03, yF, z], [lExt / 2 + 0.03, yH - 0.05, z], 0.025, N, { rond: true });
  // chargement : terre en tas qui dépasse des ridelles, ou enrobé (tas plus bas, lisse et noir)
  if (benneLevee) charge = ''; // benne levée = elle vient de se vider
  if (charge === 'terre') tas(b, { l: lExt - 2 * ep - 0.02, L: zAv - zAr - 0.16, y: yH - 0.42, z: (zAv + zAr) / 2, h: 0.85, matiere: 'terre', cailloux: 70 });
  if (charge === 'enrobe') tas(b, { l: lExt - 2 * ep - 0.02, L: zAv - zAr - 0.16, y: yH - 0.5, z: (zAv + zAr) / 2, h: 0.6, matiere: 'enrobe', bosses: 0.25, cailloux: 0, graine: 11 });
  return patiner(g, { hauteur: 1.5, force: 0.4 });
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Camion Benne Vide',
  machine: 'Camion benne 8×4 à benne en acier (d\'après le Scania série P 8×4), vide',
  creer,
};

export const variantes = [
  { plan2D: 'nouveau', cle: 'base:Camion Benne Plein', machine: 'Camion benne 8×4 à benne en acier (d\'après le Scania série P 8×4), chargé de terre', creer: (o = {}) => creer({ ...o, charge: 'terre' }) },
  { plan2D: 'nouveau', cle: 'base:Camion Benne Enrobé', machine: 'Camion benne 8×4 à benne en acier (d\'après le Scania série P 8×4), chargé d\'enrobé', creer: (o = {}) => creer({ ...o, charge: 'enrobe' }) },
];
