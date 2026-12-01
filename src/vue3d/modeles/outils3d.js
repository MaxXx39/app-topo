// Outils communs des modèles 3D des blocs de Plans de chantier (0.380.0, demande du 01.12 : engins et véhicules plus
// réalistes dans la 3D). Repère d'un modèle : x = x du symbole 2D (m), y = hauteur (m), z = −y du symbole (le haut du
// symbole est vers −z). L'avant des véhicules est vers −y du symbole, donc vers +z. Tout est en mètres.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = new Map();
/** Peinture (couleur, brillance) : matériaux partagés, un seul par réglage. */
export function peinture(couleur, { rugosite = 0.45, metal = 0.1, vernis = 0.15, emissif = null } = {}) {
  const cle = `${couleur}|${rugosite}|${metal}|${vernis}|${emissif}`;
  if (!cache.has(cle)) {
    cache.set(cle, new THREE.MeshPhysicalMaterial({
      color: couleur, roughness: rugosite, metalness: metal, clearcoat: vernis, clearcoatRoughness: 0.35,
      ...(emissif ? { emissive: emissif, emissiveIntensity: 0.9 } : {}),
    }));
  }
  return cache.get(cle);
}
export const M = {
  get noir() { return peinture('#1d2023', { rugosite: 0.7, vernis: 0 }); },
  get caoutchouc() { return peinture('#191a1c', { rugosite: 0.92, metal: 0, vernis: 0 }); },
  get acier() { return peinture('#8d949b', { rugosite: 0.38, metal: 0.75, vernis: 0 }); },
  get acierSombre() { return peinture('#4a5056', { rugosite: 0.5, metal: 0.6, vernis: 0 }); },
  get chrome() { return peinture('#e3e6e9', { rugosite: 0.12, metal: 1, vernis: 0 }); },
  get jante() { return peinture('#c9ccd0', { rugosite: 0.35, metal: 0.7, vernis: 0.2 }); },
  get verre() { return new THREE.MeshPhysicalMaterial({ color: '#3f5562', roughness: 0.04, metalness: 0.35, transparent: true, opacity: 0.68, clearcoat: 1 }); },
  get phare() { return peinture('#fffbe8', { rugosite: 0.1, metal: 0.1, vernis: 1, emissif: '#5a5540' }); },
  get clignotant() { return peinture('#ff9a1a', { rugosite: 0.2, vernis: 1, emissif: '#7a3d00' }); },
  get feuRouge() { return peinture('#d4141b', { rugosite: 0.2, vernis: 1, emissif: '#5a0000' }); },
};

/** Ajoute un maillage (ombres actives) à un parent et le renvoie. */
export function ajouter(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
/** Boîte aux arêtes arrondies (l en x, h en y, p en z), centre (x, y, z). rayon : arrondi (m). */
export function boite(parent, l, h, p, mat, x = 0, y = 0, z = 0, rayon = 0.02) {
  const r = Math.min(rayon, l / 2.01, h / 2.01, p / 2.01);
  const geo = r > 0.004 ? new RoundedBoxGeometry(l, h, p, 2, r) : new THREE.BoxGeometry(l, h, p);
  return ajouter(parent, geo, mat, x, y, z);
}
/** Cylindre d'axe 'x', 'y' ou 'z', centre (x, y, z). */
export function cylindre(parent, rayon, longueur, mat, axe = 'y', x = 0, y = 0, z = 0, seg = 24, rayon2 = rayon) {
  const m = ajouter(parent, new THREE.CylinderGeometry(rayon2, rayon, longueur, seg), mat, x, y, z);
  if (axe === 'x') m.rotation.z = Math.PI / 2;
  else if (axe === 'z') m.rotation.x = Math.PI / 2;
  return m;
}
/** Barre (section carrée ep, ou ronde si rond) entre deux points [x, y, z]. */
export function barre(parent, a, b, ep, mat, rond = false) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = new THREE.Vector3().subVectors(B, A), L = d.length();
  const geo = rond ? new THREE.CylinderGeometry(ep / 2, ep / 2, L, 10) : new THREE.BoxGeometry(ep, L, ep);
  const m = ajouter(parent, geo, mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
/**
 * Profil de côté extrudé sur la largeur : points [[z, y]…] (z vers l'avant, y en haut), largeur en x, centré en x0.
 * arrondi : biseau des arêtes (m). Sert aux cabines, capots, bennes, flèches.
 */
export function profil(parent, points, largeur, mat, x0 = 0, arrondi = 0.04) {
  const s = new THREE.Shape();
  points.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const b = Math.min(arrondi, largeur / 3);
  const geo = new THREE.ExtrudeGeometry(s, { depth: largeur - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 12 });
  geo.translate(0, 0, -(largeur - 2 * b) / 2);
  geo.rotateY(-Math.PI / 2); // x du profil → +z (vers l'avant) ; z d'extrusion → x (largeur), sans miroir
  geo.computeVertexNormals();
  const m = ajouter(parent, geo, mat, x0, 0, 0);
  return m;
}
/** Vitre plate (rectangle l × h) tournée vers n ('x+', 'x-', 'z+', 'z-'), centre (x, y, z), penchée de inclin (rad). */
export function vitre(parent, l, h, x, y, z, n = 'z+', inclin = 0) {
  const m = ajouter(parent, new THREE.BoxGeometry(n[0] === 'z' ? l : 0.025, h, n[0] === 'z' ? 0.025 : l), M.verre, x, y, z);
  m.castShadow = false;
  if (n[0] === 'z') m.rotation.x = n[1] === '+' ? -inclin : inclin;
  else m.rotation.z = n[1] === '+' ? inclin : -inclin;
  return m;
}
/**
 * Roue : pneu (profil arrondi tourné, avec crampons), jante et moyeu. Axe des x. centre (x, y = rayon, z).
 * crampons : 'route' (fins) ou 'chantier' (gros chevrons). jumelee : deux pneus côte à côte.
 */
export function roue(parent, rayon, largeur, x, z, { crampons = 'route', jumelee = false, jante = M.jante, cote = 1 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, rayon, z);
  parent.add(g);
  const une = (dx) => {
    const r0 = rayon, ri = rayon * 0.58, w = largeur / 2;
    const pts = [[ri, -w], [r0 - 0.06 * r0, -w], [r0, -w * 0.7], [r0, w * 0.7], [r0 - 0.06 * r0, w], [ri, w]].map(([a, b]) => new THREE.Vector2(a, b));
    const pneu = ajouter(g, new THREE.LatheGeometry(pts, 40), M.caoutchouc, dx, 0, 0);
    pneu.rotation.z = Math.PI / 2;
    const flanc = ajouter(g, new THREE.RingGeometry(ri, r0 * 0.94, 40), M.caoutchouc, dx + cote * (w + 0.001), 0, 0);
    flanc.rotation.y = (cote * Math.PI) / 2;
    // crampons (petits blocs tout autour)
    const n = crampons === 'chantier' ? 22 : 34;
    const geo = crampons === 'chantier' ? new THREE.BoxGeometry(largeur * 0.42, 0.05 * r0 + 0.02, 0.09 * r0) : new THREE.BoxGeometry(largeur * 0.9, 0.012, 0.04 * r0);
    const inst = new THREE.InstancedMesh(geo, M.caoutchouc, crampons === 'chantier' ? n * 2 : n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      for (const s of crampons === 'chantier' ? [-1, 1] : [0]) {
        e.set(a, s * 0.45, 0);
        q.setFromEuler(e);
        m4.compose(new THREE.Vector3(dx + s * largeur * 0.24, Math.sin(a) * r0, Math.cos(a) * r0), q, new THREE.Vector3(1, 1, 1));
        inst.setMatrixAt(k++, m4);
      }
    }
    inst.castShadow = true;
    g.add(inst);
  };
  if (jumelee) { une(-largeur * 0.52); une(largeur * 0.52); } else une(0);
  const ext = cote * (jumelee ? largeur * 1.04 : largeur / 2);
  const j = cylindre(g, rayon * 0.55, 0.04, jante, 'x', ext - cote * 0.03, 0, 0, 28);
  j.castShadow = false;
  cylindre(g, rayon * 0.2, 0.08, M.acierSombre, 'x', ext - cote * 0.02, 0, 0, 16);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; cylindre(g, 0.018, 0.05, M.chrome, 'x', ext, Math.sin(a) * rayon * 0.3, Math.cos(a) * rayon * 0.3, 6); }
  return g;
}
/**
 * Train de chenilles (un côté) : longueur entre axes du barbotin et de la roue folle, rayon des roues, largeur du patin.
 * Patins en acier à crampons (ou caoutchouc si souple), barbotin denté à l'arrière (−z), galets, rouleaux porteurs.
 */
export function chenille(parent, x, longueur, rayon, largeur, { souple = false, couleurChassis = M.acierSombre } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0, 0);
  parent.add(g);
  const L = longueur / 2, R = rayon + 0.05;
  // chemin de la chenille : 2 droites + 2 demi-cercles
  const perim = 4 * L + 2 * Math.PI * R, n = Math.round(perim / (souple ? 0.1 : 0.19));
  const geo = souple ? new THREE.BoxGeometry(largeur, 0.05, 0.085) : new THREE.BoxGeometry(largeur, 0.06, 0.17);
  const inst = new THREE.InstancedMesh(geo, M.caoutchouc, n);
  const grou = souple ? null : new THREE.InstancedMesh(new THREE.BoxGeometry(largeur, 0.035, 0.03), M.noir, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ax = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    let s = (i / n) * perim, z, y, a;
    if (s < 2 * L) { z = -L + s; y = 0.03; a = 0; }
    else if ((s -= 2 * L) < Math.PI * R) { const t = s / R; z = L + Math.sin(t) * R; y = R - Math.cos(t) * R + 0.03; a = t; }
    else if ((s -= Math.PI * R) < 2 * L) { z = L - s; y = 2 * R + 0.03; a = Math.PI; }
    else { s -= 2 * L; const t = s / R; z = -L - Math.sin(t) * R; y = R + Math.cos(t) * R + 0.03; a = Math.PI + t; }
    q.setFromAxisAngle(ax, -a);
    m4.compose(new THREE.Vector3(0, y, z), q, new THREE.Vector3(1, 1, 1));
    inst.setMatrixAt(i, m4);
    if (grou) { const d = new THREE.Vector3(0, -0.04, 0).applyQuaternion(q); m4.compose(new THREE.Vector3(0, y + d.y, z + d.z), q, new THREE.Vector3(1, 1, 1)); grou.setMatrixAt(i, m4); }
  }
  inst.castShadow = true;
  g.add(inst);
  if (grou) g.add(grou);
  // barbotin (arrière) denté, roue folle (avant), galets et rouleaux, longeron
  const yR = R + 0.03;
  cylindre(g, rayon, largeur * 0.55, M.acierSombre, 'x', 0, yR, -L, 20);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; boite(g, largeur * 0.4, 0.09, 0.07, M.acierSombre, 0, yR + Math.sin(a) * rayon, -L + Math.cos(a) * rayon, 0.005).rotation.x = a; }
  cylindre(g, rayon * 0.95, largeur * 0.5, M.acierSombre, 'x', 0, yR, L, 24);
  const nb = Math.max(3, Math.round((2 * L) / 0.55));
  for (let i = 1; i < nb; i++) cylindre(g, rayon * 0.32, largeur * 0.5, M.acier, 'x', 0, 0.06 + rayon * 0.32, -L + (2 * L * i) / nb, 14);
  for (const t of [-0.3, 0.3]) cylindre(g, 0.08, largeur * 0.3, M.acier, 'x', 0, 2 * R - 0.06, t * L, 10);
  boite(g, largeur * 0.62, R * 1.05, 2 * L, couleurChassis, 0, R + 0.03, 0, 0.05);
  return g;
}
/** Vérin hydraulique entre a et b : corps (sombre) puis tige chromée. */
export function verin(parent, a, b, rayon = 0.07, couleur = M.acierSombre) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Vector3().lerpVectors(A, B, 0.55);
  barre(parent, [A.x, A.y, A.z], [m.x, m.y, m.z], rayon * 2, couleur, true);
  barre(parent, [m.x, m.y, m.z], [B.x, B.y, B.z], rayon * 1.05, M.chrome, true);
}
/** Gyrophare orange sur un socle. */
export function gyrophare(parent, x, y, z) {
  cylindre(parent, 0.06, 0.04, M.noir, 'y', x, y + 0.02, z, 12);
  cylindre(parent, 0.055, 0.12, M.clignotant, 'y', x, y + 0.1, z, 14);
}
/** Rétroviseur sur un bras (côté s = ±1). */
export function retroviseur(parent, x, y, z, s = 1) {
  barre(parent, [x, y, z], [x + s * 0.3, y + 0.05, z], 0.03, M.noir, true);
  boite(parent, 0.05, 0.32, 0.2, M.noir, x + s * 0.33, y, z, 0.02);
  vitre(parent, 0.17, 0.27, x + s * 0.33, y, z + 0.11, 'z+');
}
/** Plaque avec un texte (canvas) : l × h m, centre (x, y, z), tournée de rotY. */
export function plaqueTexte(parent, texte, l, h, x, y, z, rotY = 0, { fond = '#ffffff', encre = '#111111', taille = 0.7 } = {}) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.max(32, Math.round((512 * h) / l));
  const g = c.getContext('2d');
  g.fillStyle = fond;
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = encre;
  g.font = `bold ${Math.round(c.height * taille)}px Arial`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(texte, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = ajouter(parent, new THREE.PlaneGeometry(l, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, transparent: fond === 'transparent' }), x, y, z);
  m.rotation.y = rotY;
  m.castShadow = false;
  return m;
}

/**
 * Godet en tôle (coque) : largeur en x, profil de côté donné par un arc (fond + dos arrondi) épaissi, flasques sur les côtés.
 * Ouvert vers +z (avant) et vers le haut. prof : profondeur (m), haut : hauteur du dos (m). Bas avant (lame) à (0, 0, prof).
 */
export function godet(parent, largeur, prof, haut, mat, { dents = 0 } = {}) {
  const g = new THREE.Group(); parent.add(g);
  const ep = 0.035, pts = [];
  pts.push([prof, 0]); // lame
  for (let i = 0; i <= 14; i++) { const t = (i / 14) * Math.PI * 0.62; pts.push([prof * 0.35 - Math.sin(t) * prof * 0.35, haut * 0.5 - Math.cos(t) * haut * 0.5]); }
  pts.push([prof * 0.12, haut]);
  // coque : bande d'épaisseur ep le long des points
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  [...pts].reverse().forEach(([z, y]) => s.lineTo(z - ep * 0.7, y + ep));
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: largeur, bevelEnabled: false });
  geo.translate(0, 0, -largeur / 2); geo.rotateY(-Math.PI / 2);
  ajouter(g, geo, mat);
  // flasques
  const f = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? f.lineTo(z, y) : f.moveTo(z, y))); f.lineTo(prof, haut * 0.55); f.closePath();
  for (const sx of [-1, 1]) { const gf = new THREE.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }); gf.translate(0, 0, -0.015); gf.rotateY(-Math.PI / 2); ajouter(g, gf, mat, sx * (largeur / 2 - 0.015), 0, 0); }
  boite(g, largeur, 0.05, 0.12, M.acier, 0, 0.02, prof - 0.04, 0.01); // lame d'usure
  for (let i = 0; i < dents; i++) { const d = ajouter(g, new THREE.ConeGeometry(0.04, 0.16, 6), M.acier, -largeur / 2 + 0.1 + (i * (largeur - 0.2)) / Math.max(1, dents - 1), 0.03, prof + 0.06); d.rotation.x = Math.PI / 2; }
  return g;
}
