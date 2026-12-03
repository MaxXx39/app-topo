// 0.409.0 (demande n° 58, Essai 10) : multiplicateur des textes d'un cadre de détail de Plans de chantier.
// On le tape (× 1,5) ou on le monte / descend avec les flèches, par pas de 0,25, entre × 0,25 et × 8.

export const FACTEUR_TEXTE_MIN = 0.25;
export const FACTEUR_TEXTE_MAX = 8;
export const PAS_FACTEUR_TEXTE = 0.25;

/** Facteur tapé (« 1,5 », « x2 », « ×0.75 ») → nombre borné ; null s'il est illisible. */
export function lireFacteurTexte(texte) {
  const n = Number(String(texte ?? '').trim().replace(/^[x×*]\s*/i, '').replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(FACTEUR_TEXTE_MAX, Math.max(FACTEUR_TEXTE_MIN, n));
}

/** Facteur après une flèche (sens +1 = monter, −1 = descendre), sur la grille des pas de 0,25. */
export function pasFacteurTexte(facteur, sens) {
  const f = Number(facteur) || 1;
  const grille = sens > 0 ? Math.floor(f / PAS_FACTEUR_TEXTE + 1e-9) + 1 : Math.ceil(f / PAS_FACTEUR_TEXTE - 1e-9) - 1;
  return Math.min(FACTEUR_TEXTE_MAX, Math.max(FACTEUR_TEXTE_MIN, grille * PAS_FACTEUR_TEXTE));
}
