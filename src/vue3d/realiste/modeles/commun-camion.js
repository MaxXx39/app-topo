// Porteur 8×4 commun aux camions de chantier « réalistes » (camion benne, camion toupie) : cabine courte, châssis à
// longerons, 2 essieux avant directeurs et 2 essieux arrière jumelés, d'après le Scania série P 8×4 (décidé le 01.12),
// sans logo ni nom de marque. Avant vers +z ; zAvant = z du pare-chocs. Largeur 2,50 m (3,2 m avec les rétroviseurs),
// cabine haute de 2,95 m, longueur de cabine 2,05 m. Dimensions indicatives, À VALIDER.
import * as THREE from 'three';
import { MAT, peinture, nuancer, plaqueTexte, toleLarmee, grilleTrous } from '../matieres.js';
import { ajouter, groupe, boite, cylindre, barre, tube, profil, dessus, coque as coqueBrute, sectionY, plaque, sphere } from '../formes.js';
import { roue, siege, gyrophare, retroviseur, feuArriere, bandeDanger } from '../pieces.js';

/** Coque dont les tranches sont données de bas en haut (retournées pour que la peau regarde vers le dehors). */
export const coque = (parent, sections, mat, options) => coqueBrute(parent, [...sections].reverse(), mat, options);

/** Arc épais vu de côté (garde-boue) : points [[z, y]…] autour de (zc, yc), du rayon ri au rayon re, de a0 à a1 (degrés). */
export function arcEpais(zc, yc, ri, re, a0, a1, n = 14) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; pts.push([zc + Math.cos(a) * re, yc + Math.sin(a) * re]); }
  for (let i = n; i >= 0; i--) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; pts.push([zc + Math.cos(a) * ri, yc + Math.sin(a) * ri]); }
  return pts;
}

/**
 * Cabine courte de camion de chantier (pare-chocs à z = zAvant, arrière à zAvant − 2,05). couleur : peinture de la cabine.
 * Renvoie le groupe.
 */
export function cabineCamion(parent, zAvant, couleur) {
  const g = groupe(parent, 0, 0, 0, 'cabine');
  const C = peinture(couleur), CF = peinture(nuancer(couleur, 0.82)), N = MAT.plastique, G = MAT.grisEngin;
  const zf = zAvant - 0.12, zr = zAvant - 2.05; // face avant (calandre), paroi arrière
  const L = 2.46; // largeur de la cabine
  // caisse basse (du plancher à la ceinture de caisse) : coque galbée, coins avant arrondis
  const tranche = (y, zav, zar, l, r) => sectionY(y, 0, (zav + zar) / 2, l, zav - zar, r, 4);
  coque(g, [tranche(1.16, zf - 0.03, zr + 0.01, L - 0.06, 0.1), tranche(1.24, zf, zr, L, 0.16), tranche(1.6, zf + 0.01, zr, L, 0.17), tranche(1.78, zf, zr, L - 0.01, 0.17)], C);
  // bas avant (devant la roue) : coins de pare-chocs peints + emmarchement sombre
  coque(g, [tranche(0.52, zf - 0.02, zf - 0.72, L - 0.04, 0.1), tranche(0.62, zf, zf - 0.74, L, 0.14), tranche(1.2, zf, zf - 0.74, L, 0.16)], C);
  for (const s of [-1, 1]) { // emmarchement : niche sombre et deux marches
    boite(g, 0.05, 0.62, 0.5, N, s * (L / 2 - 0.015), 0.86, zf - 0.42, 0.01);
    for (const y of [0.6, 0.9]) boite(g, 0.14, 0.03, 0.44, toleLarmee('#4a4e52'), s * (L / 2 + 0.03), y, zf - 0.42, 0.006);
  }
  // serre : toit galbé, montants, paroi arrière
  coque(g, [tranche(2.6, zf - 0.27, zr, L - 0.06, 0.16), tranche(2.72, zf - 0.3, zr, L - 0.04, 0.17), tranche(2.88, zf - 0.38, zr + 0.03, L - 0.12, 0.2), tranche(2.95, zf - 0.55, zr + 0.12, L - 0.4, 0.22)], C);
  boite(g, L - 0.06, 0.86, 0.06, C, 0, 2.19, zr + 0.03, 0.02); // paroi arrière
  boite(g, 0.5, 0.34, 0.01, MAT.verre, 0, 2.25, zr - 0.004, 0.002).castShadow = false; // petite lunette arrière
  const gb = groupe(g, 0, 0, 0, 'garde-boue avant');
  for (const s of [-1, 1]) {
    barre(g, [s * (L / 2 - 0.09), 1.76, zf - 0.06], [s * (L / 2 - 0.12), 2.62, zf - 0.31], 0.11, C); // montant de pare-brise
    barre(g, [s * (L / 2 - 0.05), 1.76, zr + 0.06], [s * (L / 2 - 0.07), 2.62, zr + 0.06], 0.11, C); // montant arrière
    barre(g, [s * (L / 2 - 0.045), 1.76, zf - 1.12], [s * (L / 2 - 0.06), 2.62, zf - 1.12], 0.07, N); // montant de porte
    // vitres de côté (porte + custode)
    const v = profil(g, [[zf - 0.12, 1.78], [zf - 0.36, 2.6], [zr + 0.1, 2.6], [zr + 0.1, 1.78]], 0.012, MAT.verre, { x: s * (L / 2 - 0.045), arrondi: 0 }); v.castShadow = false;
    // porte : joints, poignée, baguette
    for (const z of [zf - 0.2, zf - 1.14]) boite(g, 0.008, 0.56, 0.012, N, s * (L / 2 + 0.001), 1.5, z, 0.002);
    boite(g, 0.008, 0.012, 0.94, N, s * (L / 2 + 0.001), 1.22, zf - 0.67, 0.002);
    boite(g, 0.025, 0.035, 0.16, N, s * (L / 2 + 0.012), 1.55, zf - 1.0, 0.008);
    boite(g, 0.012, 0.06, 1.7, CF, s * (L / 2 + 0.003), 1.32, zf - 1.0, 0.004); // baguette de flanc
    // garde-boue avant (arc en plastique) au-dessus de la roue
    profil(gb, arcEpais(zAvant - 1.45, 0.54, 0.6, 0.66, 5, 178), 0.4, N, { x: s * 1.05, arrondi: 0.01 });
    boite(gb, 0.38, 0.3, 0.02, MAT.caoutchouc, s * 1.05, 0.36, zAvant - 2.1, 0.004); // bavette
  }
  // pare-brise incliné + pare-soleil + essuie-glaces
  { const a = Math.atan2(0.25, 0.84);
    const pb = boite(g, L - 0.32, 0.9, 0.014, MAT.verre, 0, 2.19, zf - 0.185, 0.003); pb.rotation.x = -a; pb.castShadow = false;
    const ps = boite(g, L - 0.12, 0.05, 0.36, peinture('#1a1c1f', { rugosite: 0.25, vernis: 0.8 }), 0, 2.72, zf - 0.14, 0.02); ps.rotation.x = 0.16; // pare-soleil
    for (const x of [-0.5, 0.45]) { barre(g, [x, 1.82, zf - 0.02], [x + 0.42, 2.25, zf - 0.14], 0.02, N, { rond: true }); cylindre(g, 0.03, 0.04, N, 'z', x, 1.82, zf - 0.01, { seg: 10 }); }
  }
  // face avant : calandre à lamelles, panneau haut, pare-chocs, phares
  const ca = groupe(g, 0, 0, 0, 'calandre');
  boite(ca, 1.9, 0.62, 0.03, MAT.ombre, 0, 1.3, zf + 0.008, 0.01);
  for (let i = 0; i < 5; i++) boite(ca, 1.86 - (i > 3 ? 0.1 : 0), 0.075, 0.05, G, 0, 1.06 + i * 0.12, zf + 0.03, 0.02);
  boite(ca, 2.0, 0.14, 0.035, CF, 0, 1.69, zf + 0.012, 0.012); // bandeau au-dessus de la calandre
  boite(ca, 0.5, 0.012, 0.012, N, 0, 1.69, zf + 0.032, 0.002);
  // pare-chocs en acier gris : blocs de phares dans les coins, prise d'air basse, marche centrale, plaque
  const pc = groupe(g, 0, 0, 0, 'pare-chocs');
  const zp = zAvant - 0.04; // face du pare-chocs (son arrondi ajoute 3 cm)
  dessus(pc, [[-1.21, zAvant - 0.42], [-1.21, zp - 0.13], [-1.07, zp], [1.07, zp], [1.21, zp - 0.13], [1.21, zAvant - 0.42]], 0.4, G, { y: 0.5, arrondi: 0.03 });
  boite(pc, 2.3, 0.14, 0.2, N, 0, 0.42, zAvant - 0.2, 0.03); // bas de pare-chocs
  boite(pc, 1.0, 0.025, 0.2, toleLarmee('#4a4e52'), 0, 0.915, zAvant - 0.13, 0.005); // marche centrale (pour laver le pare-brise)
  boite(pc, 0.96, 0.1, 0.02, MAT.ombre, 0, 0.8, zAvant - 0.012, 0.004); // prise d'air basse
  for (const y of [0.78, 0.82]) boite(pc, 0.94, 0.012, 0.02, N, 0, y, zAvant - 0.006, 0.002);
  for (const s of [-1, 1]) {
    boite(pc, 0.44, 0.26, 0.03, N, s * 0.82, 0.72, zAvant - 0.008, 0.012); // bloc optique
    for (const dx of [-0.1, 0.1]) { cylindre(pc, 0.085, 0.03, MAT.chrome, 'z', s * 0.82 + dx, 0.72, zAvant + 0.002, { seg: 18 }); cylindre(pc, 0.07, 0.03, MAT.phare, 'z', s * 0.82 + dx, 0.72, zAvant + 0.008, { seg: 18 }); } // deux phares ronds
    boite(pc, 0.13, 0.1, 0.03, MAT.clignotant, s * 1.165, 0.74, zAvant - 0.1, 0.01).rotation.y = s * 0.75; // clignotant dans le coin
    cylindre(pc, 0.05, 0.03, MAT.phare, 'z', s * 0.5, 0.58, zAvant - 0.002, { seg: 14 }); // antibrouillard
  }
  plaque(pc, 0.5, 0.11, plaqueTexte('VD · 271 828', { l: 512, h: 112, bord: '#111111' }), 0, 0.62, zAvant + 0.002, 0);
  cylindre(pc, 0.03, 0.08, MAT.acier, 'z', 0.3, 0.535, zAvant, { seg: 10 }); // axe de remorquage
  // rétroviseurs (grands, sur bras)
  const rv = groupe(g, 0, 0, 0, 'rétroviseurs');
  for (const s of [-1, 1]) retroviseur(rv, s * (L / 2 - 0.02), 2.2, zf - 0.2, s, { grand: true, portee: 0.3 });
  // rampe de toit : arceau chromé, gyrophares, phares de travail, feux de gabarit
  const rt = groupe(g, 0, 0, 0, 'rampe de toit');
  tube(rt, [[-0.95, 2.86, zf - 0.6], [-0.95, 3.02, zf - 0.6], [0.95, 3.02, zf - 0.6], [0.95, 2.86, zf - 0.6]], 0.02, MAT.chrome, { lisse: 0.1, seg: 8 });
  for (const s of [-1, 1]) {
    gyrophare(rt, s * 0.75, 3.03, zf - 0.6); boite(rt, 0.13, 0.09, 0.06, MAT.phare, s * 0.35, 3.08, zf - 0.58, 0.01); boite(rt, 0.15, 0.11, 0.05, N, s * 0.35, 3.08, zf - 0.6, 0.012);
    boite(rt, 0.1, 0.04, 0.012, MAT.clignotant, s * 1.1, 2.84, zf - 0.37, 0.004); // feu de gabarit du toit
  }
  // intérieur : plancher sombre, planche de bord, volant (à gauche : x > 0), deux sièges
  const it = groupe(g, 0, 0, 0, 'intérieur');
  boite(it, L - 0.16, 0.03, 1.8, MAT.ombre, 0, 1.76, (zf + zr) / 2, 0.004);
  boite(it, L - 0.3, 0.26, 0.4, MAT.plastiqueGris, 0, 1.86, zf - 0.33, 0.06); // planche de bord
  boite(it, 0.5, 0.12, 0.22, MAT.plastique, 0.55, 2.0, zf - 0.36, 0.04); // combiné d'instruments
  { const vol = ajouter(it, new THREE.TorusGeometry(0.21, 0.02, 8, 28), MAT.plastique, 0.55, 2.0, zf - 0.66); vol.rotation.x = -1.1;
    barre(it, [0.55, 1.9, zf - 0.5], [0.55, 2.0, zf - 0.66], 0.045, MAT.plastique, { rond: true }); barre(it, [0.38, 2.02, zf - 0.67], [0.72, 2.02, zf - 0.67], 0.03, MAT.plastique); }
  for (const x of [-0.6, 0.55]) siege(it, x, 1.42, zf - 1.3);
  return g;
}

/**
 * Châssis 8×4 : longerons, traverses, essieux, 8 roues à l'avant (simples) et 16 pneus à l'arrière (jumelés), réservoir,
 * pot d'échappement, AdBlue, bouteilles d'air, coffre à batteries, protections latérales, feux arrière, barre anti-encastrement.
 * zAvant : pare-chocs ; zArriere : bout du châssis. garde-boue arrière : 'arc' (benne) ou 'plat' (toupie). couleurJante : matière.
 * Renvoie { essieux: [z1, z2, z3, z4], haut: hauteur du dessus des longerons }.
 */
export function chassis8x4(parent, zAvant, zArriere, { gardeBoue = 'arc', couleurGardeBoue = MAT.plastique, essieu2 = true, ponts = [5.75, 7.12] } = {}) {
  // essieu2 : faux = un seul essieu avant (camion 6×4 ou 4×2) ; ponts : distances du pare-chocs aux ponts arrière (1 ou 2)
  const g = groupe(parent, 0, 0, 0, 'chassis');
  const N = MAT.chassis, R = 0.54, H = 1.02;
  const z1 = zAvant - 1.45, z2 = zAvant - 3.4, z3 = zAvant - ponts[0], z4 = zAvant - ponts[ponts.length - 1];
  const av = essieu2 ? [z1, z2] : [z1], ar = z3 === z4 ? [z3] : [z3, z4];
  // longerons en U et traverses
  for (const s of [-1, 1]) boite(g, 0.08, 0.28, zAvant - 0.5 - zArriere, N, s * 0.4, H - 0.14, (zAvant - 0.5 + zArriere) / 2, 0.01);
  for (const z of [zAvant - 0.9, z1 - 0.9, z2 - 0.8, (z2 + z3) / 2, z3 + 0.68, z4 - 0.7, zArriere + 0.1]) boite(g, 0.74, 0.2, 0.09, N, 0, H - 0.15, z, 0.01);
  // essieux avant (poutres), amortisseurs, lames
  for (const z of av) {
    boite(g, 1.9, 0.12, 0.14, N, 0, R - 0.02, z, 0.03);
    for (const s of [-1, 1]) { boite(g, 0.09, 0.1, 1.5, N, s * 0.48, R + 0.14, z, 0.02); barre(g, [s * 0.62, R + 0.05, z + 0.2], [s * 0.5, H - 0.05, z + 0.32], 0.07, MAT.acierSombre, { rond: true }); }
  }
  // ponts arrière : carter rond, trompettes, arbre de transmission, balancier
  for (const z of ar) {
    cylindre(g, 0.09, 1.6, N, 'x', 0, R, z, { seg: 14 });
    sphere(g, 0.26, N, 0, R, z, { ez: 1.05, seg: 16 });
  }
  cylindre(g, 0.055, z2 - 0.4 - z3, MAT.acierSombre, 'z', 0, R + 0.1, (z2 - 0.4 + z3) / 2, { seg: 10 });
  if (z3 !== z4) cylindre(g, 0.05, z3 - z4, MAT.acierSombre, 'z', 0, R + 0.05, (z3 + z4) / 2, { seg: 10 });
  for (const s of [-1, 1]) { boite(g, 0.1, 0.16, 1.5, N, s * 0.52, R + 0.2, (z3 + z4) / 2, 0.03); boite(g, 0.14, 0.3, 0.24, N, s * 0.52, H - 0.3, (z3 + z4) / 2, 0.03); }
  // roues
  for (const s of [-1, 1]) {
    for (const z of av) roue(g, R, 0.315, s * 1.09, z, { cote: s, sculpture: 'route', jante: 'camion' });
    for (const z of ar) roue(g, R, 0.3, s * 0.92, z, { cote: s, sculpture: 'route', jante: 'creuse', jumelee: true });
  }
  // garde-boue du 2e essieu et des essieux arrière
  for (const s of [-1, 1]) {
    if (essieu2) profil(g, arcEpais(z2, R, 0.6, 0.64, 15, 165), 0.38, couleurGardeBoue, { x: s * 1.06, arrondi: 0.01 });
    if (gardeBoue === 'arc') for (const z of ar) profil(g, arcEpais(z, R, 0.6, 0.64, ar.length === 1 ? 12 : z === z3 ? 60 : 12, z === z3 ? 168 : 120), 0.66, couleurGardeBoue, { x: s * 0.92, arrondi: 0.01 });
    else profil(g, [[z3 + 0.72, R - 0.1], [z3 + 0.62, R + 0.55], [z3 + 0.45, R + 0.66], [z4 - 0.45, R + 0.66], [z4 - 0.62, R + 0.55], [z4 - 0.72, R - 0.1], [z4 - 0.68, R - 0.1], [z4 - 0.58, R + 0.52], [z4 - 0.43, R + 0.62], [z3 + 0.43, R + 0.62], [z3 + 0.58, R + 0.52], [z3 + 0.68, R - 0.1]], 0.68, couleurGardeBoue, { x: s * 0.92, arrondi: 0.01 });
    boite(g, 0.62, 0.34, 0.02, MAT.caoutchouc, s * 0.92, 0.36, z4 - 0.7, 0.004); // bavette arrière
    if (essieu2) boite(g, 0.38, 0.3, 0.02, MAT.caoutchouc, s * 1.06, 0.38, z2 - 0.66, 0.004);
  }
  // entre le 2e essieu et le pont : réservoir (à droite, x < 0), pot d'échappement et AdBlue (à gauche)
  const zm = (z2 + z3) / 2;
  { const r = groupe(g, -0.86, 0.66, zm + 0.02, 'reservoir');
    const c = ajouter(r, new THREE.CapsuleGeometry(0.3, 0.72, 6, 20), MAT.alu); c.rotation.x = Math.PI / 2; c.scale.set(1.05, 1, 1);
    for (const z of [-0.26, 0.26]) boite(r, 0.66, 0.035, 0.05, MAT.acierSombre, 0, 0.3, z, 0.006); // sangles
    cylindre(r, 0.05, 0.05, MAT.plastique, 'y', -0.1, 0.31, 0.12, { seg: 12 });
  }
  boite(g, 0.56, 0.58, 0.74, MAT.acierSombre, 0.88, 0.66, zm + 0.2, 0.05); // pot d'échappement (caisson)
  plaque(g, 0.6, 0.44, grilleTrous('#3a3c3e'), 1.164, 0.68, zm + 0.2, Math.PI / 2);
  boite(g, 0.5, 0.48, 0.34, MAT.plastique, 0.9, 0.62, zm - 0.42, 0.06); // AdBlue
  cylindre(g, 0.045, 0.04, peinture('#1f6fd0', { rugosite: 0.5 }), 'y', 1.0, 0.88, zm - 0.42, { seg: 12 });
  // entre les deux essieux avant : coffre à batteries (à gauche) et bouteilles d'air (à droite)
  const za = (z1 + z2) / 2;
  boite(g, 0.5, 0.42, 0.56, MAT.plastique, 0.9, 0.7, za - 0.05, 0.03);
  boite(g, 0.46, 0.03, 0.5, toleLarmee('#4a4e52'), 0.9, 0.925, za - 0.05, 0.005);
  for (const y of [0.56, 0.84]) cylindre(g, 0.12, 0.6, N, 'z', -0.86, y, za - 0.05, { seg: 14 });
  // protections latérales (lisses en alu) entre le 2e essieu et le pont
  for (const s of [-1, 1]) for (const y of [0.48, 0.7]) boite(g, 0.03, 0.1, z2 - z3 - 1.36, MAT.alu, s * 1.225, y, zm, 0.008);
  // arrière : traverse des feux, barre anti-encastrement rayée rouge / blanc, plaque
  boite(g, 2.4, 0.16, 0.07, N, 0, 0.94, zArriere + 0.04, 0.01);
  for (const s of [-1, 1]) { feuArriere(g, s * 0.95, 0.94, zArriere, 0.34, 0.12); barre(g, [s * 0.4, H - 0.2, zArriere + 0.2], [s * 0.4, 0.55, zArriere + 0.08], 0.07, N); }
  boite(g, 2.3, 0.12, 0.1, N, 0, 0.52, zArriere + 0.06, 0.015);
  bandeDanger(g, 2.26, 0.1, 0, 0.52, zArriere + 0.005, Math.PI, '#d81e1e', '#f4f4f4');
  plaque(g, 0.5, 0.11, plaqueTexte('VD · 271 828', { l: 512, h: 112, bord: '#111111' }), 0, 0.76, zArriere - 0.002, Math.PI);
  return { essieux: [z1, z2, z3, z4], haut: H };
}

/** Échappement vertical derrière la cabine (à droite) et prise d'air haute (à gauche). zr : z de l'arrière de la cabine. */
export function echappementVertical(parent, zr, haut = 3.1) {
  const g = groupe(parent, 0, 0, 0, 'echappement');
  tube(g, [[-0.86, 0.95, zr - 0.2], [-1.0, 1.05, zr - 0.13], [-1.05, 1.4, zr - 0.12], [-1.05, haut - 0.12, zr - 0.12], [-1.05, haut, zr - 0.2]], 0.055, MAT.acierSombre, { lisse: 0.25, seg: 12 });
  const p = ajouter(g, new THREE.CylinderGeometry(0.085, 0.085, 1.1, 16, 1, true), grilleTrous('#5a5d60'), -1.05, 2.0, zr - 0.12); p.material.side = THREE.DoubleSide; // tôle perforée pare-chaleur
  // prise d'air haute
  boite(g, 0.16, 1.5, 0.12, MAT.plastique, 1.06, 2.0, zr - 0.1, 0.04);
  boite(g, 0.2, 0.26, 0.16, MAT.plastique, 1.06, 2.86, zr - 0.1, 0.05);
  return g;
}
