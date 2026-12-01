// Couleur de base d'un bloc de Plans de chantier (0.380.0, demande du 01.12) : changer la couleur « de la marque » d'un
// engin (le jaune des machines) d'un clic, en 2D comme en 3D. En 2D, les couleurs du bloc qui sont de la famille jaune /
// orangé (teinte 28° à 58°, saturation ≥ 0,6 : pas le sable ni le bois) prennent la nouvelle teinte, en gardant leurs nuances (plus clair / plus foncé
// que le jaune principal). Le reste (pneus, vitres, gris, gravier…) ne change pas.

/** '#rrggbb' → { h (0–360), s (0–1), l (0–1) } ; null si la couleur n'est pas lisible. */
export function versTsl(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16), r = ((n >> 16) & 255) / 255, v = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, v, b), min = Math.min(r, v, b), l = (max + min) / 2, d = max - min;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((v - b) / d + (v < b ? 6 : 0)) * 60 : max === v ? ((b - r) / d + 2) * 60 : ((r - v) / d + 4) * 60;
  return { h, s, l };
}

/** { h, s, l } → '#rrggbb'. */
export function depuisTsl({ h, s, l }) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, v, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, v, b].map((t) => Math.round(Math.min(1, Math.max(0, t + m)) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** La couleur fait-elle partie de la « couleur de base » d'un bloc (jaune / orangé vif) ? */
export function estCouleurDeBase(hex) {
  const t = versTsl(hex);
  return Boolean(t) && t.h >= 28 && t.h <= 58 && t.s >= 0.6 && t.l >= 0.25 && t.l <= 0.85;
}

/** Vrai si le bloc a au moins une couleur de base (le réglage « Couleur de base » a alors un effet). */
export function aCouleurDeBase(primitives) {
  return (primitives ?? []).some((p) => estCouleurDeBase(p.k));
}

const memoire = new Map();
/**
 * Primitives du bloc avec la couleur de base remplacée par `couleur` ('#rrggbb'). Chaque couleur de base garde son écart
 * de clarté par rapport à la plus fréquente (le jaune principal). cle : pour garder le résultat en mémoire (clé du bloc).
 */
export function primitivesRecolorees(primitives, couleur, cle = null) {
  const cible = versTsl(couleur);
  if (!cible || !aCouleurDeBase(primitives)) return primitives;
  const k = cle ? `${cle}|${couleur}` : null;
  if (k && memoire.has(k)) return memoire.get(k);
  const compte = new Map();
  for (const p of primitives) if (estCouleurDeBase(p.k)) compte.set(p.k.toLowerCase(), (compte.get(p.k.toLowerCase()) ?? 0) + 1);
  const principale = [...compte].sort((a, b) => b[1] - a[1])[0][0];
  const lRef = versTsl(principale).l;
  const nouvelle = (hex) => depuisTsl({ h: cible.h, s: cible.s, l: Math.min(0.95, Math.max(0.05, cible.l + (versTsl(hex).l - lRef))) });
  const res = primitives.map((p) => (estCouleurDeBase(p.k) ? { ...p, k: nouvelle(p.k) } : p));
  if (k) { if (memoire.size > 200) memoire.clear(); memoire.set(k, res); }
  return res;
}
