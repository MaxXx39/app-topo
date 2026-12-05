// Nappe drapée d'une zone de plan de chantier (0.421.0, demande n° 83) : en 3D, une zone doit coller à la surface (Swisstopo
// par défaut, ou la surface choisie), pas être une nappe tendue entre ses seuls sommets. On pose dans la zone des points
// en grille (pas en m) et sur son contour (même pas), on triangule en gardant le contour, puis chaque point prend
// l'altitude de la surface sous lui. Coordonnées MN95 (m).

import { trianglerAvecContraintes, segmentsDeLigne, pointDansPolygone, centre } from './volume.js';

/** Pas de la grille (m) : environ 50 carreaux sur le plus grand côté, entre 0,5 m et 20 m. */
export function pasDeNappe(contour) {
  const es = contour.map((p) => p[0]), ns = contour.map((p) => p[1]);
  const taille = Math.max(Math.max(...es) - Math.min(...es), Math.max(...ns) - Math.min(...ns));
  return Math.min(20, Math.max(0.5, taille / 50));
}

/**
 * Triangles de la nappe : contour [[est, nord]…] (au moins 3 sommets), altitude(est, nord) → m ou null (hors de la
 * surface : altDefaut). Renvoie [[{ est, nord, altitude } ×3]…], ou null si la zone ne se triangule pas.
 */
export function nappeDrapee(contour, altitude, { pas = pasDeNappe(contour), altDefaut = 0 } = {}) {
  if (!contour || contour.length < 3) return null;
  const sommets = [];
  const vus = new Set();
  const ajouter = (est, nord) => {
    const cle = `${est.toFixed(3)} ${nord.toFixed(3)}`;
    if (vus.has(cle)) return null;
    vus.add(cle);
    const nom = `n${sommets.length}`;
    sommets.push({ nom, est, nord });
    return nom;
  };
  // Contour, découpé au pas (le bord suit aussi le relief).
  const bord = [];
  for (let i = 0; i < contour.length; i++) {
    const [e1, n1] = contour[i];
    const [e2, n2] = contour[(i + 1) % contour.length];
    const morceaux = Math.max(1, Math.ceil(Math.hypot(e2 - e1, n2 - n1) / pas));
    for (let k = 0; k < morceaux; k++) {
      const nom = ajouter(e1 + ((e2 - e1) * k) / morceaux, n1 + ((n2 - n1) * k) / morceaux);
      if (nom) bord.push(nom);
    }
  }
  if (bord.length < 3) return null;
  // Grille à l'intérieur, à plus d'un tiers de pas du bord (pas de triangles trop fins).
  const poly = contour.map(([est, nord]) => ({ est, nord }));
  const es = contour.map((p) => p[0]), ns = contour.map((p) => p[1]);
  const [eMin, eMax, nMin, nMax] = [Math.min(...es), Math.max(...es), Math.min(...ns), Math.max(...ns)];
  const loinDuBord = (est, nord) => {
    for (let i = 0; i < contour.length; i++) {
      const [ax, ay] = contour[i];
      const [bx, by] = contour[(i + 1) % contour.length];
      const l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1e-12;
      const t = Math.max(0, Math.min(1, ((est - ax) * (bx - ax) + (nord - ay) * (by - ay)) / l2));
      if (Math.hypot(est - (ax + t * (bx - ax)), nord - (ay + t * (by - ay))) < pas / 3) return false;
    }
    return true;
  };
  for (let est = Math.ceil(eMin / pas) * pas; est < eMax; est += pas) {
    for (let nord = Math.ceil(nMin / pas) * pas; nord < nMax; nord += pas) {
      if (pointDansPolygone({ est, nord }, poly) && loinDuBord(est, nord)) ajouter(est, nord);
    }
  }
  const parNom = new Map(sommets.map((s) => [s.nom, s]));
  const { triangles, erreurs } = trianglerAvecContraintes(sommets.map((s) => s.nom), segmentsDeLigne(bord, true), parNom);
  if (erreurs) return null;
  const z = (p) => {
    const a = altitude?.(p.est, p.nord);
    return Number.isFinite(a) ? a : altDefaut;
  };
  const altitudes = new Map(sommets.map((s) => [s.nom, z(s)]));
  return triangles
    .filter((t) => pointDansPolygone(centre(t), poly))
    .map((t) => t.map((p) => ({ est: p.est, nord: p.nord, altitude: altitudes.get(p.nom) })));
}
