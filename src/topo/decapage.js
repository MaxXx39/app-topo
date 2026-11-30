// Décapage (0.377.0, demande du 30.11, Expert, outil de Plateformes) : on enlève une épaisseur (terre végétale…) d'une
// surface (levé ou Swisstopo), partout ou dans une zone dessinée. Le résultat est une nouvelle surface (« décapée ») :
// elle sert de surface de référence aux plateformes posées dessus, se voit en coupe et en 3D, et le volume décapé est
// calculé entre la surface d'origine et la surface décapée.
// Règle choisie (à valider) : l'épaisseur est enlevée À LA VERTICALE (Z − épaisseur). Au bord d'une zone, les triangles
// sont redécoupés jusqu'à 50 cm : le bord du décapage est une petite pente sur ≤ 50 cm (pas un mur vertical).
// Triangles : [[{ est, nord, altitude }, ×3]] ; zone : [[est, nord]…] (contour fermé) ou null = toute la surface ; m.

/** Vrai si (x, y) est dans le polygone [[e, n]…] (règle pair-impair). */
export function dansZone(x, y, zone) {
  let dedans = false;
  for (let i = 0, j = zone.length - 1; i < zone.length; j = i++) {
    const [xi, yi] = zone[i];
    const [xj, yj] = zone[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

const PAS_BORD = 0.5; // m : taille des triangles au bord de la zone

/** Triangles de la surface décapée (copie). epaisseur en m (> 0). */
export function surfaceDecapee(triangles, epaisseur, zone = null) {
  const ep = Number(epaisseur) || 0;
  const baisser = (p) => ({ ...p, altitude: p.altitude - ep });
  if (!zone || zone.length < 3) return (triangles ?? []).map((t) => t.map(baisser));
  const dans = (p) => dansZone(p.est, p.nord, zone);
  const milieu = (a, b) => ({ est: (a.est + b.est) / 2, nord: (a.nord + b.nord) / 2, altitude: (a.altitude + b.altitude) / 2 });
  const plusLong = (t) => Math.max(...[0, 1, 2].map((i) => Math.hypot(t[i].est - t[(i + 1) % 3].est, t[i].nord - t[(i + 1) % 3].nord)));
  const res = [];
  const traiter = (t, niveau) => {
    const e = t.map(dans);
    if (e.every(Boolean)) return res.push(t.map(baisser));
    // Triangle sans sommet dedans : il reste tel quel, sauf si la zone passe au travers (un sommet de la zone dedans).
    const zoneDedans = zone.some(([x, y]) => {
      const [a, b, c] = t;
      const d = (b.nord - c.nord) * (a.est - c.est) + (c.est - b.est) * (a.nord - c.nord);
      if (Math.abs(d) < 1e-12) return false;
      const l1 = ((b.nord - c.nord) * (x - c.est) + (c.est - b.est) * (y - c.nord)) / d;
      const l2 = ((c.nord - a.nord) * (x - c.est) + (a.est - c.est) * (y - c.nord)) / d;
      return l1 >= 0 && l2 >= 0 && 1 - l1 - l2 >= 0;
    });
    if (!e.some(Boolean) && !zoneDedans) return res.push(t);
    if (plusLong(t) <= PAS_BORD || niveau >= 9) return res.push(t.map((p) => (dans(p) ? baisser(p) : p)));
    const [a, b, c] = t;
    const ab = milieu(a, b);
    const bc = milieu(b, c);
    const ca = milieu(c, a);
    for (const m of [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]]) traiter(m, niveau + 1);
  };
  for (const t of triangles ?? []) traiter(t, 0);
  return res;
}
