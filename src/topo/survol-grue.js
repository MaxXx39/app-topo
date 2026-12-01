// Zones de survol interdit pour les grues (0.376.0, demande du 30.11 ; idée validée le 24.11). Une zone du genre
// « Survol interdit (grue) » a une marge de sécurité (m, tapée par l'utilisateur, 0 au départ : jamais devinée).
// Pour une grue (centre = axe de la tour, rayon = portée de la flèche), une direction est interdite si la flèche, dans
// cette direction, passe au-dessus de la zone ou à moins de la marge de son bord. Directions testées tous les 1°.
// Angles en degrés depuis l'Est, sens inverse des aiguilles (comme les calculs du plan). Points [est, nord] en m.

const PAS = 1; // degré

function distancePointSegment(p, a, b) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

function seCoupent(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b);
}

function dansPolygone([x, y], poly) {
  let dedans = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

/** Vrai si le segment [a, b] passe dans la zone (polygone) ou à moins de « marge » m de son bord. */
export function segmentTouche(a, b, poly, marge = 0) {
  if (poly.length < 3) return false;
  if (dansPolygone(a, poly) || dansPolygone(b, poly)) return true;
  for (let i = 0; i < poly.length; i++) {
    const [c, d] = [poly[i], poly[(i + 1) % poly.length]];
    if (seCoupent(a, b, c, d)) return true;
    if (marge > 0 && (distancePointSegment(c, a, b) < marge || distancePointSegment(a, c, d) < marge || distancePointSegment(b, c, d) < marge)) return true;
  }
  return false;
}

/**
 * Secteurs interdits d'une grue : [{ debut, fin }] (degrés, debut < fin, fin peut dépasser 360 pour un secteur qui
 * passe par l'Est). zones : [{ points: [[e, n]…], marge }]. [] = tout est permis ; [{ 0, 360 }] = tout est interdit.
 */
export function secteursInterdits(centre, rayon, zones) {
  if (!(rayon > 0) || !zones?.length) return [];
  const interdit = [];
  for (let a = 0; a < 360; a += PAS) {
    const r = (a * Math.PI) / 180;
    const bout = [centre[0] + rayon * Math.cos(r), centre[1] + rayon * Math.sin(r)];
    interdit.push(zones.some((z) => segmentTouche(centre, bout, z.points ?? [], Number(z.marge) || 0)));
  }
  if (interdit.every(Boolean)) return [{ debut: 0, fin: 360 }];
  // Morceaux contigus, en partant d'une direction permise (pour ne pas couper un secteur en deux à 0°).
  const depart = interdit.findIndex((x) => !x);
  const res = [];
  let courant = null;
  for (let k = 1; k <= 360; k++) {
    const i = (depart + k) % 360;
    if (interdit[i]) {
      if (!courant) courant = { debut: (depart + k) * PAS, fin: (depart + k + 1) * PAS };
      else courant.fin = (depart + k + 1) * PAS;
    } else if (courant) {
      res.push(courant);
      courant = null;
    }
  }
  if (courant) res.push(courant);
  return res.map((s) => {
    const debut = s.debut % 360;
    return { debut: debut - PAS / 2, fin: debut + (s.fin - s.debut) - PAS / 2 };
  });
}

/** Azimut (gisement, degrés depuis le Nord, sens des aiguilles) d'un angle du plan (depuis l'Est, sens inverse). */
export const azimutDe = (angle) => (((90 - angle) % 360) + 360) % 360;

/**
 * Centre de la partie d'une zone (polygone) qui est dans le disque d'une grue (centre, rayon) : moyenne de points d'une
 * grille régulière qui sont dans les deux. null si la zone et le disque ne se touchent pas (rien à écrire).
 */
export function centreDansDisque(poly, centre, rayon) {
  if (!(poly?.length >= 3) || !(rayon > 0)) return null;
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const [x0, x1] = [Math.max(Math.min(...xs), centre[0] - rayon), Math.min(Math.max(...xs), centre[0] + rayon)];
  const [y0, y1] = [Math.max(Math.min(...ys), centre[1] - rayon), Math.min(Math.max(...ys), centre[1] + rayon)];
  if (x0 > x1 || y0 > y1) return null;
  const N = 30;
  let [sx, sy, n] = [0, 0, 0];
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      const p = [x0 + ((x1 - x0) * i) / N, y0 + ((y1 - y0) * j) / N];
      if (Math.hypot(p[0] - centre[0], p[1] - centre[1]) <= rayon && dansPolygone(p, poly)) { sx += p[0]; sy += p[1]; n++; }
    }
  }
  return n ? [sx / n, sy / n] : null;
}
