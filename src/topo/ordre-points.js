// Ordre des points dans les fichiers exportés (0.535.0, n° 201, R11) : un point inséré dans une ligne après coup
// (« Point entre 2 points », L-BORD-1-2a) est rangé à sa place dans la ligne, juste après le point d'avant, et non à
// la fin du fichier comme dans l'ordre du levé. Les autres points gardent l'ordre du levé.

/**
 * points : points dans l'ordre du levé ; lignes : [{ noms: [nom, …] }] dans l'ordre du tracé.
 * Un point de ligne levé APRÈS le point qui le suit dans la ligne est un point inséré : il est déplacé juste après le
 * point qui le précède dans la ligne. Renvoie une nouvelle liste (mêmes objets points).
 */
export function ordonnerSelonLignes(points, lignes = []) {
  const ordre = [...points];
  const place = () => new Map(ordre.map((p, i) => [p.nom, i]));
  for (const ligne of lignes) {
    const noms = ligne?.noms ?? [];
    for (let k = 1; k < noms.length - 1; k += 1) {
      const indices = place();
      const [avant, ici, apres] = [indices.get(noms[k - 1]), indices.get(noms[k]), indices.get(noms[k + 1])];
      if (avant == null || ici == null || apres == null || ici < apres) continue;
      const [point] = ordre.splice(ici, 1);
      ordre.splice(place().get(noms[k - 1]) + 1, 0, point);
    }
  }
  return ordre;
}
