// Dessin 2D d'un bloc tiré de son modèle 3D « réaliste » (0.385.0) : chaque pièce du modèle, vue de dessus (ou de face pour
// les panneaux), devient un aplat de sa couleur avec un contour fin ; les pièces hautes sont dessinées par-dessus les basses.
// Le résultat a la même forme que les symboles de la bibliothèque (primitives de blocs-dxf.js : { g: 'h' | 'l', k, p… }) :
// il reste net à tout zoom, part dans le DXF et garde la « couleur de base » modifiable.
import * as THREE from 'three';
import { polygonesDuMasque, remplirTriangle } from '../../topo/contours-masque.js';

const r3 = (v) => Math.round(v * 1000) / 1000;
const TRAIT = '#334155';

/**
 * Primitives du dessin 2D d'un modèle. vue : 'dessus' (x, −z) ou 'face' (x, y, regardé depuis +z).
 * pas : taille d'une case (m ; vide = selon la taille du modèle). detailMin : les pièces plus petites (m) sont oubliées.
 */
export function primitivesDuModele(modele, { vue = 'dessus', pas = null, detailMin = 0.07 } = {}) {
  modele.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(modele.matrixWorld).invert();
  const boiteM = new THREE.Box3().setFromObject(modele).applyMatrix4(inv), tm = boiteM.getSize(new THREE.Vector3());
  const res = pas ?? Math.min(0.03, Math.max(0.004, Math.max(tm.x, vue === 'dessus' ? tm.z : tm.y) / 1400));
  // 1) les pièces : maillages réunis par (pièce nommée, matière) ; sinon un maillage = une pièce
  const pieces = new Map();
  const v = new THREE.Vector3(), m = new THREE.Matrix4(), mi = new THREE.Matrix4();
  modele.traverse((o) => {
    if (!o.isMesh || o.visible === false || o.userData.plan === false) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || mat.userData?.plan === false) return;
    let nom = null;
    for (let p = o; p && p !== modele.parent; p = p.parent) if (p.userData?.piece) { nom = `${p.uuid}`; break; }
    const cle = `${nom ?? o.uuid}|${mat.uuid}`;
    let pc = pieces.get(cle);
    if (!pc) { pc = { tris: [], mat, haut: -Infinity, bas: Infinity, u0: Infinity, u1: -Infinity, w0: Infinity, w1: -Infinity }; pieces.set(cle, pc); }
    const pos = o.geometry.attributes.position, idx = o.geometry.index;
    const nb = o.isInstancedMesh ? o.count : 1;
    for (let k = 0; k < nb; k++) {
      m.multiplyMatrices(inv, o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, mi); m.multiply(mi); }
      const pts = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(m);
        const u = v.x, w = vue === 'dessus' ? -v.z : v.y, d = vue === 'dessus' ? v.y : v.z; // (u, w) = plan du dessin ; d = vers l'œil
        pts[3 * i] = u; pts[3 * i + 1] = w; pts[3 * i + 2] = d;
        if (d > pc.haut) pc.haut = d;
        if (d < pc.bas) pc.bas = d;
        if (u < pc.u0) pc.u0 = u;
        if (u > pc.u1) pc.u1 = u;
        if (w < pc.w0) pc.w0 = w;
        if (w > pc.w1) pc.w1 = w;
      }
      pc.tris.push({ pts, idx: idx ? idx.array : null, n: idx ? idx.count : pos.count });
    }
  });
  // 2) chaque pièce : masque, contours, primitives ; de la plus basse à la plus haute
  const liste = [...pieces.values()].filter((pc) => Math.max(pc.u1 - pc.u0, pc.w1 - pc.w0) >= detailMin && Number.isFinite(pc.haut));
  liste.sort((a, b) => a.haut - b.haut || a.bas - b.bas);
  const prims = [];
  for (const pc of liste) {
    const l = Math.ceil((pc.u1 - pc.u0) / res) + 4, h = Math.ceil((pc.w1 - pc.w0) / res) + 4;
    if (l * h > 40e6) continue;
    const masque = new Uint8Array(l * h), ox = pc.u0 - 2 * res, oy = pc.w0 - 2 * res;
    for (const { pts, idx, n } of pc.tris) {
      for (let i = 0; i + 2 < n; i += 3) {
        const a = idx ? idx[i] : i, b = idx ? idx[i + 1] : i + 1, c = idx ? idx[i + 2] : i + 2;
        remplirTriangle(masque, l, h, (pts[3 * a] - ox) / res, (pts[3 * a + 1] - oy) / res, (pts[3 * b] - ox) / res, (pts[3 * b + 1] - oy) / res, (pts[3 * c] - ox) / res, (pts[3 * c + 1] - oy) / res);
      }
    }
    const aireMin = Math.max(6, (detailMin * detailMin * 0.25) / (res * res));
    const k = pc.mat.userData?.couleur2D ?? `#${pc.mat.color?.getHexString?.() ?? '888888'}`;
    const genre = pc.mat.userData?.genre2D ?? 'peinture';
    for (const pol of polygonesDuMasque(masque, l, h, { tol: 1.5, aireMin })) {
      const versM = (b) => b.flatMap(([x, y]) => [r3(ox + x * res), r3(oy + y * res)]);
      const contours = [versM(pol.ext), ...pol.trous.map(versM)];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < contours[0].length; i += 2) { x0 = Math.min(x0, contours[0][i]); x1 = Math.max(x1, contours[0][i]); y0 = Math.min(y0, contours[0][i + 1]); y1 = Math.max(y1, contours[0][i + 1]); }
      prims.push({ g: 'h', k, mat: genre, p: contours, b: [x0, y0, x1, y1], m: false });
      for (const c of contours) prims.push({ g: 'l', k: TRAIT, p: c, f: true, mat: 'trait' });
    }
  }
  return prims;
}

/** Boîte [x0, y0, x1, y1] de primitives. */
export function boitePrimitives(prims) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of prims) {
    const cs = p.g === 'h' ? p.p : p.g === 'l' ? [p.p] : [];
    for (const c of cs) for (let i = 0; i + 1 < c.length; i += 2) { x0 = Math.min(x0, c[i]); x1 = Math.max(x1, c[i]); y0 = Math.min(y0, c[i + 1]); y1 = Math.max(y1, c[i + 1]); }
  }
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : [-1, -1, 1, 1];
}
