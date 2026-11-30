// Bulle d'un bâtiment swisstopo sous la souris (0.377.0, demande du 30.11) : les infos ne sont plus écrites en
// permanence sur le plan, elles s'affichent quand on reste sur un bâtiment.
// Le plan « Bâtiment Swisstopo » est un plan DXF : chaque emprise est un trait fermé (p = [x, y, x, y…], m, repère du
// plan dont l'origine est plan.origine) et chaque bâtiment a un texte « Bat-1 · bas 369.7 · haut 377.8 · H 8.1 m ».

/** Vrai si le point (x, y) est dans le polygone p = [x, y, x, y…] (règle pair-impair). */
export function dansPolygone(x, y, p) {
  let dedans = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const xi = p[i], yi = p[i + 1], xj = p[j], yj = p[j + 1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
  }
  return dedans;
}

/**
 * Lignes de la bulle du bâtiment sous le point (est, nord, MN95 m) : ['Bat-1', 'bas 369.7', 'haut 377.8', 'H 8.1 m'],
 * ou null s'il n'y a pas de bâtiment. Le texte gardé est celui qui est dans l'emprise (sinon le plus proche d'elle).
 */
export function batimentSousLePoint(plan, est, nord) {
  const contenu = plan?.contenu;
  if (!contenu?.traits?.length) return null;
  const x = est - (plan.origine?.est ?? 0);
  const y = nord - (plan.origine?.nord ?? 0);
  const emprise = contenu.traits.find((t) => t.p?.length >= 6 && dansPolygone(x, y, t.p));
  if (!emprise) return null;
  const textes = contenu.textes ?? [];
  let texte = textes.find((t) => dansPolygone(t.x, t.y, emprise.p));
  if (!texte && textes.length) {
    const distance = (t) => Math.hypot(t.x - x, t.y - y);
    texte = textes.reduce((a, b) => (distance(b) < distance(a) ? b : a));
  }
  if (!texte) return null;
  return String(texte.t ?? '').split('·').map((m) => m.trim()).filter(Boolean);
}
