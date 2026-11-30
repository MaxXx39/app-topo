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

/** Les triangles qui ne sont PAS sous un des triangles couvrants (centre du triangle dedans = retiré). */
export function trianglesHorsEmprise(triangles, couvrants) {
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
  return triangles.filter((t) => {
    const x = (t[0].est + t[1].est + t[2].est) / 3;
    const y = (t[0].nord + t[1].nord + t[2].nord) / 3;
    const proches = grille.get(cle(Math.floor(x / TAILLE_CASE), Math.floor(y / TAILLE_CASE)));
    return !proches?.some((c) => dansTriangle(x, y, c));
  });
}
