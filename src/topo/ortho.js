// Ortho (0.374.0, Plateformes ; même règle que Plans de chantier) : pendant un dessin, le point suivant est tiré sur la
// direction la plus proche parmi celle du repère (angle en degrés depuis l'Est, 0 = N S E O) et ses perpendiculaires.
// dernier, position : { est, nord } (m). Renvoie { est, nord } ou null (même point).
export function pointOrthoDepuis(dernier, position, angle = 0) {
  const [x, y] = [position.est - dernier.est, position.nord - dernier.nord];
  const L = Math.hypot(x, y);
  if (L < 1e-6) return null;
  const base = (angle * Math.PI) / 180;
  const k = Math.round((Math.atan2(y, x) - base) / (Math.PI / 2)) * (Math.PI / 2) + base;
  const d = L * Math.cos(Math.atan2(y, x) - k);
  return { est: dernier.est + d * Math.cos(k), nord: dernier.nord + d * Math.sin(k) };
}
