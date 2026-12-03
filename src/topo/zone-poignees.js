// Poignées d'une zone (polygone fermé) pour la modifier en glissant (demande n° 61, Calage › Nettoyer › zone à garder) :
// un carré à chaque sommet (glisser = déplacer le sommet) et un rond au milieu de chaque côté (glisser = un sommet de plus).
// zone : [[x, y], …] (coordonnées du plan, unité du plan) ; tolerance : même unité.

/** Poignée sous le point (x, y) : { genre: 'sommet' | 'milieu', i } (sommet d'abord), ou null. */
export function poigneeDeZone(zone, x, y, tolerance) {
  if (!zone?.length) return null;
  let meilleure = null;
  let dMin = tolerance;
  zone.forEach(([sx, sy], i) => {
    const d = Math.hypot(x - sx, y - sy);
    if (d <= dMin) {
      dMin = d;
      meilleure = { genre: 'sommet', i };
    }
  });
  if (meilleure) return meilleure;
  zone.forEach(([ax, ay], i) => {
    const [bx, by] = zone[(i + 1) % zone.length];
    const d = Math.hypot(x - (ax + bx) / 2, y - (ay + by) / 2);
    if (d <= dMin) {
      dMin = d;
      meilleure = { genre: 'milieu', i };
    }
  });
  return meilleure;
}

/**
 * Zone avec la poignée amenée en (x, y) : un sommet déplacé, ou un sommet ajouté entre i et i + 1.
 * Renvoie une nouvelle zone (celle d'avant n'est pas modifiée).
 */
export function zoneAvecPoignee(zone, poignee, x, y) {
  const copie = zone.map((p) => [...p]);
  if (poignee.genre === 'sommet') copie[poignee.i] = [x, y];
  else copie.splice(poignee.i + 1, 0, [x, y]);
  return copie;
}

/** Milieux des côtés de la zone (pour dessiner les ronds) : [[x, y], …]. */
export function milieuxDeZone(zone) {
  return zone.map(([ax, ay], i) => {
    const [bx, by] = zone[(i + 1) % zone.length];
    return [(ax + bx) / 2, (ay + by) / 2];
  });
}
