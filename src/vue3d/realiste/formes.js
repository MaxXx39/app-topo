// Formes de base des modèles 3D « réalistes » (0.385.0). Repère d'un modèle (le même que les anciens modèles) :
// x = x du symbole 2D (m), y = hauteur (m), z = −y du symbole. L'avant des véhicules est vers +z (le bas du symbole).
// Tout est en mètres. Chaque fonction ajoute une pièce à « parent » et la renvoie.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Ajoute un maillage (ombres actives) à un parent et le renvoie. */
export function ajouter(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/** Groupe vide ajouté à parent, placé en (x, y, z). nom : nom de la pièce (les maillages d'une même pièce et d'une même matière font un seul contour dans le dessin 2D). */
export function groupe(parent, x = 0, y = 0, z = 0, nom = null) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (nom) g.userData.piece = nom;
  parent?.add(g);
  return g;
}

/** Boîte aux arêtes arrondies (l en x, h en y, p en z), centre (x, y, z). rayon : arrondi des arêtes (m). */
export function boite(parent, l, h, p, mat, x = 0, y = 0, z = 0, rayon = 0.012) {
  const r = Math.min(rayon, l / 2.01, h / 2.01, p / 2.01);
  const geo = r > 0.003 ? new RoundedBoxGeometry(l, h, p, 2, r) : new THREE.BoxGeometry(l, h, p);
  return ajouter(parent, geo, mat, x, y, z);
}

/** Cylindre d'axe 'x', 'y' ou 'z', centre (x, y, z). rayon2 : rayon de l'autre bout (cône). */
export function cylindre(parent, rayon, longueur, mat, axe = 'y', x = 0, y = 0, z = 0, { seg = 28, rayon2 = rayon, ouvert = false } = {}) {
  const m = ajouter(parent, new THREE.CylinderGeometry(rayon2, rayon, longueur, seg, 1, ouvert), mat, x, y, z);
  if (axe === 'x') m.rotation.z = -Math.PI / 2;
  else if (axe === 'z') m.rotation.x = Math.PI / 2;
  return m;
}

/** Sphère (ou ellipsoïde : ex, ey, ez = étirements). */
export function sphere(parent, rayon, mat, x = 0, y = 0, z = 0, { ex = 1, ey = 1, ez = 1, seg = 20 } = {}) {
  const m = ajouter(parent, new THREE.SphereGeometry(rayon, seg, Math.round(seg * 0.7)), mat, x, y, z);
  m.scale.set(ex, ey, ez);
  return m;
}

/** Barre droite entre deux points [x, y, z] : section carrée de côté ep, ronde si rond, ou l × e si section = [l, e]. */
export function barre(parent, a, b, ep, mat, { rond = false, section = null, seg = 12 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
  const geo = rond ? new THREE.CylinderGeometry(ep / 2, ep / 2, L, seg) : new THREE.BoxGeometry(section ? section[0] : ep, L, section ? section[1] : ep);
  const m = ajouter(parent, geo, mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

/**
 * Tube qui suit des points [x, y, z] (mains courantes, flexibles, échappements). lisse : 0 = coudes serrés, 0.5 = courbe
 * souple. ferme : boucle fermée.
 */
export function tube(parent, points, rayon, mat, { lisse = 0.12, ferme = false, seg = 10, pas = 0.05 } = {}) {
  const pts = points.map((p) => new THREE.Vector3(...p));
  const courbe = new THREE.CatmullRomCurve3(pts, ferme, 'catmullrom', lisse);
  const n = Math.max(pts.length * 4, Math.min(400, Math.round(courbe.getLength() / pas)));
  return ajouter(parent, new THREE.TubeGeometry(courbe, n, rayon, seg, ferme), mat);
}

function formeDe(points, trous = []) {
  const s = new THREE.Shape();
  points.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  s.closePath();
  for (const t of trous) {
    const c = new THREE.Path();
    t.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
    c.closePath();
    s.holes.push(c);
  }
  return s;
}
function extrusion(points, epaisseur, arrondi, trous) {
  const b = Math.max(0, Math.min(arrondi, epaisseur / 2.2));
  const geo = new THREE.ExtrudeGeometry(formeDe(points, trous), { depth: epaisseur - 2 * b, bevelEnabled: b > 0.001, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 10 });
  geo.translate(0, 0, -(epaisseur - 2 * b) / 2);
  return geo;
}

/**
 * Profil vu de côté, épaissi sur la largeur : points [[z, y]…] (z vers l'avant, y en haut), largeur en x, centré en x.
 * arrondi : biseau des arêtes (m). trous : contours intérieurs [[z, y]…]. Cabines, capots, bennes, flèches, flasques.
 */
export function profil(parent, points, largeur, mat, { x = 0, arrondi = 0.015, trous = [] } = {}) {
  const geo = extrusion(points, largeur, arrondi, trous);
  geo.rotateY(-Math.PI / 2); // x du dessin → +z (vers l'avant) ; épaisseur → x
  geo.computeVertexNormals();
  return ajouter(parent, geo, mat, x, 0, 0);
}

/**
 * Contour vu de dessus, monté en hauteur : points [[x, z]…], de y à y + hauteur. Contrepoids, plateaux, socles.
 */
export function dessus(parent, points, hauteur, mat, { y = 0, arrondi = 0.015, trous = [] } = {}) {
  const inv = (pts) => pts.map(([a, b]) => [a, -b]);
  const geo = extrusion(inv(points), hauteur, arrondi, trous.map(inv));
  geo.rotateX(-Math.PI / 2); // y du dessin → −z ; épaisseur → y
  geo.computeVertexNormals();
  return ajouter(parent, geo, mat, 0, y + hauteur / 2, 0);
}

/** Contour vu de face, épaissi en profondeur : points [[x, y]…], profondeur en z, centré en z. Panneaux, portes, calandres. */
export function face(parent, points, profondeur, mat, { z = 0, arrondi = 0.01, trous = [] } = {}) {
  return ajouter(parent, extrusion(points, profondeur, arrondi, trous), mat, 0, 0, z);
}

/** Pièce de révolution : profil [[rayon, hauteur]…] tourné autour de l'axe ('y' par défaut), posé en (x, y, z). */
export function revolution(parent, pts, mat, axe = 'y', x = 0, y = 0, z = 0, seg = 40) {
  const m = ajouter(parent, new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0, r), h)), seg), mat, x, y, z);
  if (axe === 'x') m.rotation.z = -Math.PI / 2;
  else if (axe === 'z') m.rotation.x = Math.PI / 2;
  return m;
}

/** Boucle rectangulaire à coins arrondis [[u, v]…], centrée, l × h, rayon r, n points par coin (sens inverse des aiguilles). */
export function boucleRect(l, h, r = 0, n = 3) {
  r = Math.min(r, l / 2.001, h / 2.001);
  const pts = [];
  const coin = (cx, cy, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (Math.PI / 2) * (i / n); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  if (r <= 0) return [[l / 2, -h / 2], [l / 2, h / 2], [-l / 2, h / 2], [-l / 2, -h / 2]];
  coin(l / 2 - r, -h / 2 + r, -Math.PI / 2); coin(l / 2 - r, h / 2 - r, 0); coin(-l / 2 + r, h / 2 - r, Math.PI / 2); coin(-l / 2 + r, -h / 2 + r, Math.PI);
  return pts;
}

/**
 * Coque lissée : peau tendue entre des sections (boucles fermées de points 3D [x, y, z], toutes du même nombre de points,
 * tournant dans le même sens). Pour les formes galbées : cabines, capots, flèches qui s'affinent, cuves, carrosseries.
 * bouchons : ferme les deux bouts. Pour une arête vive, répéter le point dans la boucle.
 */
export function coque(parent, sections, mat, { bouchons = true, ferme = false } = {}) {
  const n = sections[0].length, pos = [], idx = [];
  for (const s of sections) for (const p of s) pos.push(p[0], p[1], p[2]);
  const ns = sections.length;
  for (let i = 0; i < (ferme ? ns : ns - 1); i++) {
    const a0 = i * n, b0 = ((i + 1) % ns) * n;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      idx.push(a0 + j, b0 + j, a0 + k, a0 + k, b0 + j, b0 + k);
    }
  }
  const parties = [];
  const peau = new THREE.BufferGeometry();
  peau.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  peau.setIndex(idx);
  peau.computeVertexNormals();
  parties.push(peau.toNonIndexed());
  if (bouchons && !ferme) {
    for (const [s, envers] of [[sections[0], true], [sections[ns - 1], false]]) {
      const c = [0, 0, 0];
      for (const p of s) { c[0] += p[0] / n; c[1] += p[1] / n; c[2] += p[2] / n; }
      const bp = [];
      for (let j = 0; j < n; j++) {
        const a = s[j], b = s[(j + 1) % n];
        if (envers) bp.push(...c, ...a, ...b);
        else bp.push(...c, ...b, ...a);
      }
      const bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
      bg.computeVertexNormals();
      parties.push(bg);
    }
  }
  const geo = parties.length > 1 ? mergeGeometries(parties.map((g) => { g.deleteAttribute('uv'); return g; })) : parties[0];
  return ajouter(parent, geo, mat);
}

/** Section rectangulaire arrondie dans un plan z = cte : centre (x, y), l × h, rayon r → boucle de points 3D pour coque(). */
export function sectionZ(z, x, y, l, h, r = 0.03, n = 3) {
  return boucleRect(l, h, r, n).map(([u, v]) => [x + u, y + v, z]);
}
/** Section rectangulaire arrondie dans un plan y = cte (vue de dessus) : centre (x, z), l (en x) × p (en z). */
export function sectionY(y, x, z, l, p, r = 0.03, n = 3) {
  return boucleRect(l, p, r, n).map(([u, v]) => [x + u, y, z - v]);
}
/** Section rectangulaire arrondie dans un plan x = cte (vue de côté) : centre (y, z), p (en z) × h. */
export function sectionX(x, y, z, p, h, r = 0.03, n = 3) {
  return boucleRect(p, h, r, n).map(([u, v]) => [x, y + v, z - u]);
}

/** Plaque mince portant un dessin (autocollant, plaque, grille) : l × h, centre (x, y, z), tournée de rotY (0 = face vers +z). */
export function plaque(parent, l, h, mat, x, y, z, rotY = 0, rotX = 0) {
  const m = ajouter(parent, new THREE.PlaneGeometry(l, h), mat, x, y, z);
  m.rotation.set(rotX, rotY, 0, 'YXZ');
  m.castShadow = false;
  return m;
}

/** Copies d'une même pièce (une seule forme pour la carte graphique) : poses = [{ p: [x, y, z], r: [rx, ry, rz], e: [ex, ey, ez] }]. */
export function copies(parent, geo, mat, poses) {
  const inst = new THREE.InstancedMesh(geo, mat, poses.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
  poses.forEach((o, i) => {
    e.set(...(o.r ?? [0, 0, 0]));
    q.setFromEuler(e);
    if (o.q) q.copy(o.q);
    m4.compose(v.set(...o.p), q, s.set(...(o.e ?? [1, 1, 1])));
    inst.setMatrixAt(i, m4);
  });
  inst.castShadow = true;
  inst.receiveShadow = true;
  parent.add(inst);
  return inst;
}

/** Plusieurs formes réunies en une seule (même matière). */
export function reunir(geos) {
  return mergeGeometries(geos.map((g) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute('uv'); return c; }));
}

/**
 * Patine : pose sur chaque point du modèle sa « saleté » (poussière de chantier, plus forte en bas) et sa position dans le
 * modèle (pour les taches). À appeler une fois le modèle fini. hauteur : au-dessus, plus de poussière ; force : 0 à 1.
 */
export function patiner(modele, { hauteur = 1.4, force = 0.5 } = {}) {
  modele.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(modele.matrixWorld).invert(), m = new THREE.Matrix4(), v = new THREE.Vector3(), nrm = new THREE.Vector3(), m3 = new THREE.Matrix3();
  modele.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.material?.userData?.patine) return;
    const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal;
    if (g.userData.patinee) { o.geometry = g.clone(); }
    const geo = o.geometry;
    m.multiplyMatrices(inv, o.matrixWorld);
    m3.getNormalMatrix(m);
    const sal = new Float32Array(pos.count), pm = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      pm[3 * i] = v.x; pm[3 * i + 1] = v.y; pm[3 * i + 2] = v.z;
      const t = Math.max(0, 1 - v.y / hauteur);
      let s = force * t * t;
      if (nor) { nrm.fromBufferAttribute(nor, i).applyMatrix3(m3).normalize(); if (nrm.y > 0.7) s += force * 0.1; } // la poussière se pose sur le dessus
      sal[i] = s;
    }
    geo.setAttribute('salete', new THREE.BufferAttribute(sal, 1));
    geo.setAttribute('posModele', new THREE.BufferAttribute(pm, 3));
    geo.userData.patinee = true;
  });
  return modele;
}
