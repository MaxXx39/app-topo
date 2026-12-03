// Finisseurs (blocs « Finisseur Super 1900 », 3,30 × 6,03 m, et « Finisseur Super 800 », 3,09 × 4,88 m ; avant vers +z).
// D'après les Vögele Super 1900 et Super 800, sans logo : trémie à volets devant (rouleaux pousseurs, convoyeur à
// barrettes), tracteur sur chenilles, capot moteur galbé, poste de conduite en haut à l'arrière (2 sièges, pupitre,
// toit sur 4 montants pour le grand), vis de répartition et table lisseuse avec ses extensions, passerelle et
// garde-corps derrière. Dimensions de tes blocs, À VALIDER.
import * as THREE from 'three';
import { COULEUR_PERRIN } from '../../../topo/couleur-perrin.js';
import { MAT, peinture, nuancer, grilleFentes, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, coque, sectionZ, patiner } from '../formes.js';
import { chenille, verin, siege, phareTravail, gyrophare, mainCourante } from '../pieces.js';
import { tole3d, echelle, volant } from './commun-lot-a.js';

function creerFinisseur({ couleur = COULEUR_PERRIN, L = 6.03, W = 3.3, grand = true } = {}) {
  const g = new THREE.Group();
  const J = peinture(couleur), JF = peinture(nuancer(couleur, 0.86)), N = MAT.chassis, G = MAT.grisEngin;
  const US = peinture('#6f757b', { rugosite: 0.6, metal: 0.6, vernis: 0, salete: 0.3 }); // tôles usées par l'enrobé
  const k = grand ? 1 : 0.72; // le petit finisseur : mêmes pièces, plus petites
  const zAv = L / 2, zAr = -L / 2;
  const lC = (grand ? 2.5 : 1.28), hC = 1.25 * k + 0.45; // largeur et dessus de la caisse du tracteur
  const zT = zAv - (grand ? 2.0 : 1.35), zTab = zAr + (grand ? 1.5 : 1.25); // arrière de la trémie, avant de la table

  // ---------------------------------------------------------------- chenilles et caisse du tracteur
  const train = { entraxe: (zT + 0.5) - (zTab - 0.1) - 0.2, rayonBarbotin: 0.3 * k + 0.04, rayonFolle: 0.26 * k + 0.04, largeur: 0.32 * k + 0.04 };
  const bas = groupe(g, 0, 0, (zT + 0.5 + zTab - 0.1) / 2, 'chenilles');
  for (const s of [-1, 1]) chenille(bas, s * (lC / 2 - train.largeur / 2), { ...train, cote: s, couleur: N, galets: grand ? 6 : 4, pas: 0.14 });
  const caisse = groupe(g, 0, 0, 0, 'caisse');
  profil(caisse, [[zTab - 0.1, 0.5], [zTab - 0.1, hC], [zT, hC], [zT, 0.5]], lC - 2 * train.largeur - 0.1, N, { arrondi: 0.03 }).userData.plan = false;
  for (const s of [-1, 1]) boite(caisse, 0.04, hC - 0.72, zT - zTab + 0.1, J, s * (lC / 2 - 0.02), (hC + 0.72) / 2, (zT + zTab) / 2 - 0.05, 0.01); // jupes au-dessus des chenilles
  boite(caisse, lC, 0.05, zT - zTab + 0.1, toleLarmee('#3a3f45'), 0, hC, (zT + zTab) / 2 - 0.05, 0.01); // pont

  // ---------------------------------------------------------------- trémie : fond avec convoyeur, 2 volets évasés, rouleaux pousseurs
  const tr = groupe(g, 0, 0, 0, 'tremie');
  const lT = W / 2 - 0.02, y0 = 0.5, yH = 0.5 + 0.62 * k + 0.2;
  boite(tr, 2 * lT - 0.5, 0.05, zAv - zT - 0.1, US, 0, y0, (zAv + zT) / 2 - 0.05, 0.004); // fond
  for (let i = 0; i < 12; i++) boite(tr, 2 * lT * 0.42, 0.025, 0.05, N, 0, y0 + 0.035, zT + 0.1 + (i * (zAv - zT - 0.3)) / 11, 0.004).userData.plan = false; // barrettes du convoyeur
  for (const s of [-1, 1]) {
    const c = ([x, y, z]) => [s * x, y, z];
    const bas0 = [lT - 0.5, y0, zT], bas1 = [lT - 0.5, y0, zAv - 0.14], h0 = [lT, yH, zT], h1 = [lT, yH - 0.12, zAv - 0.1];
    tole3d(tr, (s > 0 ? [bas0, bas1, h1, h0] : [h0, h1, bas1, bas0]).map(c), 0.03, J); // volet relevable
    barre(tr, c(h0), c(h1), 0.06, J, { section: [0.07, 0.06] });
    tole3d(tr, (s > 0 ? [bas1, [0.3, y0, zAv - 0.14], [0.3, y0 + 0.2, zAv - 0.1], h1] : [h1, [0.3, y0 + 0.2, zAv - 0.1], [0.3, y0, zAv - 0.14], bas1]).map(c), 0.03, J); // tablier avant
    verin(tr, c([lT - 0.56, 0.4, zT + 0.5]), c([lT - 0.2, yH - 0.25, zT + 0.5]), 0.035, N, { part: 0.6, oeil: 'z' });
    cylindre(tr, 0.075, 0.5, MAT.acier, 'x', s * 0.62 * (lT / 1.6), 0.36, zAv - 0.07, { seg: 16 }); // rouleau pousseur
  }
  tole3d(tr, [[-lT, yH + 0.25, zT - 0.02], [lT, yH + 0.25, zT - 0.02], [lT, y0, zT - 0.02], [-lT, y0, zT - 0.02]], 0.03, J); // dos de la trémie
  boite(tr, 1.5 * (lT / 1.6), 0.12, 0.1, N, 0, 0.36, zAv - 0.12, 0.02); // traverse des rouleaux

  // ---------------------------------------------------------------- capot moteur galbé (devant le poste), échappement
  const capot = groupe(g, 0, 0, 0, 'capot');
  const zc0 = zT - 0.04, zc1 = (zT + zTab) / 2 + 0.25, hCap = 0.62 * k + 0.1;
  coque(capot, [sectionZ(zc0, 0, hC + hCap * 0.42, lC - 0.3, hCap * 0.84, 0.12), sectionZ(zc0 - 0.3, 0, hC + hCap / 2, lC - 0.16, hCap, 0.12), sectionZ(zc1 + 0.2, 0, hC + hCap / 2, lC - 0.16, hCap, 0.1), sectionZ(zc1, 0, hC + hCap * 0.46, lC - 0.2, hCap * 0.92, 0.1)], J);
  for (const s of [-1, 1]) boite(capot, 0.016, hCap * 0.6, (zc0 - zc1) * 0.6, grilleFentes(couleur, 8), s * (lC / 2 - 0.074), hC + hCap * 0.5, (zc0 + zc1) / 2, 0.004);
  cylindre(capot, 0.05, 0.7 * k, MAT.acierSombre, 'y', lC / 2 - 0.35, hC + hCap + 0.3 * k, zc0 - 0.4, { seg: 14 });

  // ---------------------------------------------------------------- poste de conduite : plancher, pupitre, 2 sièges, garde-corps, toit
  const poste = groupe(g, 0, 0, 0, 'poste');
  const zp0 = zc1 - 0.04, zp1 = zTab - 0.1, yP = hC + 0.12, lP = lC / 2;
  boite(poste, lC, 0.1, zp0 - zp1, toleLarmee('#3a3f45'), 0, yP - 0.03, (zp0 + zp1) / 2, 0.012);
  boite(poste, lC * 0.62, 0.34, 0.22, G, 0, yP + 0.72, zp0 - 0.2, 0.05); // pupitre
  boite(poste, 0.16, 0.6, 0.16, N, 0, yP + 0.3, zp0 - 0.2, 0.03);
  for (const s of [-1, 1]) {
    if (grand || s > 0) { const xs = grand ? s * (lP - 0.42) : 0; siege(poste, xs, yP + 0.25, zp0 - 0.85); boite(poste, 0.4, 0.26, 0.4, G, xs, yP + 0.13, zp0 - 0.85, 0.04); } // le petit : un seul siège
    if (grand) volant(poste, s * (lP - 0.42), yP + 0.3, zp0 - 0.38, { hauteur: 0.46, rayon: 0.15 });
    mainCourante(poste, [[s * (lP - 0.03), yP, zp0 - 0.1], [s * (lP - 0.03), yP + 0.95, zp0 - 0.1], [s * (lP - 0.03), yP + 0.95, zp1 + 0.08], [s * (lP - 0.03), yP, zp1 + 0.08]], { mat: N });
    echelle(poste, s * (lP + 0.04), 0.5, (zp0 + zp1) / 2 + 0.1, yP - 0.5, { l: 0.36, n: 3, axe: 'z' });
  }
  if (grand) { // toit en toile rigide sur 4 montants, phares de travail, gyrophare
    const yT = yP + 2.05;
    for (const s of [-1, 1]) for (const z of [zp0 - 0.12, zp1 + 0.1]) barre(poste, [s * (lP - 0.1), yP, z], [s * (lP - 0.1), yT, z], 0.06, N, { section: [0.06, 0.08] });
    coque(poste, [sectionZ(zp0 + 0.35, 0, yT + 0.05, lC + 0.5, 0.1, 0.05), sectionZ((zp0 + zp1) / 2, 0, yT + 0.09, lC + 0.5, 0.16, 0.07), sectionZ(zp1 - 0.5, 0, yT + 0.05, lC + 0.5, 0.1, 0.05)], peinture('#e8e6df', { rugosite: 0.6, vernis: 0.1 }));
    for (const s of [-1, 1]) { phareTravail(poste, s * (lP - 0.2), yT - 0.02, zp0 + 0.3, [0, -0.3, 1], 0.09); phareTravail(poste, s * (lP - 0.2), yT - 0.02, zp1 - 0.45, [0, -0.5, -1], 0.09); }
    gyrophare(poste, 0, yT + 0.17, (zp0 + zp1) / 2);
  } else gyrophare(poste, lP - 0.1, yP + 1.0, zp1 + 0.08);

  // ---------------------------------------------------------------- vis de répartition, bras de table, table lisseuse et extensions
  const tb = groupe(g, 0, 0, 0, 'table');
  const lTab = W / 2, zv = zTab + 0.12;
  cylindre(tb, 0.05, 2 * lTab - 0.4, MAT.acierSombre, 'x', 0, 0.3, zv, { seg: 10 }); // arbre des vis
  for (let i = 0; i < 16; i++) { const x = -lTab + 0.3 + (i * (2 * lTab - 0.6)) / 15; const d = cylindre(tb, 0.17 * k + 0.04, 0.02, US, 'x', x, 0.3, zv, { seg: 18 }); d.rotation.y = 0.35 * (x < 0 ? -1 : 1); d.userData.plan = false; } // spires
  boite(tb, 0.2, 0.5, 0.16, N, 0, 0.5, zv, 0.03); // carter central des vis
  const zt0 = zTab - 0.2, zt1 = zAr + 0.42;
  for (const s of [-1, 1]) {
    barre(tb, [s * (lC / 2 + 0.07), 0.62, zT - 0.3], [s * (lC / 2 + 0.07), 0.5, zt0 - 0.2], 0.12, J, { section: [0.07, 0.16] }); // bras de traction de la table
    verin(tb, [s * (lC / 2 + 0.07), hC - 0.1, zTab + 0.1], [s * (lC / 2 + 0.07), 0.56, zt0 - 0.1], 0.04, N, { part: 0.6 }); // relevage
    boite(tb, 0.03, 0.42, zt0 - zt1 + 0.5, US, s * (lTab - 0.015), 0.21, (zt0 + zt1) / 2 + 0.2, 0.006); // joue de table (retient l'enrobé)
    boite(tb, lTab - lC / 2 + 0.2, 0.3, 0.42, J, s * ((lTab + lC / 2 - 0.2) / 2), 0.36, zt1 + 0.2, 0.03).userData.piece = 'extension'; // extension de table
  }
  boite(tb, lC + 0.3, 0.34, zt0 - zt1 - 0.3, J, 0, 0.36, (zt0 + zt1) / 2 + 0.2, 0.03); // table principale
  boite(tb, 2 * lTab - 0.06, 0.04, zt0 - zt1 + 0.1, US, 0, 0.02, (zt0 + zt1) / 2, 0.004); // tôle lisseuse
  boite(tb, 2 * lTab - 0.1, 0.04, 0.4, toleLarmee('#3a3f45'), 0, 0.56, zAr + 0.21, 0.01); // passerelle
  mainCourante(tb, [[-lTab + 0.06, 0.58, zAr + 0.03], [-lTab + 0.06, 1.5, zAr + 0.03], [lTab - 0.06, 1.5, zAr + 0.03], [lTab - 0.06, 0.58, zAr + 0.03]], { mat: N });
  for (const x of [-lTab * 0.34, lTab * 0.34]) barre(tb, [x, 0.58, zAr + 0.03], [x, 1.5, zAr + 0.03], 0.03, N, { rond: true });
  for (const s of [-1, 1]) boite(tb, 0.26, 0.2, 0.1, G, s * (lTab - 0.3), 1.3, zAr + 0.1, 0.02); // pupitres de réglage de la table
  return patiner(g, { hauteur: 1.1, force: 0.6 });
}

export default { plan2D: 'bloc', cle: 'base:Finisseur', machine: 'Finisseur sur chenilles (type Vögele Super 1900), table de 3,30 m, aux dimensions de ton bloc', creer: (o = {}) => creerFinisseur({ ...o, L: 6.03, W: 3.3, grand: true }) };
export const variantes = [{ plan2D: 'bloc', cle: 'base:Finisseur Super 800', machine: 'Petit finisseur sur chenilles (type Vögele Super 800), aux dimensions de ton bloc', creer: (o = {}) => creerFinisseur({ ...o, L: 4.88, W: 3.09, grand: false }) }];
