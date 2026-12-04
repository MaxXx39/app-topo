// Zones et tas de stock « réalistes » (demande du 04.12) : une nappe de matière posée sur un contour [[x, y]…] (m, repère
// du plan : x = Est, y = Nord ; en 3D : x, hauteur, −y).
// - zone : dalle (béton, enrobé : épaisseur franche, joints sciés du béton) ou couche en vrac (gravier, sable, terre… :
//   bord en pente douce, surface bosselée, cailloux ou mottes éparpillés au bord) ;
// - tas : même règle que le volume de l'appli (volumeDuTas) : à la hauteur z, le tas est le contour rentré de z × talus ;
//   la crête est arrondie, la surface bosselée, des éboulis au pied ; « Blocs » = des blocs de roche empilés.
import * as THREE from 'three';
import Delaunator from 'delaunator';
import { suite } from './matieres.js';
import { matiereSol, aspectSol } from './sols.js';

const aire = (pts) => pts.reduce((s, [x, y], i) => { const [x2, y2] = pts[(i + 1) % pts.length]; return s + x * y2 - x2 * y; }, 0) / 2;
function dedans(pts, x, y) {
  let d = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) d = !d; }
  return d;
}
/** Distance (m) du point au contour. */
function distanceAuBord(pts, x, y) {
  let m = Infinity;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return m;
}
/** Distance au bord « arrondie » : comme distanceAuBord, mais les arêtes entre deux côtés sont adoucies sur k mètres. */
function distanceDouce(pts, x, y, k) {
  let somme = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
    somme += Math.exp(-Math.hypot(x - ax - t * dx, y - ay - t * dy) / k);
  }
  return Math.max(0, -k * Math.log(somme));
}
/** Bruit doux entre −1 et 1 (toujours le même pour une graine) : sert aux bosses. */
function bruit(graine) {
  const hasard = (i, j) => { let n = Math.imul(i * 374761393 + j * 668265263 + graine * 1442695041, 1274126177); n ^= n >>> 13; n = Math.imul(n, 1274126177); return ((n >>> 0) / 4294967296) * 2 - 1; };
  const lisse = (t) => t * t * (3 - 2 * t);
  const un = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = lisse(x - i), v = lisse(y - j); return (hasard(i, j) * (1 - u) + hasard(i + 1, j) * u) * (1 - v) + (hasard(i, j + 1) * (1 - u) + hasard(i + 1, j + 1) * u) * v; };
  return (x, y) => un(x, y) * 0.55 + un(x * 2.3 + 7, y * 2.3 + 3) * 0.3 + un(x * 5.1 + 1, y * 5.1 + 9) * 0.15;
}

/**
 * Nappe : surface triangulée sur le contour, à la hauteur hauteur(x, y, d) où d = distance au bord (m). pas : taille des
 * triangles (m). Les coordonnées d'image sont en mètres (matières de sols.js). Renvoie le maillage.
 */
export function nappe(points, hauteur, mat, { pas = 0.5, graine = 1 } = {}) {
  const pts = aire(points) < 0 ? [...points].reverse() : points;
  const h = suite(graine), P = [];
  // bord : le contour recoupé tous les « pas »
  for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / pas)); for (let k = 0; k < n; k++) P.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, 0]); }
  const nBord = P.length;
  // intérieur : grille un peu secouée
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let y = y0 + pas / 2; y < y1; y += pas) for (let x = x0 + pas / 2; x < x1; x += pas) {
    const px = x + (h() - 0.5) * pas * 0.5, py = y + (h() - 0.5) * pas * 0.5;
    if (!dedans(pts, px, py)) continue;
    const d = distanceAuBord(pts, px, py);
    if (d > pas * 0.35) P.push([px, py, d]);
  }
  const tri = Delaunator.from(P, (p) => p[0], (p) => p[1]).triangles;
  const pos = [], uv = [], index = [];
  for (const [x, y, d] of P) { pos.push(x, Math.max(0, hauteur(x, y, d)), -y); uv.push(x, y); }
  for (let i = 0; i < tri.length; i += 3) {
    const a = tri[i], b = tri[i + 1], c = tri[i + 2];
    if (!dedans(pts, (P[a][0] + P[b][0] + P[c][0]) / 3, (P[a][1] + P[b][1] + P[c][1]) / 3)) continue;
    // face vers le haut
    const ux = P[b][0] - P[a][0], uy = P[b][1] - P[a][1], vx = P[c][0] - P[a][0], vy = P[c][1] - P[a][1];
    if (ux * vy - uy * vx > 0) index.push(a, b, c); else index.push(a, c, b);
  }
  // chant : si le bord est au-dessus du sol (dalle), une jupe verticale jusqu'au sol
  if (hauteur(P[0][0], P[0][1], 0) > 0.005) {
    const base = P.length;
    for (let i = 0; i < nBord; i++) { pos.push(P[i][0], 0, -P[i][1]); uv.push(P[i][0], P[i][1] - 0.2); }
    for (let i = 0; i < nBord; i++) { const j = (i + 1) % nBord; index.push(i, base + i, base + j, i, base + j, j); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(index); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

/** Points au hasard dans le contour : [[x, y, d]…] (d = distance au bord), au plus n, gardés si garder(d) est vrai. */
function semer(points, n, graine, garder = () => true) {
  const h = suite(graine), res = [];
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let i = 0; i < n * 6 && res.length < n; i++) { const x = x0 + h() * (x1 - x0), y = y0 + h() * (y1 - y0); if (!dedans(points, x, y)) continue; const d = distanceAuBord(points, x, y); if (garder(d, h)) res.push([x, y, d]); }
  return res;
}
/** Cailloux (ou mottes) posés d'un coup : places [[x, y, hauteur du sol]…], taille mini / maxi (m), matière, anguleux ou ronds. */
function cailloux(parent, places, tMin, tMax, mat, graine, { anguleux = true, aplati = 0.7 } = {}) {
  if (!places.length) return null;
  const geo = anguleux ? new THREE.DodecahedronGeometry(0.5, 0) : new THREE.IcosahedronGeometry(0.5, 1);
  // l'image de la matière est en mètres : ici on la réduit à la taille du caillou
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.6, p.getZ(i) * 0.6);
  const inst = new THREE.InstancedMesh(geo, mat, places.length), h = suite(graine);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  places.forEach(([x, y, sol], i) => {
    const t = tMin + h() * h() * (tMax - tMin);
    e.set(h() * 6.28, h() * 6.28, h() * 6.28); q.setFromEuler(e);
    m4.compose(new THREE.Vector3(x, Math.max(sol + t * aplati * 0.3, t * 0.65 - 0.02), -y), q, // jamais sous le sol
      new THREE.Vector3(t * (0.8 + h() * 0.5), t * aplati, t * (0.8 + h() * 0.5)));
    inst.setMatrixAt(i, m4);
  });
  inst.castShadow = true; inst.receiveShadow = true;
  parent.add(inst);
  return inst;
}

const EPAISSEUR = { beton: 0.2, enrobe: 0.08, gravier: 0.1, grave: 0.15, concasse: 0.15, sable: 0.12, terre: 0.2, remblai: 0.2, gazon: 0.06, blocs: 0.3 };

/**
 * Zone d'un aspect de sol. o : { aspect (clé de sols.js), epaisseur (m, vide = celle de l'aspect), joints (m entre les
 * joints sciés du béton, 5 au départ ; 0 = sans) }.
 */
export function creerZoneSol(points, o = {}) {
  const g = new THREE.Group(), a = aspectSol(o.aspect) ?? aspectSol('beton'), mat = matiereSol(a.cle);
  const ep = Number(o.epaisseur) || EPAISSEUR[a.cle] || 0.1, S = Math.abs(aire(points));
  const pas = Math.max(0.25, Math.min(1.2, Math.sqrt(S) / 45));
  if (!a.meuble) {
    g.add(nappe(points, () => ep, mat, { pas: Math.max(pas, 0.6) }));
    if (a.cle === 'beton') { // joints sciés : traits sombres en creux tous les 5 m, coupés au contour
      const J = new THREE.MeshStandardMaterial({ color: '#5d5b56', roughness: 1 }), e = o.joints === 0 ? 0 : Number(o.joints) || 5, poses = [];
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const bout = 0.25;
      if (e) for (const sens of [0, 1]) {
        const [u0, u1, v0, v1] = sens ? [y0, y1, x0, x1] : [x0, x1, y0, y1];
        for (let u = Math.ceil((u0 + 0.01) / e) * e; u < u1; u += e) for (let v = v0; v < v1; v += bout) {
          const [x, y] = sens ? [v + bout / 2, u] : [u, v + bout / 2];
          if (dedans(points, x, y) && distanceAuBord(points, x, y) > bout * 0.5) poses.push([x, y, sens]);
        }
      }
      if (poses.length) {
        const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), J, poses.length), m4 = new THREE.Matrix4();
        poses.forEach(([x, y, sens], i) => { m4.compose(new THREE.Vector3(x, ep + 0.0005, -y), new THREE.Quaternion(), new THREE.Vector3(sens ? bout * 1.02 : 0.012, 0.003, sens ? 0.012 : bout * 1.02)); inst.setMatrixAt(i, m4); });
        inst.receiveShadow = true; inst.userData.plan = false; g.add(inst);
      }
    }
    return g;
  }
  // matière en vrac : bord en pente douce (largeur = 2 × épaisseur), bosses
  const b = bruit(a.cle.length * 7 + 3), bord = Math.max(0.15, ep * 2);
  const sol = (x, y, d) => { const k = Math.min(1, d / bord), kk = k * k * (3 - 2 * k); return ep * kk + a.bosse * kk * (0.5 + 0.5 * b(x / 1.3, y / 1.3)) + a.bosse * 0.3 * kk * b(x * 2.1, y * 2.1); };
  g.add(nappe(points, sol, mat, { pas }));
  // éléments éparpillés près du bord (cailloux, mottes) : le bord n'est plus un trait net
  const n = Math.min(900, Math.round(Math.sqrt(S) * 28));
  const pres = semer(points, n, 5, (d, h) => d < bord * (0.6 + h() * 1.6)).map(([x, y, d]) => [x, y, sol(x, y, d)]);
  if (a.cle === 'gravier' || a.cle === 'grave' || a.cle === 'concasse' || a.cle === 'remblai') cailloux(g, pres, 0.03, a.cle === 'gravier' ? 0.06 : 0.12, mat, 9, { anguleux: a.cle !== 'gravier' });
  if (a.cle === 'terre') cailloux(g, pres, 0.05, 0.16, mat, 9, { anguleux: false, aplati: 0.6 });
  if (a.cle === 'blocs') cailloux(g, semer(points, Math.round(S / 0.5), 7, (d) => d > 0.4).map(([x, y, d]) => [x, y, sol(x, y, d)]), 0.4, 0.9, mat, 3);
  if (a.cle === 'gazon') { // touffes d'herbe un peu plus hautes, partout
    const T = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, side: THREE.DoubleSide });
    const places = semer(points, Math.min(2500, Math.round(S * 6)), 11), geo = new THREE.ConeGeometry(0.035, 0.11, 4, 1, true);
    const inst = new THREE.InstancedMesh(geo, T, places.length), h = suite(4), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    places.forEach(([x, y, d], i) => { const s = 0.6 + h() * 0.9; e.set((h() - 0.5) * 0.5, h() * 6.28, (h() - 0.5) * 0.5); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, sol(x, y, d) + 0.04 * s, -y), q, new THREE.Vector3(s, s, s)); inst.setMatrixAt(i, m4); inst.setColorAt(i, new THREE.Color(['#557d34', '#48702d', '#668c40', '#3e6428'][i % 4])); });
    inst.userData.plan = false; g.add(inst);
  }
  return g;
}

/**
 * Tas de stock. o : { materiau (clé de sols.js / MATERIAUX_TAS), tasH (hauteur, m, 3 au départ), tasTalus (m à plat pour
 * 1 m de haut, 1 au départ) }. La hauteur d'un point à d m du bord est d / talus, plafonnée à tasH (crête arrondie).
 */
export function creerTas(points, o = {}) {
  const g = new THREE.Group(), a = aspectSol(o.materiau) ?? aspectSol('remblai'), mat = matiereSol(a.cle);
  const H = Number(o.tasH) || 3, talus = Number(o.tasTalus) || 1, S = Math.abs(aire(points));
  const pas = Math.max(0.2, Math.min(0.8, Math.sqrt(S) / 55));
  const b = bruit(a.cle.length * 13 + 1), k = Math.max(0.08, H * 0.07); // k : rayon de l'arrondi de la crête
  const rugueux = a.cle === 'blocs' ? 0.3 : a.cle === 'sable' ? 0.06 : 0.16;
  const arrondi = Math.max(0.3, Math.min(1.2, H * 0.3)); // les arêtes du tas sont adoucies sur cette distance
  const sol = (x, y, d0) => {
    if (d0 <= 0) return 0;
    // distance au bord arrondie, un peu ondulée (le pied et les arêtes ne sont pas des droites parfaites)
    const d = Math.min(d0, distanceDouce(points, x, y, arrondi)) * (1 + 0.16 * b(x / 3.1 + 5, y / 3.1));
    const haut = H * (1 + 0.05 * b(x / 4.3, y / 4.3 + 8)); // dessus pas tout à fait plat
    const pente = d / talus, h0 = -k * Math.log(Math.exp(-haut / k) + Math.exp(-pente / k)); // le plus petit des deux, arrondi
    const part = Math.min(1, h0 / (H * 0.25 + 0.01));
    return Math.max(0, h0 + part * rugueux * (b(x / 1.6, y / 1.6) + 0.5 * b(x * 1.7, y * 1.7)) * Math.min(1, H / 2));
  };
  g.add(nappe(points, sol, mat, { pas, graine: 3 }));
  g.userData.hauteurReelle = H;
  // éboulis au pied (dedans, près du bord) et quelques éléments sur les pentes
  const n = Math.min(1400, Math.round(Math.sqrt(S) * 45));
  const pied = semer(points, n, 5, (d, h) => d < 0.25 + h() * h() * 1.2).map(([x, y, d]) => [x, y, sol(x, y, d)]);
  const pentes = semer(points, Math.round(n / 3), 6, (d) => d > 0.6).map(([x, y, d]) => [x, y, sol(x, y, d)]);
  if (a.cle === 'gravier') cailloux(g, pied, 0.03, 0.07, mat, 9, { anguleux: false });
  else if (a.cle === 'grave' || a.cle === 'concasse' || a.cle === 'remblai') { cailloux(g, pied, 0.04, a.cle === 'concasse' ? 0.22 : 0.14, mat, 9); cailloux(g, pentes, 0.05, a.cle === 'concasse' ? 0.25 : 0.12, mat, 10); }
  else if (a.cle === 'terre') { cailloux(g, pied, 0.06, 0.2, mat, 9, { anguleux: false, aplati: 0.6 }); cailloux(g, pentes, 0.08, 0.25, mat, 10, { anguleux: false, aplati: 0.6 }); }
  else if (a.cle === 'enrobe') { cailloux(g, pied, 0.04, 0.16, mat, 9); cailloux(g, pentes, 0.06, 0.3, mat, 10, { aplati: 0.35 }); } // croûtes de fraisât
  else if (a.cle === 'blocs') { // blocs de roche empilés sur toute la surface
    const partout = semer(points, Math.min(2500, Math.round(S * 3.5)), 7, (d) => d > 0.25).map(([x, y, d]) => [x, y, sol(x, y, d) - 0.12]);
    cailloux(g, partout, 0.45, 1.1, mat, 3, { aplati: 0.75 });
    cailloux(g, pied, 0.1, 0.4, mat, 4);
  }
  return g;
}
