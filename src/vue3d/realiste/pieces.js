// Pièces détaillées communes aux modèles 3D « réalistes » (0.385.0) : roues (pneu sculpté, jante, écrous), chenilles (patins
// à arêtes, barbotin denté, galets, brin du haut qui pend un peu), vérins, flexibles, cabine vitrée avec son intérieur, siège,
// phares, gyrophare, rétroviseurs, marchepieds, mains courantes. Repère : voir formes.js (avant = +z, hauteur = y).
import * as THREE from 'three';
import { MAT, peinture, bandesDanger, toleLarmee } from './matieres.js';
import { ajouter, groupe, boite, cylindre, barre, tube, profil, revolution, plaque, copies, reunir, sphere } from './formes.js';

// ------------------------------------------------------------------ Roues

/**
 * Roue d'axe x : centre (x, y = rayon, z). largeur : largeur du pneu. cote : +1 si le dehors de la roue est vers +x, −1 sinon.
 * sculpture : 'route' (rainures), 'chantier' (gros pavés en chevrons), 'tracteur' (barrettes en biais), 'lisse' (compacteur à pneus).
 * jante : 'camion' (bombée, 10 écrous), 'creuse' (roue arrière jumelée ou engin : disque en retrait, moyeu qui sort),
 * 'voiture' (alliage à 5 branches), 'tole' (disque simple). jumelee : deux pneus côte à côte (le x donné est le milieu).
 * couleurJante : matière de la jante (MAT.jante par défaut).
 */
export function roue(parent, rayon, largeur, x, z, { cote = 1, sculpture = 'route', jante = 'camion', jumelee = false, couleurJante = MAT.jante, y = rayon, rayonJante = rayon * 0.56 } = {}) {
  const g = groupe(parent, x, y, z, 'roue');
  const R = rayon, W = largeur, Rj = rayonJante;
  const pneu = (dx) => {
    const w = W / 2, h = R - Rj;
    // flanc bombé, épaule arrondie, bande de roulement (avec rainures pour la route)
    const pts = [[Rj - 0.01, -w * 0.78], [Rj + h * 0.12, -w * 0.9], [Rj + h * 0.45, -w], [Rj + h * 0.78, -w * 0.96], [R - 0.012, -w * 0.84], [R, -w * 0.7]];
    if (sculpture === 'route') for (const a of [-0.36, 0, 0.36]) pts.push([R, (a - 0.07) * W], [R - 0.014, (a - 0.04) * W], [R - 0.014, (a + 0.04) * W], [R, (a + 0.07) * W]);
    pts.push([R, w * 0.7], [R - 0.012, w * 0.84], [Rj + h * 0.78, w * 0.96], [Rj + h * 0.45, w], [Rj + h * 0.12, w * 0.9], [Rj - 0.01, w * 0.78]);
    revolution(g, pts, MAT.pneu, 'x', dx, 0, 0, 44);
    // sculptures
    const poses = [];
    if (sculpture === 'chantier' || sculpture === 'tracteur') {
      const n = sculpture === 'tracteur' ? 16 : Math.max(14, Math.round((2 * Math.PI * R) / 0.24));
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const a = ((i + (s > 0 ? 0.5 : 0)) / n) * Math.PI * 2;
        poses.push({ p: [dx + s * W * 0.23, Math.sin(a) * (R + 0.004), Math.cos(a) * (R + 0.004)], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - a, s * (sculpture === 'tracteur' ? 0.7 : 0.42), 0, 'XYZ')) });
      }
      const pave = sculpture === 'tracteur' ? new THREE.BoxGeometry(W * 0.56, 0.05, 0.05) : new THREE.BoxGeometry(W * 0.46, 0.034, (2 * Math.PI * R) / n * 0.52);
      copies(g, pave, MAT.pneu, poses);
    } else if (sculpture === 'route') {
      const n = Math.round((2 * Math.PI * R) / 0.06);
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const a = (i / n) * Math.PI * 2;
        poses.push({ p: [dx + s * W * 0.43, Math.sin(a) * (R - 0.008), Math.cos(a) * (R - 0.008)], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - a, 0, 0)) });
      }
      copies(g, new THREE.BoxGeometry(W * 0.1, 0.012, 0.028), MAT.pneu, poses);
    }
  };
  if (jumelee) { pneu(-W * 0.54); pneu(W * 0.54); } else pneu(0);
  cylindre(g, Rj * 0.92, 0.08, MAT.acierSombre, 'x', -cote * (jumelee ? W * 0.75 : W * 0.22), 0, 0, { seg: 24 }); // tambour de frein (ferme la roue côté châssis)
  // jante : rebord, disque, moyeu, écrous
  const ext = cote * (jumelee ? W * 1.04 : W / 2); // bord extérieur du pneu
  const j = groupe(g, 0, 0, 0);
  if (cote < 0) j.rotation.y = Math.PI; // la jante regarde vers le dehors
  const e = Math.abs(ext);
  const creux = jante === 'creuse' ? Math.min(0.16, W * 0.45) : jante === 'voiture' ? 0.03 : 0;
  if (jante === 'voiture') {
    revolution(j, [[Rj - 0.012, e - 0.07], [Rj, e - 0.03], [Rj, e - 0.012], [Rj - 0.03, e - 0.014], [Rj - 0.035, e - 0.05], [0.02, e - 0.07]], MAT.ombre, 'x', 0, 0, 0, 36);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      for (const d of [-0.11, 0.11]) barre(j, [e - 0.03, Math.sin(a) * 0.05, Math.cos(a) * 0.05], [e - 0.018, Math.sin(a + d) * (Rj - 0.02), Math.cos(a + d) * (Rj - 0.02)], 0.028, MAT.alu, { section: [0.02, 0.03] });
    }
    revolution(j, [[Rj - 0.03, e - 0.03], [Rj, e - 0.03], [Rj, e - 0.01], [Rj - 0.03, e - 0.012]], MAT.alu, 'x', 0, 0, 0, 36);
    cylindre(j, 0.06, 0.03, MAT.alu, 'x', e - 0.025, 0, 0, { seg: 20 });
  } else {
    const bombe = jante === 'camion' ? 0.05 : 0;
    revolution(j, [
      [Rj - 0.04, e - 0.2], [Rj + 0.012, e - 0.05], [Rj + 0.012, e - 0.012], [Rj - 0.02, e - 0.015], [Rj - 0.035, e - 0.05 - creux],
      [Rj * 0.62, e - 0.05 - creux + bombe * 0.6], [Rj * 0.4, e - 0.04 - creux + bombe], [0.0, e - 0.04 - creux + bombe],
    ], couleurJante, 'x', 0, 0, 0, 36);
    // lumières de la jante (trous ovales sombres)
    const nt = jante === 'tole' ? 0 : 10, trous = [];
    for (let i = 0; i < nt; i++) { const a = ((i + 0.5) / nt) * Math.PI * 2; trous.push({ p: [e - 0.046 - creux + bombe * 0.35, Math.sin(a) * Rj * 0.78, Math.cos(a) * Rj * 0.78], r: [a, 0, 0], e: [1, 1, 1.5] }); }
    if (nt) copies(j, new THREE.CylinderGeometry(Rj * 0.075, Rj * 0.075, 0.012, 10).rotateZ(Math.PI / 2), MAT.ombre, trous);
    // moyeu et écrous
    const xm = e - 0.04 - creux + bombe;
    const rm = jante === 'creuse' ? Rj * 0.42 : Rj * 0.3;
    cylindre(j, rm, jante === 'creuse' ? creux * 0.9 + 0.04 : 0.05, jante === 'creuse' ? couleurJante : MAT.acierSombre, 'x', xm + (jante === 'creuse' ? creux * 0.45 : 0.02), 0, 0, { seg: 24, rayon2: rm * 0.82 });
    cylindre(j, rm * 0.45, 0.03, MAT.acierSombre, 'x', xm + (jante === 'creuse' ? creux * 0.9 + 0.02 : 0.05), 0, 0, { seg: 16 });
    const ne = 10, ecrous = [];
    for (let i = 0; i < ne; i++) { const a = (i / ne) * Math.PI * 2; ecrous.push({ p: [xm + 0.012, Math.sin(a) * Rj * 0.5, Math.cos(a) * Rj * 0.5], r: [a, 0, 0] }); }
    copies(j, new THREE.CylinderGeometry(0.016, 0.016, 0.03, 6).rotateZ(Math.PI / 2), MAT.chrome, ecrous);
  }
  return g;
}

// ------------------------------------------------------------------ Chenilles

/**
 * Train de chenille (un côté), centré en x, posé au sol, avant vers +z : entraxe entre le barbotin (arrière) et la roue
 * folle (avant), rayons, largeur du patin. type : 'acier' (patins à 3 arêtes) ou 'caoutchouc' (bande continue à crampons).
 * couleur : matière du longeron et du réducteur. cote : +1 = dehors vers +x. pas : longueur d'un patin.
 * Renvoie le groupe ; hauteur totale ≈ 2 × rayonBarbotin + 0,09.
 */
export function chenille(parent, x, { entraxe = 3.3, rayonBarbotin = 0.33, rayonFolle = 0.3, largeur = 0.6, type = 'acier', couleur = MAT.chassis, cote = 1, pas = type === 'acier' ? 0.19 : 0.075, galets = null, fleche = 0.035 } = {}) {
  const g = groupe(parent, x, 0, 0, 'chenille');
  const E = entraxe / 2, rB = rayonBarbotin, rF = rayonFolle, t = type === 'acier' ? 0.05 : 0.035;
  // ligne moyenne de la chenille : points [z, y]
  const ligne = [];
  for (let i = 0; i < 24; i++) ligne.push([E - (2 * E * i) / 24, t]); // brin du bas, de l'avant vers l'arrière
  for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 - (Math.PI * i) / 16; ligne.push([-E + Math.cos(a) * rB, rB + t + Math.sin(a) * rB]); } // autour du barbotin
  for (let i = 1; i < 40; i++) { const u = i / 40; ligne.push([-E + 2 * E * u, 2 * rB + t + (2 * rF - 2 * rB) * u - fleche * Math.sin(3 * Math.PI * u) ** 2]); } // brin du haut, qui pend entre les rouleaux
  for (let i = 0; i <= 16; i++) { const a = Math.PI / 2 - (Math.PI * i) / 16; ligne.push([E + Math.cos(a) * rF, rF + t + Math.sin(a) * rF]); } // autour de la roue folle
  const cumul = [0];
  for (let i = 0; i < ligne.length; i++) { const a = ligne[i], b = ligne[(i + 1) % ligne.length]; cumul.push(cumul[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = cumul[ligne.length];
  const pointA = (s) => {
    s = ((s % total) + total) % total;
    let i = 0;
    while (i < ligne.length - 1 && cumul[i + 1] < s) i++;
    const a = ligne[i], b = ligne[(i + 1) % ligne.length], u = (s - cumul[i]) / Math.max(1e-9, cumul[i + 1] - cumul[i]);
    const tz = b[0] - a[0], ty = b[1] - a[1], n = Math.hypot(tz, ty) || 1;
    return { z: a[0] + tz * u, y: a[1] + ty * u, tz: tz / n, ty: ty / n };
  };
  const n = Math.max(8, Math.round(total / pas)), p = total / n;
  const base = new THREE.Matrix4(), poses = [];
  for (let i = 0; i < n; i++) {
    const { z, y, tz, ty } = pointA(i * p);
    const zl = new THREE.Vector3(0, ty, tz), yl = new THREE.Vector3(0, -tz, ty), xl = new THREE.Vector3().crossVectors(yl, zl); // y du patin vers l'intérieur de la boucle
    base.makeBasis(xl, yl, zl);
    poses.push({ p: [0, y, z], q: new THREE.Quaternion().setFromRotationMatrix(base) });
  }
  if (type === 'acier') {
    // patin : plaque, 3 arêtes dessous (dehors), maillon dessus (dedans)
    const patin = reunir([
      new THREE.BoxGeometry(largeur, 0.022, p * 0.94),
      new THREE.BoxGeometry(largeur, 0.03, 0.022).translate(0, -0.024, -p * 0.3),
      new THREE.BoxGeometry(largeur, 0.026, 0.02).translate(0, -0.022, 0),
      new THREE.BoxGeometry(largeur, 0.022, 0.018).translate(0, -0.02, p * 0.3),
      new THREE.BoxGeometry(0.05, 0.07, p * 0.98).translate(-0.085, 0.045, 0),
      new THREE.BoxGeometry(0.05, 0.07, p * 0.98).translate(0.085, 0.045, 0),
    ]);
    copies(g, patin, MAT.patin, poses);
  } else {
    // bande de caoutchouc continue + crampons
    const ext = [], int = [];
    for (let i = 0; i < 160; i++) { const { z, y, tz, ty } = pointA((i / 160) * total); ext.push([z + ty * 0.02, y - tz * 0.02]); int.push([z - ty * 0.02, y + tz * 0.02]); }
    profil(g, ext, largeur, MAT.pneu, { arrondi: 0.008, trous: [int] });
    copies(g, new THREE.BoxGeometry(largeur * 0.98, 0.028, p * 0.5), MAT.pneu, poses.map((o) => ({ ...o, p: [0, o.p[1], o.p[2]], e: [1, 1, 1] })).map((o) => { const v = new THREE.Vector3(0, -0.03, 0).applyQuaternion(o.q); return { ...o, p: [o.p[0], o.p[1] + v.y, o.p[2] + v.z] }; }));
    copies(g, new THREE.BoxGeometry(0.07, 0.05, p * 0.6), MAT.pneu, poses.filter((_, i) => i % 2 === 0).map((o) => { const v = new THREE.Vector3(0, 0.04, 0).applyQuaternion(o.q); return { ...o, p: [0, o.p[1] + v.y, o.p[2] + v.z] }; }));
  }
  const li = largeur * 0.42; // largeur des roues intérieures
  // barbotin denté (arrière) + réducteur
  { const dents = 21, pts = [];
    for (let i = 0; i < dents * 2; i++) { const a = (i / (dents * 2)) * Math.PI * 2, r = i % 2 ? rB - 0.03 : rB - 0.085; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const b = profil(g, pts, 0.07, MAT.acierSombre, { arrondi: 0.004 }); b.position.set(0, rB + t, -E);
    cylindre(g, rB * 0.72, li + 0.1, couleur, 'x', cote * 0.02, rB + t, -E, { seg: 28 });
    cylindre(g, rB * 0.5, 0.06, couleur, 'x', cote * (li / 2 + 0.09), rB + t, -E, { seg: 24, rayon2: rB * 0.4 });
    const boulons = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; boulons.push({ p: [cote * (li / 2 + 0.075), rB + t + Math.sin(a) * rB * 0.6, -E + Math.cos(a) * rB * 0.6] }); }
    copies(g, new THREE.CylinderGeometry(0.014, 0.014, 0.025, 6).rotateZ(Math.PI / 2), MAT.acier, boulons);
  }
  // roue folle (avant) : deux joues et une gorge
  revolution(g, [[0.05, -li / 2], [rF - 0.03, -li / 2], [rF - 0.02, -li / 2 + 0.03], [rF - 0.06, -0.05], [rF - 0.02, -0.04], [rF - 0.02, 0.04], [rF - 0.06, 0.05], [rF - 0.02, li / 2 - 0.03], [rF - 0.03, li / 2], [0.05, li / 2]], MAT.acierSombre, 'x', 0, rF + t, E, 32);
  cylindre(g, 0.07, li + 0.06, couleur, 'x', 0, rF + t, E, { seg: 16 });
  // galets du bas, rouleaux porteurs
  const ng = galets ?? Math.max(3, Math.round((2 * E - rB - rF) / 0.42));
  const z0 = -E + rB + 0.12, z1 = E - rF - 0.12, rg = Math.min(0.11, rB * 0.36);
  const pg = []; for (let i = 0; i < ng; i++) pg.push({ p: [0, t + 0.035 + rg, ng > 1 ? z0 + ((z1 - z0) * i) / (ng - 1) : 0] });
  copies(g, reunir([new THREE.CylinderGeometry(rg, rg, li * 0.9, 16).rotateZ(Math.PI / 2), new THREE.CylinderGeometry(rg + 0.025, rg + 0.025, 0.03, 16).rotateZ(Math.PI / 2).translate(-0.12, 0, 0), new THREE.CylinderGeometry(rg + 0.025, rg + 0.025, 0.03, 16).rotateZ(Math.PI / 2).translate(0.12, 0, 0)]), MAT.acierSombre, pg);
  const yh = 2 * Math.min(rB, rF) + t - 0.06;
  for (const u of [1 / 3, 2 / 3]) cylindre(g, 0.065, li * 0.8, MAT.acierSombre, 'x', 0, yh - 0.03, -E + 2 * E * u, { seg: 14 });
  // longeron : caisson aux bouts en biais, glissières de guidage
  const hb = t + 0.07 + rg * 2, hh = yh - 0.11;
  profil(g, [[z0 - 0.12, hb - rg], [z1 + 0.05, hb - rg], [z1 + 0.16, hb + 0.02], [z1 + 0.1, hh], [z0 + 0.1, hh], [z0 - 0.2, hb + 0.12]], li * 0.92, couleur, { arrondi: 0.02 });
  for (const s of [-1, 1]) profil(g, [[z1 - 0.1, hb - rg + 0.03], [E + 0.05, rF + t - 0.09], [E + 0.05, rF + t + 0.09], [z1 - 0.1, hh - 0.03]], 0.035, couleur, { x: s * (li / 2 + 0.03), arrondi: 0.008 }); // fourche de la roue folle
  for (const zz of [z0 + 0.25, (z0 + z1) / 2, z1 - 0.25]) boite(g, li + 0.07, 0.11, 0.42, couleur, 0, t + 0.05 + rg, zz, 0.01); // guides de chaîne
  for (const u of [1 / 3, 2 / 3]) boite(g, 0.09, 0.14, 0.09, couleur, 0, hh + 0.04, -E + 2 * E * u, 0.01);
  return g;
}

// ------------------------------------------------------------------ Hydraulique

/**
 * Vérin hydraulique entre a (fond du corps) et b (bout de la tige) : corps peint, tête, tige chromée, œils aux deux bouts.
 * rayon : rayon du corps. mat : matière du corps. part : part de la longueur prise par le corps (0,55 = vérin mi-sorti).
 */
export function verin(parent, a, b, rayon = 0.07, mat = MAT.chassis, { part = 0.56, oeil = 'x' } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
  d.normalize();
  const m = A.clone().addScaledVector(d, L * part), m0 = A.clone().addScaledVector(d, rayon * 0.9);
  const g = groupe(parent, 0, 0, 0, 'verin');
  barre(g, m0.toArray(), m.toArray(), rayon * 2, mat, { rond: true, seg: 20 });
  barre(g, m.clone().addScaledVector(d, -rayon * 0.5).toArray(), m.clone().addScaledVector(d, rayon * 0.35).toArray(), rayon * 2.3, mat, { rond: true, seg: 20 }); // tête du corps
  barre(g, m.toArray(), B.clone().addScaledVector(d, -rayon * 0.8).toArray(), rayon * 1.05, MAT.chrome, { rond: true, seg: 16 });
  for (const P of [A, B]) cylindre(g, rayon * 0.95, rayon * 1.7, P === A ? mat : MAT.acierSombre, oeil, P.x, P.y, P.z, { seg: 16 });
  return g;
}

/** Flexible hydraulique (tube de caoutchouc noir) qui suit des points, avec un raccord métallique à chaque bout. */
export function flexible(parent, points, rayon = 0.018) {
  const t = tube(parent, points, rayon, MAT.caoutchouc, { lisse: 0.5, seg: 8 });
  for (const p of [points[0], points[points.length - 1]]) sphere(parent, rayon * 1.5, MAT.acier, p[0], p[1], p[2], { seg: 8 });
  return t;
}

/** Axe d'articulation (gros boulon) d'axe x, centre (x, y, z), avec ses deux rondelles. */
export function axe(parent, x, y, z, longueur, rayon = 0.045) {
  cylindre(parent, rayon, longueur, MAT.acier, 'x', x, y, z, { seg: 16 });
  for (const s of [-1, 1]) cylindre(parent, rayon * 1.6, 0.02, MAT.acierSombre, 'x', x + s * (longueur / 2 - 0.01), y, z, { seg: 16 });
}

// ------------------------------------------------------------------ Cabine

/** Garde la partie d'un polygone [[z, y]…] au-dessus (haut = true) ou au-dessous de la hauteur y0. */
function couper(pts, y0, haut) {
  const res = [], dedans = (p) => (haut ? p[1] >= y0 : p[1] <= y0);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    if (dedans(a)) res.push(a);
    if (dedans(a) !== dedans(b)) { const u = (y0 - a[1]) / (b[1] - a[1]); res.push([a[0] + (b[0] - a[0]) * u, y0]); }
  }
  return res;
}

/** Siège de conducteur (assise, dossier, appuie-tête, accoudoirs, pied) tourné vers +z, base au point (x, y, z). */
export function siege(parent, x, y, z, { mat = MAT.tissu } = {}) {
  const g = groupe(parent, x, y, z, 'siege');
  boite(g, 0.3, 0.22, 0.3, MAT.plastique, 0, 0.11, 0, 0.03); // pied à suspension
  boite(g, 0.5, 0.1, 0.48, mat, 0, 0.28, 0.02, 0.04);
  const d = boite(g, 0.48, 0.6, 0.1, mat, 0, 0.6, -0.22, 0.04); d.rotation.x = -0.14;
  const t = boite(g, 0.26, 0.17, 0.08, mat, 0, 0.98, -0.27, 0.035); t.rotation.x = -0.14;
  for (const s of [-1, 1]) boite(g, 0.07, 0.05, 0.32, MAT.plastique, s * 0.3, 0.46, 0, 0.02);
  return g;
}

/**
 * Cabine vitrée d'engin d'après son profil de côté. cote : [[z, y]…] dans le sens des aiguilles vu depuis +x… peu importe le
 * sens. faces[i] : ce qui ferme la face entre le point i et le point i + 1 sur toute la largeur : 'verre', 'tole' (peinte),
 * 'toit' (tôle qui déborde un peu) ou 'vide'. allege : hauteur (y) sous laquelle les côtés sont en tôle (au-dessus : vitre).
 * mat : peinture de la tôle. montant : épaisseur des montants (noirs). Renvoie le groupe (origine = celle du profil).
 */
export function cabine(parent, { cote, largeur, faces, allege, mat, montant = 0.07, matMontant = MAT.chassis, x = 0, interieur = true, siegeZ = null, siegeY = null }) {
  const g = groupe(parent, x, 0, 0, 'cabine');
  const l2 = largeur / 2, m = montant;
  const yMin = Math.min(...cote.map((p) => p[1])), zMin = Math.min(...cote.map((p) => p[0])), zMax = Math.max(...cote.map((p) => p[0]));
  // côtés : tôle en bas, vitre en haut
  const bas = couper(cote, allege, false), haut = couper(cote, allege, true);
  for (const s of [-1, 1]) {
    if (bas.length >= 3) profil(g, bas, 0.03, mat, { x: s * (l2 - 0.015), arrondi: 0.006 });
    if (haut.length >= 3) { const v = profil(g, haut, 0.012, MAT.verre, { x: s * (l2 - 0.02), arrondi: 0 }); v.castShadow = false; }
    cote.forEach((a, i) => { const b = cote[(i + 1) % cote.length]; barre(g, [s * (l2 - m / 2), a[1], a[0]], [s * (l2 - m / 2), b[1], b[0]], m, matMontant); });
    barre(g, [s * (l2 - m / 2 + 0.004), allege, zMin + m / 2], [s * (l2 - m / 2 + 0.004), allege, zMax - m / 2], m * 0.7, matMontant);
  }
  // faces en travers
  cote.forEach((a, i) => {
    const b = cote[(i + 1) % cote.length], f = faces[i] ?? 'vide';
    barre(g, [-l2 + m / 2, a[1], a[0]], [l2 - m / 2, a[1], a[0]], m, matMontant); // traverse à chaque angle
    if (f === 'vide') return;
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dz = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
    const ep = f === 'verre' ? 0.012 : 0.03, deb = f === 'toit' ? 0.03 : -0.01;
    const p = boite(g, largeur + 2 * deb - (f === 'verre' ? 2 * m - 0.02 : 0), L + (f === 'toit' ? 0.08 : -0.02), ep, f === 'verre' ? MAT.verre : mat, 0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2, f === 'verre' ? 0 : 0.012);
    p.rotation.x = Math.atan2(dz, dy); // la hauteur de la plaque suit le segment
    if (f === 'verre') p.castShadow = false;
  });
  if (interieur) {
    const zs = siegeZ ?? (zMin + zMax) / 2 - (zMax - zMin) * 0.12, ys = siegeY ?? yMin + 0.03;
    boite(g, largeur - 0.1, 0.03, zMax - zMin - 0.1, MAT.plastique, 0, yMin + 0.03, (zMin + zMax) / 2, 0.005); // plancher
    siege(g, 0, ys, zs);
    for (const s of [-1, 1]) { // consoles et manipulateurs
      boite(g, 0.16, 0.34, 0.5, MAT.plastiqueGris, s * 0.36, ys + 0.3, zs + 0.12, 0.03);
      barre(g, [s * 0.36, ys + 0.47, zs + 0.3], [s * 0.34, ys + 0.66, zs + 0.33], 0.03, MAT.plastique, { rond: true });
      sphere(g, 0.03, MAT.plastique, s * 0.34, ys + 0.68, zs + 0.33, { seg: 10 });
    }
    boite(g, 0.2, 0.28, 0.05, MAT.plastique, l2 - 0.2, Math.max(allege + 0.2, ys + 0.75), zMax - 0.22, 0.015); // écran
  }
  return g;
}

// ------------------------------------------------------------------ Équipements

/** Phare de travail carré à LED sur une patte, tourné vers dir ([x, y, z] à peu près). */
export function phareTravail(parent, x, y, z, dir = [0, 0, 1], taille = 0.11) {
  const g = groupe(parent, x, y, z);
  boite(g, taille, taille, taille * 0.55, MAT.plastique, 0, 0, 0, 0.015);
  boite(g, taille * 0.84, taille * 0.84, 0.012, MAT.phare, 0, 0, taille * 0.28, 0.004);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...dir).normalize());
  return g;
}

/** Gyrophare orange sur son socle (base au point donné). */
export function gyrophare(parent, x, y, z) {
  cylindre(parent, 0.062, 0.035, MAT.plastique, 'y', x, y + 0.018, z, { seg: 16 });
  cylindre(parent, 0.055, 0.1, MAT.clignotant, 'y', x, y + 0.085, z, { seg: 16, rayon2: 0.048 });
  sphere(parent, 0.048, MAT.clignotant, x, y + 0.135, z, { ey: 0.5, seg: 12 });
}

/** Rétroviseur sur un bras en tube, côté s = ±1 (dehors), miroir tourné vers l'arrière. grand : rétroviseur de camion. */
export function retroviseur(parent, x, y, z, s = 1, { grand = false, portee = 0.32 } = {}) {
  const h = grand ? 0.42 : 0.26, l = grand ? 0.2 : 0.17;
  tube(parent, [[x, y + h * 0.4, z], [x + s * portee * 0.7, y + h * 0.45, z + 0.04], [x + s * portee, y + h * 0.2, z + 0.05], [x + s * portee, y - h * 0.2, z + 0.05], [x + s * portee * 0.7, y - h * 0.45, z + 0.04], [x, y - h * 0.4, z]], 0.012, MAT.plastique, { lisse: 0.3, seg: 6 });
  boite(parent, l, h, 0.07, MAT.plastique, x + s * (portee + 0.03), y, z + 0.03, 0.03);
  const v = boite(parent, l * 0.84, h * 0.86, 0.008, MAT.chrome, x + s * (portee + 0.03), y, z - 0.008, 0.002);
  v.castShadow = false;
}

/** Marchepied : tôle antidérapante l × p à la hauteur y, tenue par deux pattes vers le haut (h). */
export function marche(parent, l, p, x, y, z, { h = 0.2, mat = MAT.chassis } = {}) {
  const m = boite(parent, l, 0.025, p, toleLarmee(), x, y, z, 0.004);
  for (const s of [-1, 1]) boite(parent, 0.02, h, p * 0.5, mat, x + s * (l / 2 - 0.01), y + h / 2, z, 0.004);
  return m;
}

/** Main courante en tube qui suit des points [x, y, z] (jaune par défaut), avec de petites platines aux deux bouts. */
export function mainCourante(parent, points, { rayon = 0.016, mat = peinture('#f2c400', { rugosite: 0.4, vernis: 0.3 }) } = {}) {
  const t = tube(parent, points, rayon, mat, { lisse: 0.2, seg: 8 });
  for (const p of [points[0], points[points.length - 1]]) cylindre(parent, rayon * 2, 0.012, MAT.chassis, 'y', p[0], p[1], p[2], { seg: 10 });
  return t;
}

/** Feu arrière (rouge + orange) dans un boîtier, l × h, face vers −z (arrière). */
export function feuArriere(parent, x, y, z, l = 0.26, h = 0.1) {
  boite(parent, l, h, 0.05, MAT.plastique, x, y, z, 0.012);
  boite(parent, l * 0.56, h * 0.76, 0.012, MAT.feuRouge, x - l * 0.17, y, z - 0.026, 0.004);
  boite(parent, l * 0.26, h * 0.76, 0.012, MAT.clignotant, x + l * 0.3, y, z - 0.026, 0.004);
}

/** Bande de danger (jaune / noir) collée sur une face : l × h, centre (x, y, z), tournée de rotY. */
export function bandeDanger(parent, l, h, x, y, z, rotY = 0, c1, c2) {
  const m = plaque(parent, l, h, bandesDanger(c1, c2), x, y, z, rotY);
  if (m.material.map) { m.material = m.material.clone(); m.material.map = m.material.map.clone(); m.material.map.wrapS = THREE.RepeatWrapping; m.material.map.repeat.set(Math.max(1, Math.round(l / (h * 4))), 1); m.material.map.needsUpdate = true; m.material.userData = { ...m.material.userData }; }
  return m;
}

/**
 * Godet de pelle en tôle : largeur en x ; la charnière (axe du balancier) est à l'origine du groupe renvoyé, le godet est
 * dessous, son fond est à plat (y = −hauteur), godet rétro : lame et dents vers −z (côté cabine). Tourner le groupe pour le poser.
 */
export function godetPelle(parent, largeur, { profondeur = 1.0, hauteur = 0.95, dents = 5, mat = MAT.chassis } = {}) {
  const g = groupe(parent, 0, 0, 0, 'godet');
  const P = profondeur, H = hauteur, ep = 0.03;
  const c = groupe(g, 0, 0, 0, 'godet'); c.rotation.y = Math.PI; // godet rétro : ouverture et dents du côté de la cabine (−z), oreilles de l'autre côté
  // profil de côté de la coque : dos arrondi sous la charnière, fond plat, lame à l'avant
  const dos = [[0.16, 0.03]];
  for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.95 + (0.55 * i) / 14); dos.push([P * 0.36 + Math.cos(a) * P * 0.46, -H * 0.52 + Math.sin(a) * H * 0.48]); }
  dos.push([P, -H]);
  const coquePts = [...dos, ...[...dos].reverse().map(([z, y], i) => (i === 0 ? [z, y + ep * 0.6] : [z + (y < -H * 0.6 ? 0 : ep), y + (y < -H * 0.6 ? ep : ep * 0.3)]))];
  profil(c, coquePts, largeur, mat, { arrondi: 0.005 });
  const flasque = [...dos, [P * 0.6, -H * 0.12], [0.34, 0.07]];
  for (const s of [-1, 1]) profil(c, flasque, 0.028, mat, { x: s * (largeur / 2 - 0.014), arrondi: 0.004 });
  for (const s of [-1, 1]) profil(c, [[P * 0.58, -H * 0.2], [P * 0.72, -H * 0.16], [P * 1.03, -H * 0.98], [P * 0.9, -H * 0.98]], 0.03, MAT.acier, { x: s * (largeur / 2 + 0.012), arrondi: 0.004 }); // lames de côté
  boite(c, largeur + 0.04, 0.035, 0.22, MAT.acier, 0, -H + 0.012, P * 0.93, 0.006); // lame d'attaque
  for (let i = 0; i < dents; i++) { // dents : porte-dent + pointe, dans le prolongement du fond
    const x = -largeur / 2 + 0.08 + (i * (largeur - 0.16)) / Math.max(1, dents - 1);
    const d = groupe(c, x, -H + 0.02, P * 1.0); d.rotation.x = Math.PI / 2 + 0.12;
    boite(d, 0.085, 0.17, 0.065, MAT.acierSombre, 0, 0.03, 0, 0.01);
    const pt = ajouter(d, new THREE.CylinderGeometry(0.03, 0.058, 0.17, 4), MAT.acier, 0, 0.19, 0); pt.rotation.y = Math.PI / 4; pt.scale.set(1.15, 1, 0.3); // pointe en biseau (pas une aiguille)
  }
  for (const s of [-1, 1]) profil(g, [[-0.1, 0.1], [0.42, 0.1], [0.5, -0.02], [0.34, -0.14], [0.0, -0.12]], 0.035, mat, { x: s * 0.17, arrondi: 0.006 }); // oreilles de fixation
  boite(c, largeur, 0.05, 0.07, mat, 0, -0.02, 0.3, 0.01); // renfort du dos
  for (const z of [P * 0.45, P * 0.7]) boite(c, largeur * 0.96, 0.02, 0.06, MAT.acier, 0, -H - 0.006, z, 0.004); // bandes d'usure sous le fond
  return g;
}
