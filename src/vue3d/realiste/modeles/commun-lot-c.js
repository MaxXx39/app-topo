// Outils communs à la voiture et au fourgon (modèles réalistes, lot C) : carrosseries galbées faites d'une « peau » tendue
// entre des tranches successives (coque() de formes.js). Une carrosserie = une caisse (le bas, avec les passages de roue
// creusés) + un pavillon vitré (pare-brise, vitres, lunette) + le toit et les montants peints par-dessus.
// Repère : avant = +z, hauteur = y, x = largeur. Les tables sont des listes [[z, valeur]…] rangées par z croissant.
import * as THREE from 'three';
import { MAT, plaqueTexte } from '../matieres.js';
import { ajouter, groupe, boite, coque, plaque, tube, sphere, dessus } from '../formes.js';

/** Valeur d'une table [[z, v]…] (z croissants) au z donné : droite entre les deux points voisins, bornée aux bouts. */
export function interp(table, z) {
  if (z <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (z <= table[i][0]) {
      const [z0, v0] = table[i - 1], [z1, v1] = table[i];
      return v0 + ((v1 - v0) * (z - z0)) / (z1 - z0);
    }
  }
  return table[table.length - 1][1];
}

/** Matière sombre visible des deux côtés (intérieur des passages de roue, dessous). */
let sombre2 = null;
export function matSombreDouble() {
  if (!sombre2) {
    sombre2 = new THREE.MeshStandardMaterial({ color: '#0d0e0f', roughness: 1, metalness: 0, side: THREE.DoubleSide });
    sombre2.userData.genre2D = 'caoutchouc';
    sombre2.userData.couleur2D = '#17181a';
    sombre2.userData.plan = false; // pas dans le dessin 2D
  }
  return sombre2;
}

/** Liste des z des tranches, de l'avant vers l'arrière, tous les « pas », avec en plus les z donnés (bords des passages de roue…). */
function tranches(zAvant, zArriere, pas, enPlus = []) {
  const zs = new Set();
  const n = Math.round((zAvant - zArriere) / pas);
  for (let i = 0; i <= n; i++) zs.add(Math.round((zAvant - ((zAvant - zArriere) * i) / n) * 1e4) / 1e4);
  for (const z of enPlus) if (z < zAvant && z > zArriere) zs.add(Math.round(z * 1e4) / 1e4);
  return [...zs].sort((a, b) => b - a);
}

/**
 * Caisse : le bas de la carrosserie, lissé, avec les passages de roue creusés.
 * o = { zAvant, zArriere, pas, demiLargeur (table), dessous (table : y du plancher), haut (table : y du dessus au bord),
 *       bombe (galbe du dessus au milieu, m), epaule (hauteur de l'arrondi entre flanc et dessus, m), seuil (hauteur du bas
 *       de caisse au-dessus du plancher), arches : [{ z, rayon, y, creux }], arcAvant / arcArriere : { debut, fleche }
 *       (nez et poupe arrondis vus de dessus) }.
 * Renvoie { maillage, flanc(z, y) → x du flanc droit, arc(z) → recul des bords, largeur(z), haut(z) }.
 */
export function caisse(parent, o, mat) {
  const { zAvant, zArriere, pas = 0.06, bombe = 0.035, epaule = 0.05, seuil = 0.02, arches = [] } = o;
  const largeur = (z) => interp(o.demiLargeur, z), dessous = (z) => interp(o.dessous, z), haut = (z) => interp(o.haut, z);
  const arc = (z) => {
    const a = o.arcAvant, b = o.arcArriere;
    if (a && z > a.debut) return a.fleche * ((z - a.debut) / (zAvant - a.debut)) ** 1.6;
    if (b && z < b.debut) return -b.fleche * ((b.debut - z) / (b.debut - zArriere)) ** 1.6;
    return 0;
  };
  // x du flanc droit à la hauteur y : un peu rentré en bas et en haut, le plus large au milieu
  const flanc = (z, y) => {
    const w = largeur(z), ys = dessous(z) + seuil, ye = haut(z) - epaule;
    const g = Math.min(1, Math.max(0, (y - ys) / Math.max(0.01, ye - ys)));
    return w * (0.962 + 0.038 * Math.sin(Math.PI * (0.08 + 0.84 * g)));
  };
  const enPlus = [];
  for (const a of arches) enPlus.push(a.z + a.rayon, a.z + a.rayon + 0.004, a.z - a.rayon, a.z - a.rayon - 0.004, a.z + a.rayon * 0.97, a.z - a.rayon * 0.97, a.z + a.rayon * 0.88, a.z - a.rayon * 0.88);
  const sections = tranches(zAvant, zArriere, pas, enPlus).map((z) => {
    const w = largeur(z), yf = dessous(z), ys = yf + seuil, yt = haut(z), ye = yt - epaule;
    let ya = ys, xi = w - 0.1;
    for (const a of arches) {
      const dz = Math.abs(z - a.z);
      if (dz <= a.rayon + 1e-6) { ya = Math.min(ye - 0.04, Math.max(ys, a.y + Math.sqrt(Math.max(0, a.rayon * a.rayon - dz * dz)))); xi = w - a.creux; }
    }
    const d = [[0, yf], [xi * 0.5, yf], [xi, yf], [xi, ya], [xi, ya], [flanc(z, ya), ya], [flanc(z, ya), ya]];
    for (const f of [0.25, 0.5, 0.75, 1]) { const y = ya + f * (ye - ya); d.push([flanc(z, y), y]); }
    d.push([w * 0.945, ye + (yt - ye) * 0.62], [w * 0.86, yt - 0.003], [w * 0.55, yt + bombe * 0.7], [0, yt + bombe]);
    const boucle = [...d, ...d.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    const r = arc(z);
    return boucle.map(([x, y]) => [x, y, z - r * (x / w) ** 2]);
  });
  // bouts arrondis : la peau se referme en douceur vers le milieu de la face (au lieu d'un bouchon plat)
  const bout = (sec, zBout, sens, bombeBout) => [0.88, 0.7, 0.48, 0.25, 0.06].map((k) => {
    let cx = 0, cy = 0;
    for (const p of sec) { cx += p[0] / sec.length; cy += p[1] / sec.length; }
    return sec.map(([x, y, z]) => [cx + (x - cx) * k, cy + (y - cy) * k, zBout - (zBout - z) * k * k + sens * bombeBout * (1 - k * k)]);
  });
  if (o.boutAvant) sections.unshift(...bout(sections[0], zAvant, 1, o.boutAvant).reverse());
  if (o.boutArriere) sections.push(...bout(sections[sections.length - 1], zArriere, -1, o.boutArriere));
  const maillage = coque(parent, sections, mat);
  // z de la face avant / arrière à la largeur x (à mi-hauteur), pour y poser calandre, plaques, feux
  const faceAvant = (x) => zAvant + (o.boutAvant ?? 0) - ((o.arcAvant?.fleche ?? 0) + (o.boutAvant ?? 0)) * (x / largeur(zAvant)) ** 2;
  const faceArriere = (x) => zArriere - (o.boutArriere ?? 0) + ((o.arcArriere?.fleche ?? 0) + (o.boutArriere ?? 0)) * (x / largeur(zArriere)) ** 2;
  return { maillage, flanc, arc, largeur, haut, faceAvant, faceArriere };
}

/**
 * Pavillon vitré : la « serre » posée sur la caisse (pare-brise, vitres de côté, lunette), en verre. Renvoie les fonctions
 * qui donnent ses points, pour poser dessus le toit et les montants peints.
 * o = { zAvant, zArriere, pas, base (table : y du bas des vitres), toit (table : y du haut des vitres),
 *       demiBas (table), demiHaut (table), bombe, arc(z) (recul des bords vu de dessus : pare-brise bombé) }.
 */
export function pavillon(parent, o, mat = MAT.verre) {
  const { zAvant, zArriere, pas = 0.07, bombe = 0.03 } = o;
  const arc = o.arc ?? (() => 0);
  const demi = (z) => {
    const yb = interp(o.base, z), yr = Math.max(yb + 0.004, interp(o.toit, z)), wb = interp(o.demiBas, z), wt = interp(o.demiHaut, z);
    const rc = Math.min(0.08, (yr - yb) * 0.45);
    return { yb, yr, wb, wt, rc, pts: [[0, yb - 0.02], [wb, yb - 0.02], [wb, yb], [wb + (wt - wb) * 0.5, yb + (yr - rc - yb) * 0.5], [wt, yr - rc], [wt - rc * 0.3, yr - rc * 0.3], [wt - rc, yr], [wt * 0.5, yr + bombe * 0.75], [0, yr + bombe]] };
  };
  const en3D = (z, x, y, wb) => [x, y, z - arc(z) * (x / wb) ** 2];
  const zs = tranches(zAvant, zArriere, pas, o.enPlus ?? []);
  const sections = zs.map((z) => {
    const { pts, wb } = demi(z);
    return [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => en3D(z, x, y, wb));
  });
  const m = coque(parent, sections, mat);
  m.castShadow = false;
  /** Point du pavillon : s = ±1 (côté), ou = 'bas' (ceinture) | 'haut' (angle du toit) | 'milieu', dehors = décalage vers l'extérieur. */
  const point = (z, s, ou = 'haut', dehors = 0) => {
    const { yb, yr, wb, wt, rc } = demi(z);
    const [x, y] = ou === 'bas' ? [wb, yb] : ou === 'milieu' ? [wb + (wt - wb) * 0.5, yb + (yr - rc - yb) * 0.5] : [wt, yr - rc];
    const p = en3D(z, x, y, wb);
    return [s * (p[0] + dehors), p[1], p[2]];
  };
  /** Toit peint : une tôle mince posée sur le dessus du pavillon, de z1 (avant) à z2 (arrière). */
  const toit = (parentToit, z1, z2, matToit, ep = 0.012) => {
    const zt = tranches(z1, z2, pas);
    const sec = zt.map((z) => {
      const { pts, wb } = demi(z);
      const h = pts.slice(4); // de l'angle du toit au milieu
      const dessusPts = [...h, ...h.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; // de droite à gauche par le dessus
      const ext = dessusPts.map(([x, y]) => [x * 1.004, y + ep]);
      const int = [...dessusPts].reverse().map(([x, y]) => [x * 0.99, y - 0.01]);
      return [...ext, ...int].map(([x, y]) => en3D(z, x, y, wb));
    });
    return coque(parentToit, sec, matToit);
  };
  /** Panneau peint sur le flanc du pavillon (montant large), de z1 (avant) à z2 (arrière), côté s. */
  const panneau = (parentP, z1, z2, s, matP, { ep = 0.01, pasP = 0.06 } = {}) => {
    const zt = tranches(z1, z2, pasP);
    const sec = zt.map((z) => {
      const b = point(z, 1, 'bas', ep), m2 = point(z, 1, 'milieu', ep), hh = point(z, 1, 'haut', ep), bi = point(z, 1, 'bas', -0.03), hi = point(z, 1, 'haut', -0.03);
      const boucle = [bi, b, m2, hh, hi];
      return (s > 0 ? boucle : [...boucle].reverse()).map(([x, y, zz]) => [s * x, y, zz]);
    });
    return coque(parentP, sec, matP);
  };
  return { maillage: m, point, toit, panneau, demi };
}

/** Doublure sombre d'un passage de roue : demi-tube d'axe x de rayon r, de x0 à x1, centré (y, z), plus le fond. */
export function doublureArche(parent, r, x0, x1, y, z) {
  const m = matSombreDouble();
  const l = Math.abs(x1 - x0);
  const geo = new THREE.CylinderGeometry(r, r, l, 28, 1, true, 0, Math.PI); // demi-tube
  geo.rotateZ(-Math.PI / 2); // axe → x
  const t = ajouter(parent, geo, m, (x0 + x1) / 2, y, z);
  t.rotation.x = Math.PI; // la moitié gardée vers le haut
  t.castShadow = false;
  const fond = ajouter(parent, new THREE.CircleGeometry(r, 28, 0, Math.PI), m, Math.abs(x0) < Math.abs(x1) ? x0 : x1, y, z);
  fond.rotation.y = Math.PI / 2;
  fond.castShadow = false;
  return t;
}

/** Plaque d'immatriculation suisse (blanche, sans vrai numéro) : l × h, face vers +z (avant) ou −z (arrière). */
export function immatriculation(parent, x, y, z, { arriere = false, l = arriere ? 0.5 : 0.3, h = arriere ? 0.11 : 0.08, texte = 'VD 000 000' } = {}) {
  const g = groupe(parent, x, y, z, 'plaque');
  if (arriere) g.rotation.y = Math.PI;
  boite(g, l + 0.02, h + 0.02, 0.012, MAT.plastique, 0, 0, 0, 0.004);
  plaque(g, l, h, plaqueTexte(texte, { l: 512, h: Math.round((512 * h) / l), taille: 0.66 }), 0, 0, 0.008);
  return g;
}

/** Volant (couronne + moyeu + branches), centre (x, y, z), incliné vers le conducteur. */
export function volant(parent, x, y, z, rayon = 0.18, inclin = 0.45) {
  const g = groupe(parent, x, y, z, 'volant');
  g.rotation.x = -inclin;
  const c = ajouter(g, new THREE.TorusGeometry(rayon, 0.016, 8, 28), MAT.plastique);
  c.castShadow = false;
  boite(g, 0.1, 0.07, 0.04, MAT.plastique, 0, 0, 0.01, 0.015);
  boite(g, rayon * 2 - 0.02, 0.03, 0.02, MAT.plastique, 0, 0, 0, 0.008);
  boite(g, 0.03, rayon, 0.02, MAT.plastique, 0, -rayon / 2, 0, 0.008);
  boite(g, 0.05, 0.05, 0.3, MAT.plastique, 0, 0, 0.16, 0.015); // colonne
  return g;
}

/** Optique en forme d'amande : ellipsoïde aplati, à demi enfoncé dans la carrosserie, tourné de lacet (rad) et de roulis. */
export function optique(parent, x, y, z, mat, { l = 0.3, h = 0.1, p = 0.12, lacet = 0, roulis = 0 } = {}) {
  const m = sphere(parent, 0.5, mat, x, y, z, { ex: l, ey: h, ez: p, seg: 18 });
  m.rotation.set(0, lacet, roulis, 'YXZ');
  m.castShadow = false;
  return m;
}

/** Trait de carrosserie (joint de porte, de capot) : tube très fin, sombre, qui suit des points. */
export function joint(parent, points, rayon = 0.004) {
  const t = tube(parent, points, rayon, MAT.ombre, { lisse: 0.3, seg: 5, pas: 0.04 });
  t.castShadow = false;
  t.userData.plan = false;
  return t;
}

/**
 * Bandeau courbe qui suit une face arrondie (calandre, prise d'air, bas de bouclier) : de −demiL à +demiL, bas à y, hauteur h,
 * zFace(x) = z de la face ; sens = +1 (face avant) ou −1 (face arrière) ; dehors : dépassement (m), dedans : enfoncement.
 */
export function bandeau(parent, demiL, y, h, mat, zFace, sens = 1, { dehors = 0.008, dedans = 0.05, n = 12, x0 = 0 } = {}) {
  const ext = [], int = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 - demiL + (2 * demiL * i) / n;
    ext.push([x, zFace(x) + sens * dehors]);
    int.push([x, zFace(x) - sens * dedans]);
  }
  return dessus(parent, [...ext, ...int.reverse()], h, mat, { y, arrondi: 0.006 });
}

/** Matière d'un bloc optique clair (réflecteur chromé derrière une glace). */
let optiqueClaire = null;
export function matOptique() {
  if (!optiqueClaire) {
    optiqueClaire = new THREE.MeshPhysicalMaterial({ color: '#8b98a2', roughness: 0.14, metalness: 0.55, clearcoat: 1, clearcoatRoughness: 0.03 });
    optiqueClaire.userData.genre2D = 'phare';
    optiqueClaire.userData.couleur2D = '#f1f5f9';
  }
  return optiqueClaire;
}

const rayonVisee = new THREE.Raycaster();
/** z de la surface d'un maillage au point (x, y), vue de l'avant (sens = +1) ou de l'arrière (sens = −1) ; null si rien. */
export function zSurface(cible, x, y, sens = 1) {
  cible.updateWorldMatrix(true, false);
  rayonVisee.set(new THREE.Vector3(x, y, sens * 20), new THREE.Vector3(0, 0, -sens));
  const t = rayonVisee.intersectObject(cible, false);
  return t.length ? t[0].point.z : null;
}
/** Hauteur y de la surface d'un maillage au point (x, z), vue de dessus ; null si rien. */
export function ySurface(cible, x, z) {
  cible.updateWorldMatrix(true, false);
  rayonVisee.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
  const t = rayonVisee.intersectObject(cible, false);
  return t.length ? t[0].point.y : null;
}

/**
 * Pièce plaquée sur une carrosserie (phare, feu, calandre…) : elle suit exactement la surface de « cible ».
 * De x0 à x1, entre les courbes bas(x) et haut(x) (ou deux nombres) ; sens = +1 : face avant, −1 : face arrière ;
 * dehors : dépassement (m) ; bord : hauteur du chant qui rentre dans la tôle.
 */
export function pastille(parent, cible, mat, { x0, x1, bas, haut, n = 10, m = 4, sens = 1, dehors = 0.006, bord = 0.03 }) {
  const f = (v, x) => (typeof v === 'function' ? v(x) : v);
  const pts = [], uv = [];
  let zPrec = 0;
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n, yb = f(bas, x), yh = f(haut, x);
    for (let j = 0; j <= m; j++) {
      const y = yb + ((yh - yb) * j) / m;
      const z = zSurface(cible, x, y, sens);
      if (z != null) zPrec = z;
      pts.push([x, y, zPrec + sens * dehors]);
      uv.push(i / n, j / m);
    }
  }
  const pos = [], uvs = [], idx = [];
  const inverse = (x1 < x0) !== (sens < 0);
  const tri = (a, b, c) => (inverse ? idx.push(a, c, b) : idx.push(a, b, c));
  for (let k = 0; k < pts.length; k++) { pos.push(...pts[k]); uvs.push(uv[2 * k], uv[2 * k + 1]); }
  const no = (i, j) => i * (m + 1) + j;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { tri(no(i, j), no(i + 1, j), no(i + 1, j + 1)); tri(no(i, j), no(i + 1, j + 1), no(i, j + 1)); }
  // chant : le tour de la pièce redescend dans la tôle (sommets doublés pour une arête nette)
  const tour = [];
  for (let i = 0; i <= n; i++) tour.push(no(i, 0));
  for (let j = 1; j <= m; j++) tour.push(no(n, j));
  for (let i = n - 1; i >= 0; i--) tour.push(no(i, m));
  for (let j = m - 1; j >= 1; j--) tour.push(no(0, j));
  const debut = pts.length;
  tour.forEach((k) => {
    const [x, y, z] = pts[k];
    pos.push(x, y, z, x, y, z - sens * (dehors + bord));
    uvs.push(uv[2 * k], uv[2 * k + 1], uv[2 * k], uv[2 * k + 1]);
  });
  for (let k = 0; k < tour.length; k++) {
    const a = debut + 2 * k, b = debut + 2 * ((k + 1) % tour.length);
    tri(a, a + 1, b + 1); tri(a, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return ajouter(parent, geo, mat, 0, 0, 0);
}
