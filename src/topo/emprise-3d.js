// 3D (0.374.0, demande du 30.11) : le terrain de base est retiré là où il y a une plateforme (avec ses talus), sinon il
// cache la plateforme (surtout en déblai) ; de même pour une plateforme sous sa sur-profondeur. Règle simple : un
// triangle du terrain dont le centre (en plan) tombe dans un triangle « couvrant » est retiré.
// Triangles : [[{ est, nord, altitude }, ×3]], mètres.

const TAILLE_CASE = 5; // m : grille pour trouver vite les triangles couvrants proches

function dansTriangle(x, y, [a, b, c]) {
  const d1 = (x - b.est) * (a.nord - b.nord) - (a.est - b.est) * (y - b.nord);
  const d2 = (x - c.est) * (b.nord - c.nord) - (b.est - c.est) * (y - c.nord);
  const d3 = (x - a.est) * (c.nord - a.nord) - (c.est - a.est) * (y - a.nord);
  const neg = d1 < 0 || d2 < 0 || d3 < 0;
  const pos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(neg && pos);
}

/**
 * Les triangles qui ne sont PAS sous un des triangles couvrants. 0.377.0 (demande du 30.11 : « revoir la découpe du terrain
 * sous une plateforme ») : un triangle à cheval sur le bord est coupé en 4 (milieux des côtés, altitudes exactes sur son
 * plan), et ainsi de suite jusqu'à des morceaux de « pas » m (30 cm au départ) : le bord suit la plateforme à ~ pas / 2 près
 * au lieu de garder ou retirer des triangles entiers (bord en dents de scie).
 */
export function trianglesHorsEmprise(triangles, couvrants, { pas = 0.3, niveauxMax = 7 } = {}) {
  if (!couvrants?.length || !triangles?.length) return triangles ?? [];
  const grille = new Map();
  const cle = (i, j) => `${i}|${j}`;
  for (const t of couvrants) {
    const es = t.map((p) => p.est);
    const ns = t.map((p) => p.nord);
    for (let i = Math.floor(Math.min(...es) / TAILLE_CASE); i <= Math.floor(Math.max(...es) / TAILLE_CASE); i++) {
      for (let j = Math.floor(Math.min(...ns) / TAILLE_CASE); j <= Math.floor(Math.max(...ns) / TAILLE_CASE); j++) {
        const k = cle(i, j);
        if (!grille.has(k)) grille.set(k, []);
        grille.get(k).push(t);
      }
    }
  }
  const couvert = (x, y) => grille.get(cle(Math.floor(x / TAILLE_CASE), Math.floor(y / TAILLE_CASE)))?.some((c) => dansTriangle(x, y, c)) ?? false;
  // Cases de la grille que touche un triangle (pour savoir vite s'il est loin de toute plateforme).
  const pres = (t) => {
    const es = t.map((p) => p.est);
    const ns = t.map((p) => p.nord);
    for (let i = Math.floor(Math.min(...es) / TAILLE_CASE); i <= Math.floor(Math.max(...es) / TAILLE_CASE); i++) {
      for (let j = Math.floor(Math.min(...ns) / TAILLE_CASE); j <= Math.floor(Math.max(...ns) / TAILLE_CASE); j++) if (grille.has(cle(i, j))) return true;
    }
    return false;
  };
  const milieu = (a, b) => ({ est: (a.est + b.est) / 2, nord: (a.nord + b.nord) / 2, altitude: (a.altitude + b.altitude) / 2 });
  const plusLong = (t) => Math.max(Math.hypot(t[0].est - t[1].est, t[0].nord - t[1].nord), Math.hypot(t[1].est - t[2].est, t[1].nord - t[2].nord), Math.hypot(t[2].est - t[0].est, t[2].nord - t[0].nord));
  const resultat = [];
  const traiter = (t, niveau) => {
    const c = [(t[0].est + t[1].est + t[2].est) / 3, (t[0].nord + t[1].nord + t[2].nord) / 3];
    const etats = [couvert(c[0], c[1]), ...t.map((p) => couvert(p.est, p.nord))];
    const tous = etats.every(Boolean);
    const aucun = !etats.some(Boolean);
    // Tout dedans ou tout dehors (sommets et centre), ou assez petit : on décide d'après le centre.
    if ((tous || aucun) && (niveau > 0 || plusLong(t) <= pas * 4)) {
      if (!etats[0]) resultat.push(t);
      return;
    }
    if (plusLong(t) <= pas || niveau >= niveauxMax) {
      if (!etats[0]) resultat.push(t);
      return;
    }
    const [a, b, d] = t;
    const ab = milieu(a, b);
    const bd = milieu(b, d);
    const da = milieu(d, a);
    for (const m of [[a, ab, da], [ab, b, bd], [da, bd, d], [ab, bd, da]]) traiter(m, niveau + 1);
  };
  for (const t of triangles) {
    if (!pres(t)) resultat.push(t);
    else traiter(t, 0);
  }
  return resultat;
}
