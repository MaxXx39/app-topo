// Camion toupie (malaxeur à béton, bloc « Camion Toupie », 3,24 × 8,49 m rétroviseurs compris). Modèle réaliste : même
// porteur 8×4 et même cabine que le camion benne (d'après le Scania série P 8×4), cuve de ~9 m³ en poire, inclinée, blanche
// avec une bande bleue (toupies blanc et bleu, décidé le 01.12), sans logo. Avant (cabine) vers +z, comme le bas du bloc.
// Hauteur ~3,9 m à la trémie. Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, toleLarmee } from '../matieres.js';
import { ajouter, groupe, boite, cylindre, sphere, barre, tube, profil, revolution, sectionY, patiner } from '../formes.js';
import { mainCourante } from '../pieces.js';
import { cabineCamion, chassis8x4, echappementVertical, coque } from './commun-camion.js';

/** Goulotte : demi-tube en tôle (rayon r au départ, r2 au bout, longueur L le long de y local, creux tourné vers +z local). */
function demiTube(parent, r, L, mat, r2 = r) {
  const pts = [[r, 0], [r2, L], [r2 - 0.015, L], [r - 0.015, 0], [r, 0]].map(([a, b]) => new THREE.Vector2(a, b));
  return ajouter(parent, new THREE.LatheGeometry(pts, 14, Math.PI / 2, Math.PI), mat);
}

function creer({ couleur, depliee = false, tourelle = 0 } = {}) {
  const g = new THREE.Group();
  const ZA = 4.25, ZR = -4.25; // pare-chocs avant, bout de la goulotte
  const kBlanc = couleur ?? '#f3f4f1', kBleu = '#3a62b0';
  cabineCamion(g, ZA, kBlanc);
  const { haut: H } = chassis8x4(g, ZA, ZR + 0.42, { gardeBoue: 'plat' });
  echappementVertical(g, ZA - 2.05, 2.9);
  const N = MAT.chassis;
  const BL = peinture(kBlanc, { rugosite: 0.4, vernis: 0.5 }), BU = peinture(kBleu, { rugosite: 0.4, vernis: 0.5 });
  const GR = peinture('#8d9296', { rugosite: 0.6, vernis: 0.1, salete: 0.25 }); // tôle grise des goulottes (béton séché)
  const BET = peinture('#77797a', { rugosite: 0.95, vernis: 0, salete: 0.3 }); // dedans de la cuve et de la trémie

  // ---------------------------------------------------------------- faux-châssis
  const fc = groupe(g, 0, 0, 0, 'faux-châssis');
  for (const s of [-1, 1]) boite(fc, 0.12, 0.16, 5.85, N, s * 0.4, H + 0.08, -0.85, 0.01);
  for (const z of [1.3, 0.2, -0.9, -2.0, -3.1]) boite(fc, 0.72, 0.1, 0.1, N, 0, H + 0.08, z, 0.01);

  // ---------------------------------------------------------------- cuve (tourne autour d'un axe incliné, bouche en haut à l'arrière)
  const A = 0.225, Y0 = 1.97, Z0 = 1.45; // pente de l'axe (rad), centre du fond avant
  const versMonde = (x, y, t) => [-x, Y0 + y * Math.cos(A) + t * Math.sin(A), Z0 + y * Math.sin(A) - t * Math.cos(A)]; // repère de la cuve → repère du camion
  const c = groupe(g, 0, Y0, Z0, 'cuve'); c.rotation.set(A, Math.PI, 0); // z local = axe de la cuve, vers l'arrière et vers le haut
  // profil de la poire : [rayon, distance le long de l'axe]
  const P = [[0, 0], [0.45, 0], [0.74, 0.04], [0.82, 0.14], [1.13, 1.3], [1.16, 1.6], [1.16, 2.35], [1.12, 2.55], [0.6, 4.62], [0.57, 4.72], [0.57, 4.76]];
  const rA = (t) => { for (let i = 1; i < P.length; i++) if (t <= P[i][1]) { const [r0, t0] = P[i - 1], [r1, t1] = P[i]; return t1 === t0 ? r1 : r0 + ((r1 - r0) * (t - t0)) / (t1 - t0); } return P[P.length - 1][0]; };
  const morceau = (t0, t1) => [[rA(t0), t0], ...P.filter(([, t]) => t > t0 && t < t1), [rA(t1), t1]];
  const T1 = 1.78, T2 = 3.1; // la bande bleue va de T1 à T2
  revolution(c, [[0, 0], ...P.slice(1).filter(([, t]) => t < T1), [rA(T1), T1]], BL, 'z', 0, 0, 0, 48);
  revolution(c, morceau(T1, T2), BU, 'z', 0, 0, 0, 48);
  revolution(c, morceau(T2, 4.76), BL, 'z', 0, 0, 0, 48);
  revolution(c, [[0.57, 4.76], [0.54, 4.76], [0.54, 4.6], [rA(3.3) - 0.03, 3.3], [0, 3.3]], BET, 'z', 0, 0, 0, 40); // dedans, vu par la bouche
  const sp = groupe(c, 0, 0, 0, 'spires');
  for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { // deux spires de malaxage, près de la bouche
    const t = 3.7 + i * 0.04, a = k * Math.PI + i * 0.26, r = rA(t) - 0.17;
    const p = boite(sp, 0.26, 0.02, 0.24, BET, Math.cos(a) * r, Math.sin(a) * r, t, 0.003); p.rotation.set(0.5, 0, a, 'ZYX');
  }
  for (const t of [1.3, 2.55]) cylindre(c, rA(t) + 0.012, 0.06, t > T1 && t < T2 ? BU : BL, 'z', 0, 0, t, { seg: 48, ouvert: true }); // cordons de soudure
  // chemin de roulement (anneau en acier) et ses deux joues
  const TR = 3.75, rR = rA(TR) + 0.05;
  cylindre(c, rR, 0.16, MAT.acier, 'z', 0, 0, TR, { seg: 48 });
  for (const d of [-0.1, 0.1]) cylindre(c, rR + 0.03, 0.03, MAT.acierSombre, 'z', 0, 0, TR + d, { seg: 48 });
  // trappe de visite sur le ventre
  { const a = 0.9, r = rA(2.0) + 0.012; const tp = groupe(c, Math.sin(a) * r, Math.cos(a) * r, 2.0); tp.rotation.z = -a;
    boite(tp, 0.5, 0.03, 0.4, BU, 0, 0, 0, 0.012); for (const [x, z] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) cylindre(tp, 0.018, 0.02, MAT.acier, 'y', x, 0.02, z, { seg: 8 }); }
  // réducteur et moteur hydraulique, au bout avant de la cuve
  cylindre(c, 0.46, 0.05, N, 'z', 0, 0, -0.025, { seg: 28 });
  cylindre(c, 0.33, 0.3, MAT.grisEngin, 'z', 0, 0, -0.18, { seg: 28 });
  cylindre(c, 0.2, 0.12, MAT.grisEngin, 'z', 0, 0, -0.38, { seg: 20 });
  cylindre(c, 0.1, 0.3, N, 'y', 0.12, 0.3, -0.26, { seg: 16 }); // moteur hydraulique
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; cylindre(c, 0.022, 0.03, MAT.acier, 'z', Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.06, { seg: 8 }); }
  // deux galets sous le chemin de roulement
  const galets = [-1, 1].map((s) => { const a = 0.66, r = rR + 0.115; cylindre(c, 0.115, 0.18, MAT.acierSombre, 'z', s * Math.sin(a) * r, -Math.cos(a) * r, TR, { seg: 20 }); cylindre(c, 0.05, 0.3, MAT.acier, 'z', s * Math.sin(a) * r, -Math.cos(a) * r, TR, { seg: 12 }); return versMonde(s * Math.sin(a) * r, -Math.cos(a) * r, TR); });

  // ---------------------------------------------------------------- chevalets : avant (réducteur) et arrière (galets)
  const ch = groupe(g, 0, 0, 0, 'chevalets');
  const [, yRed, zRed] = versMonde(0, 0, -0.18);
  for (const s of [-1, 1]) profil(ch, [[zRed - 0.42, H + 0.16], [zRed + 0.34, H + 0.16], [zRed + 0.22, yRed - 0.2], [zRed - 0.22, yRed - 0.2]], 0.05, N, { x: s * 0.3, arrondi: 0.01 });
  boite(ch, 0.74, 0.08, 0.5, N, 0, yRed - 0.26, zRed, 0.01);
  const [, yG, zG] = galets[0];
  for (const s of [-1, 1]) {
    profil(ch, [[zG + 0.62, H + 0.16], [zG - 0.62, H + 0.16], [zG - 0.2, yG - 0.12], [zG + 0.2, yG - 0.12]], 0.06, N, { x: s * 0.52, arrondi: 0.01 });
    boite(ch, 0.26, 0.1, 0.34, N, s * Math.abs(galets[0][0]), yG - 0.15, zG, 0.01); // support du galet
  }
  boite(ch, 1.4, 0.14, 0.2, N, 0, yG - 0.22, zG, 0.02);

  // ---------------------------------------------------------------- réservoir d'eau en travers, derrière la cabine, sur un portique
  const re = groupe(g, 0, 0, 0, 'réservoir d\'eau');
  const zT = 1.93, yT = 2.86;
  for (const s of [-1, 1]) { boite(re, 0.08, yT - 0.2 - H - 0.16, 0.1, N, s * 0.62, (yT - 0.2 + H + 0.16) / 2, zT + 0.02, 0.01); boite(re, 0.06, 0.05, 0.56, N, s * 0.62, yT - 0.24, zT, 0.01); }
  boite(re, 1.32, 0.08, 0.1, N, 0, yT - 0.3, zT + 0.02, 0.01);
  cylindre(re, 0.24, 1.6, MAT.alu, 'x', 0, yT, zT, { seg: 26 });
  for (const s of [-1, 1]) { sphere(re, 0.24, MAT.alu, s * 0.8, yT, zT, { ex: 0.35, seg: 18 }); cylindre(re, 0.246, 0.05, MAT.acierSombre, 'x', s * 0.62, yT, zT, { seg: 26 }); }
  cylindre(re, 0.05, 0.05, MAT.plastique, 'y', 0.3, yT + 0.25, zT, { seg: 12 }); // bouchon
  cylindre(re, 0.04, 0.03, MAT.chrome, 'z', -0.3, yT, zT - 0.245, { seg: 12 }); // manomètre
  tube(re, [[-0.5, yT - 0.22, zT], [-0.56, H + 0.36, zT - 0.12], [-0.56, H + 0.24, zT - 0.5], [-0.56, H + 0.24, -3.0], [-0.62, 2.4, -3.42], [-0.5, 3.5, -3.5]], 0.02, MAT.acier, { lisse: 0.15, seg: 8 }); // tuyau d'eau de rinçage

  // ---------------------------------------------------------------- portique arrière : trémie de chargement, bec, goulotte
  const [, yB, zB] = versMonde(0, 0, 4.76); // centre de la bouche
  const pa = groupe(g, 0, 0, 0, 'portique arrière');
  for (const s of [-1, 1]) {
    barre(pa, [s * 0.74, H + 0.1, -3.3], [s * 0.74, 3.42, -3.66], 0.1, N);
    barre(pa, [s * 0.74, H + 0.1, -2.75], [s * 0.74, 2.1, -3.42], 0.07, N); // jambe de force
    barre(pa, [s * 0.74, 3.36, -3.64], [s * 0.5, 3.62, -3.52], 0.06, N); // patte de la trémie
  }
  boite(pa, 1.58, 0.1, 0.1, N, 0, 3.4, -3.66, 0.01);
  boite(pa, 1.58, 0.1, 0.1, N, 0, 2.0, -3.6, 0.01);
  // trémie : entonnoir au-dessus de la bouche de la cuve
  const tr = groupe(g, 0, 0, 0, 'trémie');
  const tranchesT = [sectionY(yB + 0.08, 0, zB + 0.04, 0.44, 0.34, 0.08, 3), sectionY(yB + 0.28, 0, zB - 0.12, 0.56, 0.44, 0.1, 3), sectionY(3.62, 0, zB - 0.3, 0.86, 0.66, 0.1, 3), sectionY(3.9, 0, zB - 0.36, 1.06, 0.86, 0.1, 3)];
  coque(tr, tranchesT, BL, { bouchons: false });
  coque(tr, [...tranchesT].reverse().map((s) => s.map(([x, y, z]) => [x * 0.97, y, zB - 0.3 + (z - (zB - 0.3)) * 0.97])), BET, { bouchons: false }); // dedans
  tube(tr, [...sectionY(3.9, 0, zB - 0.36, 1.06, 0.86, 0.1, 3)], 0.022, BL, { ferme: true, lisse: 0, seg: 8 }); // bord roulé
  // bec fixe sous la bouche, qui verse dans la goulotte
  const bec = groupe(g, 0, 0, 0, 'bec');
  const tranchesB = [sectionY(1.98, 0, -3.5, 0.42, 0.36, 0.08, 3), sectionY(2.24, 0, -3.47, 0.62, 0.42, 0.1, 3), sectionY(2.66, 0, -3.43, 1.0, 0.5, 0.1, 3)];
  coque(bec, tranchesB, GR, { bouchons: false });
  coque(bec, [...tranchesB].reverse().map((s) => s.map(([x, y, z]) => [x * 0.96, y, -3.45 + (z + 3.45) * 0.96])), BET, { bouchons: false });
  // goulotte pivotante (droit vers l'arrière), rallonge repliée dessus, vérin de réglage
  const go = groupe(g, 0, 1.96, -3.47, 'goulotte'); go.rotation.set(-(Math.PI / 2 + (depliee ? 0.2 : 0.44)), depliee ? (Number(tourelle) || 0) * Math.PI / 180 : 0, 0, 'YXZ'); // y local = le long de la goulotte, vers l'arrière et le bas
  cylindre(go, 0.27, 0.05, N, 'y', 0, -0.02, -0.02, { seg: 20 }); // couronne de pivot
  demiTube(go, 0.24, 0.7, GR, 0.21);
  if (depliee) { // goulotte dépliée : 3 rallonges bout à bout jusqu'au sol, loin derrière (comme sur ton bloc)
    for (let i = 0; i < 3; i++) {
      const ra = groupe(go, 0, 0.7 + i * 2.3, 0, 'rallonge');
      demiTube(ra, 0.21 - i * 0.012, 2.3, GR, 0.2 - i * 0.012);
      for (const s of [-1, 1]) boite(ra, 0.03, 0.1, 0.1, N, s * 0.2, 0.02, 0.01, 0.006); // crochets d'assemblage
    }
  } else {
    const ra = groupe(go, 0, 0.7, 0.03, 'rallonge'); ra.rotation.x = Math.PI; // retournée sur la goulotte
    demiTube(ra, 0.21, 0.62, GR, 0.19);
  }
  for (const s of [-1, 1]) { boite(go, 0.03, 0.1, 0.12, N, s * 0.22, 0.68, 0.01, 0.006); cylindre(go, 0.012, 0.06, MAT.acier, 'x', s * 0.22, 0.68, 0.015, { seg: 8 }); } // charnières
  barre(g, [0, 1.36, -3.56], [0, 1.9, -3.5], 0.09, N, { rond: true }); // colonne du pivot
  boite(g, 0.5, 0.08, 0.12, N, 0, 1.3, -3.6, 0.01);
  barre(g, [0.1, 1.42, -3.62], [0.1, 1.68, -3.94], 0.04, MAT.chrome, { rond: true }); // tige de réglage de la pente
  barre(g, [0.1, 1.36, -3.56], [0.1, 1.56, -3.82], 0.06, N, { rond: true });

  // ---------------------------------------------------------------- plateforme et échelle (à l'arrière gauche)
  const pf = groupe(g, 0, 0, 0, 'plateforme');
  const yP = 2.62;
  boite(pf, 0.44, 0.03, 0.62, toleLarmee('#5a5e62'), 1.0, yP, -3.5, 0.005);
  for (const z of [-3.22, -3.78]) boite(pf, 0.5, 0.05, 0.04, N, 0.98, yP - 0.035, z, 0.006);
  mainCourante(pf, [[1.2, yP, -3.2], [1.2, yP + 1.0, -3.2], [1.2, yP + 1.0, -3.8], [0.8, yP + 1.0, -3.8]], { mat: BL });
  barre(pf, [1.2, yP + 0.5, -3.2], [1.2, yP + 0.5, -3.8], 0.026, BL, { rond: true });
  barre(pf, [1.2, yP, -3.8], [1.2, yP + 1.0, -3.8], 0.03, BL, { rond: true });
  for (const x of [0.8, 1.2]) barre(pf, [x, 1.12, -3.9], [x, yP + (x < 1 ? 1.0 : 0.02), -3.81], 0.034, BL, { rond: true }); // montants de l'échelle
  for (let i = 0; i < 6; i++) { const y = 1.2 + i * 0.27, z = -3.9 + ((y - 1.12) / (yP - 1.1)) * 0.09; barre(pf, [0.8, y, z], [1.2, y, z], 0.024, MAT.acier, { rond: true }); }

  // ---------------------------------------------------------------- rallonges de goulotte rangées sur le garde-boue droit, boîtier de commande
  const rg = groupe(g, -0.96, 1.5, -1.6, 'rallonges'); rg.rotation.x = -Math.PI / 2;
  demiTube(rg, 0.2, 1.0, GR, 0.18);
  { const r2 = groupe(rg, 0, 0.06, 0.06); demiTube(r2, 0.2, 1.0, GR, 0.18); }
  for (const z of [-1.75, -2.45]) boite(g, 0.46, 0.04, 0.04, N, -0.96, 1.25, z, 0.006);
  boite(g, 0.2, 0.3, 0.14, MAT.plastiqueGris, -0.98, 1.55, -3.56, 0.02); // commande de la cuve
  for (let i = 0; i < 3; i++) { barre(g, [-1.04 + i * 0.06, 1.7, -3.58], [-1.04 + i * 0.06, 1.84, -3.64], 0.014, MAT.acier, { rond: true }); sphere(g, 0.02, peinture(i === 1 ? '#c8102e' : '#1a1c1f', { rugosite: 0.4 }), -1.04 + i * 0.06, 1.85, -3.645, { seg: 8 }); }
  return patiner(g, { hauteur: 1.5, force: 0.35 });
}

export default {
  plan2D: 'nouveau', 
  cle: 'base:Camion Toupie',
  machine: 'Camion malaxeur à béton 8×4, cuve de 9 m³ blanche à bande bleue (porteur d\'après le Scania série P 8×4)',
  creer,
};

export const variantes = [{ plan2D: 'bloc', cle: 'base:Camion toupie (goulotte dépliée)', machine: 'Camion toupie 8×4 (même camion), goulotte dépliée avec 3 rallonges jusqu\'au sol', creer: (o = {}) => creer({ ...o, depliee: true }) }];
