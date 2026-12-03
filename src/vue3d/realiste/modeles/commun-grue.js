// Pièces communes aux grues et au camion pompe « réalistes » : lots de barres (treillis dessinés d'un coup), mât en treillis,
// appui stabilisateur avec son patin et son calage en bois, moufle et crochet.
import * as THREE from 'three';
import { MAT, peinture } from '../matieres.js';
import { groupe, boite, cylindre, barre, tube, copies } from '../formes.js';

const GEO_CARRE = new THREE.BoxGeometry(1, 1, 1), GEO_ROND = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);

/** Place d'une barre entre a et b pour copies() : forme d'1 m sur y ; l = largeur, e = épaisseur. */
function poseBarre(a, b, l, e = l) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length();
  d.normalize();
  const r = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const zA = r.addScaledVector(d, -r.dot(d)).normalize(), xA = new THREE.Vector3().crossVectors(d, zA);
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, d, zA));
  return { p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q, e: [l, L, e] };
}

/** Lot de barres d'une même matière : carre(a, b, l), rond(a, b, d), puis fin() les dessine d'un coup. */
export function lot(parent, mat) {
  const carres = [], ronds = [];
  return {
    carre: (a, b, l, e = l) => carres.push(poseBarre(a, b, l, e)),
    rond: (a, b, d) => ronds.push(poseBarre(a, b, d)),
    fin() {
      if (carres.length) copies(parent, GEO_CARRE, mat, carres);
      if (ronds.length) copies(parent, GEO_ROND, mat, ronds);
    },
  };
}

/**
 * Mât vertical en treillis carré de côté c, de y0 à y1, centré en (x, z) : 4 membrures, cadres tous les `pas` m et
 * diagonales en zigzag sur les 4 faces. L : un lot() déjà ouvert.
 */
export function matTreillis(L, x, z, c, y0, y1, { pas = c * 1.1, membrure = 0.11, diag = 0.055 } = {}) {
  const d = c / 2 - membrure / 2, coins = [[-d, -d], [d, -d], [d, d], [-d, d]];
  for (const [a, b] of coins) L.carre([x + a, y0, z + b], [x + a, y1, z + b], membrure);
  const n = Math.max(1, Math.round((y1 - y0) / pas)), h = (y1 - y0) / n;
  for (let i = 0; i <= n; i++) {
    const y = y0 + i * h;
    for (let k = 0; k < 4; k++) {
      const [a, b] = coins[k], [a2, b2] = coins[(k + 1) % 4];
      L.rond([x + a, y, z + b], [x + a2, y, z + b2], diag);
      if (i < n) { const s = (i + k) % 2; L.rond([x + (s ? a : a2), y, z + (s ? b : b2)], [x + (s ? a2 : a), y + h, z + (s ? b2 : b)], diag); }
    }
  }
}

/**
 * Flèche horizontale en treillis triangulaire le long de +x, de x0 à x1 : 2 membrures basses (écart l, à y) et une
 * membrure haute (à y + h) ; diagonales sur les 3 faces tous les `pas` m. L : un lot() déjà ouvert.
 */
export function flecheTreillis(L, x0, x1, y, l, h, { pas = 1.25, membrure = 0.09, diag = 0.045 } = {}) {
  const d = l / 2;
  L.carre([x0, y, -d], [x1, y, -d], membrure); L.carre([x0, y, d], [x1, y, d], membrure);
  L.rond([x0, y + h, 0], [x1 - 0.6, y + h, 0], membrure * 1.15);
  L.rond([x1 - 0.6, y + h, 0], [x1, y, -d], membrure * 0.8); L.rond([x1 - 0.6, y + h, 0], [x1, y, d], membrure * 0.8);
  const n = Math.max(2, Math.round((x1 - x0 - 0.6) / pas)), p = (x1 - x0 - 0.6) / n;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * p;
    L.rond([x, y, -d], [x, y, d], diag);
    if (i === n) break;
    const xm = x + p / 2;
    for (const s of [-1, 1]) { L.rond([x, y, s * d], [xm, y + h, 0], diag); L.rond([xm, y + h, 0], [x + p, y, s * d], diag); }
    L.rond([x, y, i % 2 ? d : -d], [x + p, y, i % 2 ? -d : d], diag * 0.8);
  }
}

/**
 * Appui stabilisateur : poutre télescopique du châssis (x0) jusqu'au vérin (x), à la hauteur y, vérin vertical, patin
 * rond et calage en bois posé au sol. cote = 1 (à droite) ou −1. Renvoie le groupe.
 */
export function stabilisateur(parent, x0, x, y, z, { mat = MAT.chassis, poutre = 0.3, calage = 1.2, patin = 0.3 } = {}) {
  const g = groupe(parent, 0, 0, 0, 'stabilisateur');
  const s = Math.sign(x - x0) || 1, xm = (x0 + x) / 2;
  boite(g, Math.abs(xm - x0) + 0.5, poutre, poutre * 0.95, mat, (x0 + xm) / 2 + s * 0.25, y, z, 0.02); // caisson fixe
  boite(g, Math.abs(x - xm) + 0.35, poutre * 0.8, poutre * 0.76, MAT.acierSombre ?? mat, (xm + x) / 2, y, z, 0.015); // poutre sortie
  cylindre(g, poutre * 0.42, poutre * 1.5, mat, 'y', x, y + poutre * 0.1, z, { seg: 16 }); // corps du vérin
  cylindre(g, poutre * 0.22, y - 0.16, MAT.chrome, 'y', x, (y + 0.16) / 2, z, { seg: 12 }); // tige
  cylindre(g, patin, 0.07, mat, 'y', x, 0.145, z, { seg: 24 });
  const B = peinture('#b98f5a', { rugosite: 0.9, vernis: 0, genre2D: 'bois' });
  const n = Math.max(3, Math.round(calage / 0.22));
  for (let i = 0; i < n; i++) boite(g, calage / n - 0.012, 0.11, calage, B, x - calage / 2 + (i + 0.5) * (calage / n), 0.055, z, 0.008);
  return g;
}

/** Moufle et crochet pendus sous le point (x, y, z) par `brins` câbles, crochet à la hauteur yCrochet. taille : largeur du moufle. */
export function moufle(parent, x, y, z, yCrochet, { taille = 0.5, brins = 2, mat = peinture('#f2c400', { rugosite: 0.5, vernis: 0.2 }), axe = 'x' } = {}) {
  const g = groupe(parent, 0, 0, 0, 'moufle');
  const t = taille, yM = yCrochet + t * 1.5;
  for (let i = 0; i < brins; i++) { const d = (i - (brins - 1) / 2) * t * 0.3; barre(g, [x + (axe === 'x' ? d : 0), y, z + (axe === 'x' ? 0 : d)], [x + (axe === 'x' ? d : 0), yM, z + (axe === 'x' ? 0 : d)], 0.016, MAT.acierSombre ?? MAT.acier, { rond: true, seg: 6 }); }
  boite(g, axe === 'x' ? t : t * 0.35, t * 1.1, axe === 'x' ? t * 0.35 : t, mat, x, yM - t * 0.45, z, t * 0.12);
  cylindre(g, t * 0.42, t * 0.4, MAT.acier, axe === 'x' ? 'z' : 'x', x, yM - t * 0.3, z, { seg: 20 });
  cylindre(g, t * 0.09, t * 0.5, MAT.acier, 'y', x, yM - t * 1.2, z, { seg: 10 });
  // crochet : une tige courbée en J
  const pts = [];
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.5 - (1.45 * i) / 10); pts.push([x + (axe === 'x' ? Math.cos(a) * t * 0.3 : 0), yCrochet + t * 0.32 + Math.sin(a) * t * 0.3, z + (axe === 'x' ? 0 : Math.cos(a) * t * 0.3)]); }
  tube(g, [[x, yM - t * 1.2, z], ...pts.slice(1)], t * 0.085, MAT.acier, { lisse: true, seg: 8 });
  return g;
}
