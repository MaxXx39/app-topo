// Raboteuses (blocs « Raboteuse W200 », 16,01 × 2,99 m, « W100 », 11,45 × 2,38 m, et « W50 », 7,75 × 1,68 m ; couchés :
// tapis de chargement vers +x). D'après les fraiseuses à froid Wirtgen W 200, W 100 et W 50, sans logo : 4 trains de
// chenilles sur colonnes de levage, caisson du tambour de fraisage au milieu (joues latérales jusqu'au sol), capot
// moteur galbé derrière, poste de conduite avec pupitre, siège, garde-corps et toit, long tapis de chargement relevé
// devant (poutres, bande, arceaux de capotage, vérins). Couleurs du bloc 2D. Dimensions de tes blocs, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, grilleFentes, toleLarmee } from '../matieres.js';
import { groupe, boite, cylindre, barre, profil, coque, sectionZ, patiner } from '../formes.js';
import { chenille, verin, siege, phareTravail, gyrophare, mainCourante, feuArriere } from '../pieces.js';
import { echelle } from './commun-lot-a.js';

const BLANC = '#7d8690', ROUGE = '#f2d466'; // couleurs du bloc 2D (décision du 01.12) : caisse grise, bandeau jaune ; pas de logo

function creerRaboteuse({ couleur = BLANC, L = 11.45, W = 2.38 } = {}) {
  const g = new THREE.Group();
  const m = groupe(g, 0, 0, 0); m.rotation.y = Math.PI / 2; // machine faite avant vers +z, puis tournée vers +x comme le bloc
  const B = peinture(couleur), BF = peinture(nuancer(couleur, 0.86)), R = peinture(ROUGE), N = MAT.chassis, G = MAT.grisEngin;
  const k = W / 2.38, q = L / 11.45;
  const zAr = -L / 2, zC = 0.077 * L, zAv = L / 2; // arrière, avant de la caisse (début du tapis), bout du tapis
  const lB = W * 0.8, y0 = 0.75 * k + 0.2, y1 = 1.45 * k + 0.75; // largeur de caisse, dessous et dessus de la caisse
  const xT = 0.404 * W, lT = 0.19 * W, zTr = [-0.42 * L, -0.002 * L]; // trains de chenilles

  // ---------------------------------------------------------------- 4 trains de chenilles sur colonnes de levage
  for (const z of zTr) for (const s of [-1, 1]) {
    const t = groupe(m, 0, 0, z, 'chenille');
    chenille(t, s * xT, { entraxe: 0.114 * L - 0.5 * k - 0.1, rayonBarbotin: 0.2 * k + 0.08, rayonFolle: 0.2 * k + 0.08, largeur: lT, cote: s, couleur: N, galets: 2, pas: 0.12 });
    cylindre(t, 0.1 * k + 0.05, y0 + 0.2, MAT.acier, 'y', s * xT, (y0 + 0.5) / 2 + 0.2, 0, { seg: 16 }); // colonne de levage (chromée)
    cylindre(t, 0.13 * k + 0.06, 0.5 * k + 0.2, B, 'y', s * xT, y0 + 0.2, 0, { seg: 16 }); // fourreau
    boite(t, lT + 0.1, 0.05, 0.114 * L + 0.05, N, s * xT, 0.5 * k + 0.24, 0, 0.02).userData.plan = false; // garde-boue du train
  }
  // ---------------------------------------------------------------- caisse, caisson du tambour, bandeau
  const c = groupe(m, 0, 0, 0, 'caisse');
  profil(c, [[zAr + 0.1, y0 + 0.1], [zAr, y0 + 0.3], [zAr, y1 - 0.1], [zAr + 0.1, y1], [zC, y1], [zC, y0], [zAr + 0.3, y0]], lB, B, { arrondi: 0.06 });
  for (const s of [-1, 1]) boite(c, 0.02, 0.16 * k + 0.06, zC - zAr - 0.3, R, s * (lB / 2 + 0.004), y1 - 0.24 * k - 0.1, (zC + zAr) / 2, 0.003).userData.plan = false; // bandeau rouge
  const zD = (zTr[0] + zTr[1]) / 2 + 0.06 * L, rD = 0.42 * k + 0.12; // tambour de fraisage : entre les trains, plutôt vers l'avant
  for (const s of [-1, 1]) {
    profil(c, [[zD - rD - 0.25, 0.04], [zD - rD - 0.25, y0 + 0.1], [zD + rD + 0.25, y0 + 0.1], [zD + rD + 0.25, 0.04]], 0.04, N, { x: s * (lB / 2 - 0.04), arrondi: 0.02 }).userData.piece = 'joue'; // joue latérale
    verin(c, [s * (lB / 2 + 0.01), y0 + 0.5 * k, zD], [s * (lB / 2 + 0.01), 0.4, zD], 0.03, N, { part: 0.6, oeil: 'z' });
  }
  cylindre(c, rD, lB - 0.16, MAT.acierSombre, 'x', 0, rD + 0.02, zD, { seg: 28 }).userData.plan = false; // tambour
  boite(c, lB - 0.1, 0.5 * k, 0.04, N, 0, 0.3 * k + 0.05, zD - rD - 0.22, 0.01).userData.plan = false; // racleur arrière
  // réservoir d'eau galbé (devant, sous le poste) et capot moteur galbé (derrière)
  const yc = y1 + 0.3 * k + 0.1, hc = 0.6 * k + 0.2, zM = zAr + 0.34 * (zC - zAr); // zM : limite capot / poste
  const capot = groupe(m, 0, 0, 0, 'capot');
  coque(capot, [sectionZ(zM, 0, yc, lB - 0.06, hc, 0.1), sectionZ(zM - 0.4, 0, yc, lB - 0.04, hc, 0.12), sectionZ(zAr + 0.5, 0, yc - 0.04, lB - 0.06, hc - 0.08, 0.14), sectionZ(zAr + 0.04, 0, yc - 0.12, lB - 0.3, hc - 0.3, 0.14)], B);
  for (const s of [-1, 1]) boite(capot, 0.016, hc * 0.62, (zM - zAr) * 0.5, grilleFentes(couleur, 9), s * (lB / 2 - 0.014), yc, (zM + zAr) / 2, 0.004);
  boite(capot, lB * 0.6, hc * 0.5, 0.016, grilleFentes('#22262b', 7), 0, yc - 0.08, zAr + 0.03, 0.004);
  cylindre(capot, 0.05 * k + 0.02, 0.6 * k + 0.2, MAT.acierSombre, 'y', lB / 2 - 0.3 * k - 0.05, yc + hc / 2 + 0.3 * k, zM - 0.5 * q, { seg: 14 });
  for (const s of [-1, 1]) feuArriere(c, s * (lB / 2 - 0.25), y0 + 0.5, zAr - 0.01, 0.2, 0.08);

  // ---------------------------------------------------------------- poste de conduite : plancher, pupitre, siège, garde-corps, toit
  const p = groupe(m, 0, 0, 0, 'poste');
  const zp0 = zC - 0.25, zp1 = zM + 0.05, yP = y1 + 0.03, lP = lB / 2;
  boite(p, lB, 0.05, zp0 - zp1, toleLarmee('#3a3f45'), 0, yP, (zp0 + zp1) / 2, 0.01);
  boite(p, Math.min(1.2, lB * 0.6), 0.3, 0.22, G, 0, yP + 0.85, zp0 - 0.3, 0.05); boite(p, 0.16, 0.7, 0.16, N, 0, yP + 0.38, zp0 - 0.3, 0.03); // pupitre
  siege(p, 0, yP + 0.25, zp0 - 1.0 * Math.min(1, q + 0.15)); boite(p, 0.4, 0.26, 0.4, G, 0, yP + 0.13, zp0 - 1.0 * Math.min(1, q + 0.15), 0.04);
  for (const s of [-1, 1]) {
    mainCourante(p, [[s * (lP - 0.03), yP, zp0 - 0.05], [s * (lP - 0.03), yP + 1.0, zp0 - 0.05], [s * (lP - 0.03), yP + 1.0, zp1 + 0.6], [s * (lP - 0.03), yP, zp1 + 0.6]], { mat: N });
    echelle(p, s * (lP + 0.04), 0.45, zp1 + 0.3, yP - 0.45, { l: 0.36, n: Math.max(3, Math.round((yP - 0.45) / 0.3)), axe: 'z' });
  }
  const yT = yP + 2.05; // toit sur 2 montants arrière, phares, gyrophare
  for (const s of [-1, 1]) barre(p, [s * (lP - 0.12), yP, zp1 + 0.12], [s * (lP - 0.12), yT, zp1 + 0.12], 0.07, N, { section: [0.07, 0.1] });
  coque(p, [sectionZ(zp0 + 0.1, 0, yT + 0.04, lB + 0.1, 0.08, 0.04), sectionZ((zp0 + zp1) / 2, 0, yT + 0.07, lB + 0.1, 0.14, 0.06), sectionZ(zp1 - 0.1, 0, yT + 0.04, lB + 0.1, 0.08, 0.04)], BF);
  for (const s of [-1, 1]) phareTravail(p, s * (lP - 0.25), yT - 0.04, zp0 + 0.05, [0, -0.35, 1], 0.09);
  gyrophare(p, 0, yT + 0.14, zp1 + 0.2);

  // ---------------------------------------------------------------- tapis de chargement relevé, vers l'avant
  const t = groupe(m, 0, 0, 0, 'tapis');
  const lTap = 0.19 * W + 0.0, za = zC - 0.3, ya = y0 + 0.25, zb = zAv - 0.2, yb = ya + (zb - za) * 0.36; // demi-largeur, pied, tête
  const dz = zb - za, dy = yb - ya, len = Math.hypot(dz, dy);
  const P = (u, v = 0) => [0, ya + dy * u + (dz / len) * v, za + dz * u - (dy / len) * v]; // point à la fraction u du tapis, v au-dessus
  for (const s of [-1, 1]) {
    barre(t, [s * lTap, ...P(0).slice(1)], [s * lTap, ...P(1).slice(1)], 0.2 * k + 0.06, B, { section: [0.05, 0.2 * k + 0.06] }); // poutre de rive
    for (let i = 0; i <= 8; i++) { const a = P(i / 8, -0.16 * k - 0.05), b = P(Math.min(1, (i + 0.5) / 8), 0.02); if (i < 8) barre(t, [s * lTap, a[1], a[2]], [s * lTap, b[1], b[2]], 0.03, N, { rond: true }).userData.plan = false; } // treillis sous la poutre
    barre(t, [s * lTap, ...P(0, -0.2 * k - 0.05).slice(1)], [s * lTap, ...P(1, -0.2 * k - 0.05).slice(1)], 0.04, N, { rond: true }).userData.plan = false;
    verin(t, [s * (lTap + 0.08), y1 - 0.1, zC - 0.1], [s * (lTap + 0.08), ...P(0.34, -0.05).slice(1)], 0.04 * k + 0.015, N, { part: 0.55 }); // relevage du tapis
  }
  barre(t, P(0.01, 0.02), P(0.99, 0.02), 0.02, MAT.caoutchouc, { section: [2 * lTap - 0.06, 0.02] }); // bande
  for (let i = 1; i < 9; i++) { // arceaux de capotage et bâche
    const a = P(i / 9.5);
    for (const s of [-1, 1]) barre(t, [s * lTap, a[1], a[2]], [s * lTap * 0.6, a[1] + 0.34 * k + 0.1, a[2] - 0.1], 0.025, N, { rond: true }).userData.plan = false;
    barre(t, [-lTap * 0.6, a[1] + 0.34 * k + 0.1, a[2] - 0.1], [lTap * 0.6, a[1] + 0.34 * k + 0.1, a[2] - 0.1], 0.025, N, { rond: true }).userData.plan = false;
  }
  barre(t, P(0.05, 0.36 * k + 0.1), P(0.93, 0.36 * k + 0.1), 0.015, peinture('#3b4046', { rugosite: 0.8, vernis: 0 }), { section: [2 * lTap * 0.62, 0.015] }); // bâche du dessus
  { const a = P(1); cylindre(t, 0.12 * k + 0.05, 2 * lTap, N, 'x', 0, a[1], a[2], { seg: 16 }); boite(t, 2 * lTap + 0.1, 0.4 * k + 0.1, 0.03, B, 0, a[1] + 0.1, a[2] + 0.14 * k + 0.06, 0.01).rotation.x = -0.5; } // tambour de tête et bavette
  patiner(m, { hauteur: 1.2, force: 0.55 });
  return g;
}

const modele = (cle, machine, L, W) => ({ plan2D: 'bloc', cle, machine, creer: (o = {}) => creerRaboteuse({ ...o, L, W }) });
export default modele('base:Raboteuse W200', 'Raboteuse (fraiseuse à froid) de 2,00 m (type Wirtgen W 200), tapis relevé, aux dimensions de ton bloc', 16.01, 2.99);
export const variantes = [
  modele('base:Raboteuse W100', 'Raboteuse (fraiseuse à froid) de 1,00 m (type Wirtgen W 100), tapis relevé, aux dimensions de ton bloc', 11.45, 2.38),
  modele('base:Raboteuse W50', 'Petite raboteuse de 0,50 m (type Wirtgen W 50), tapis relevé, aux dimensions de ton bloc', 7.75, 1.68),
];
