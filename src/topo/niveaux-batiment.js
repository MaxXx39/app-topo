// Zone « Bâtiment » de Plans de chantier (0.386.0, demande du 02.12) : deux façons de donner sa hauteur.
//  - 'z' (comme avant) : Z bas et Z haut tapés (m, altitude MN95).
//  - 'surface' : posé sur la surface de référence + une hauteur (m) depuis la surface. Le bas = l'altitude la plus basse
//    de la surface sous les angles de la zone (le bâtiment ne flotte jamais) ; le haut = bas + hauteur (toit plat).

/** Mode de hauteur d'une zone bâtiment : 'surface' ou 'z'. */
export const modeHauteurBatiment = (o) => (o?.hauteurMode === 'surface' ? 'surface' : 'z');

const nombre = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));

/**
 * Niveaux d'une zone « Bâtiment » : { zBas, zHaut } (m) ou null s'il manque quelque chose (pas un bâtiment, Z ou hauteur
 * vides, aucune altitude de surface sous la zone). sol(est, nord) = altitude de la surface de référence (m) ou null.
 */
export function niveauxBatiment(o, sol = null) {
  if (o?.type !== 'zone' || o.categorie !== 'batiment' || (o.points?.length ?? 0) < 3) return null;
  if (modeHauteurBatiment(o) === 'surface') {
    const h = nombre(o.hauteurBat);
    if (h == null || h <= 0 || !sol) return null;
    const alt = o.points.map(([e, n]) => sol(e, n)).filter((z) => Number.isFinite(z));
    if (!alt.length) return null;
    const zBas = Math.min(...alt);
    return { zBas, zHaut: zBas + h };
  }
  const zBas = nombre(o.zBas);
  const zHaut = nombre(o.zHaut);
  return zBas != null && zHaut != null && zHaut > zBas ? { zBas, zHaut } : null;
}
