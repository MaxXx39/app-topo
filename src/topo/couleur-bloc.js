// Couleur de base d'un bloc de Plans de chantier (0.380.0, demande du 01.12) : changer la couleur principale d'un bloc d'un
// clic, en 2D comme en 3D. La couleur principale = la couleur vive la plus présente (surface) du dessin, hors noir, gris,
// blanc et vitres (0.381.0 : « la plus présente », pour tous les blocs). Les couleurs de la même famille (teinte à moins de
// 22°) prennent la nouvelle teinte en gardant leurs nuances ; le reste (pneus, vitres, gris, gravier…) ne change pas.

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

/** Couleur utilisable comme couleur principale : assez vive, ni presque noire ni presque blanche (pas les gris, pneus, vitres). */
function estVive(hex) {
  const t = versTsl(hex);
  return Boolean(t) && t.s >= 0.25 && t.l >= 0.12 && t.l <= 0.9;
}

/** Surface d'un contour (liste plate x, y…), pour peser les couleurs. */
function surface(c) {
  let a = 0;
  for (let i = 0; i + 3 < c.length; i += 2) a += c[i] * c[i + 3] - c[i + 2] * c[i + 1];
  if (c.length >= 4) a += c[c.length - 2] * c[1] - c[0] * c[c.length - 1];
  return Math.abs(a) / 2;
}

/**
 * Couleur principale d'un bloc (demande du 01.12 : « la plus présente ») : la couleur vive qui couvre la plus grande surface
 * du dessin (aplats), hors noir, gris, blanc et vitres. null si le dessin n'a pas de couleur vive.
 */
export function couleurPrincipale(primitives) {
  const poids = new Map();
  for (const p of primitives ?? []) {
    if (!estVive(p.k)) continue;
    const a = p.g === 'h' ? (p.p ?? []).reduce((s2, c) => s2 + surface(c), 0) : 0.0001;
    const k = p.k.toLowerCase();
    poids.set(k, (poids.get(k) ?? 0) + a);
  }
  const tri = [...poids].sort((x, y) => y[1] - x[1]);
  return tri.length ? tri[0][0] : null;
}

/** La couleur est-elle de la même famille que la couleur principale (teinte à moins de 22°, assez vive) ? */
function memeFamille(hex, principale) {
  const t = versTsl(hex), r = versTsl(principale);
  if (!t || !r || !estVive(hex)) return false;
  const d = Math.abs(t.h - r.h);
  return Math.min(d, 360 - d) <= 22;
}

/** La couleur fait-elle partie de la « couleur de base » d'un bloc (jaune / orangé vif) ? */
export function estCouleurDeBase(hex) {
  const t = versTsl(hex);
  return Boolean(t) && t.h >= 28 && t.h <= 58 && t.s >= 0.6 && t.l >= 0.25 && t.l <= 0.85;
}

/** Vrai si le bloc a au moins une couleur de base (le réglage « Couleur de base » a alors un effet). */
export function aCouleurDeBase(primitives) {
  return couleurPrincipale(primitives) !== null;
}

const memoire = new Map();
/**
 * Primitives du bloc avec la couleur de base remplacée par `couleur` ('#rrggbb'). Chaque couleur de base garde son écart
 * de clarté par rapport à la plus fréquente (le jaune principal). cle : pour garder le résultat en mémoire (clé du bloc).
 */
export function primitivesRecolorees(primitives, couleur, cle = null) {
  const cible = versTsl(couleur);
  const principale = couleurPrincipale(primitives);
  if (!cible || !principale) return primitives;
  const k = cle ? `${cle}|${couleur}` : null;
  if (k && memoire.has(k)) return memoire.get(k);
  const lRef = versTsl(principale).l;
  const nouvelle = (hex) => depuisTsl({ h: cible.h, s: cible.s, l: Math.min(0.95, Math.max(0.05, cible.l + (versTsl(hex).l - lRef))) });
  const res = primitives.map((p) => (memeFamille(p.k, principale) ? { ...p, k: nouvelle(p.k) } : p));
  if (k) { if (memoire.size > 200) memoire.clear(); memoire.set(k, res); }
  return res;
}
