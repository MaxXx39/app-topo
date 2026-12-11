// Photo vers le Nord (0.517.0, demande n° 185, tous les modes) : vers où regarde l'appareil photo de la tablette,
// d'après sa boussole (événement « deviceorientationabsolute » : alpha, beta, gamma en degrés).
// C'est le nord magnétique (environ 3° d'écart avec le nord du plan en Suisse) : une aide, pas une mesure.
// Tolérance de départ ± 15° (réponse du 10.12 : à essayer sur le terrain).

/** Écart permis autour du Nord (°). */
export const TOLERANCE_NORD = 15;

const rad = (d) => (d * Math.PI) / 180;

/**
 * Cap (°, 0 = nord, 90 = est, sens horaire) de la direction où regarde la caméra arrière, quelle que soit la façon de
 * tenir la tablette (debout, penchée, à plat). alpha, beta, gamma : angles de l'événement d'orientation (repère de la
 * Terre : X est, Y nord, Z haut ; rotations Z, X, Y). La caméra regarde à l'opposé de l'écran (axe −Z de la tablette).
 * Tablette à plat (caméra vers le sol) : pas de direction, on prend alors le haut de la tablette. null si un angle manque.
 */
export function capDeLaCamera({ alpha, beta, gamma } = {}) {
  if (![alpha, beta, gamma].every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
  const a = rad(alpha), b = rad(beta), g = rad(gamma);
  const sA = Math.sin(a), cA = Math.cos(a), sB = Math.sin(b), cB = Math.cos(b), sG = Math.sin(g), cG = Math.cos(g);
  // Axe Z de la tablette (sortant de l'écran) dans le repère de la Terre ; la caméra regarde dans l'autre sens.
  let est = -(cG * sA * sB + cA * sG);
  let nord = -(sA * sG - cA * cG * sB);
  if (Math.hypot(est, nord) < 0.35) {
    // Presque à plat : direction du haut de la tablette (axe Y).
    est = -cB * sA;
    nord = cA * cB;
  }
  if (Math.hypot(est, nord) < 1e-6) return null;
  return ((Math.atan2(est, nord) * 180) / Math.PI + 360) % 360;
}

/** Écart au Nord (°) : de −180 à 180 ; positif = la caméra regarde trop à l'est, négatif = trop à l'ouest. */
export function ecartAuNord(cap) {
  return ((((cap % 360) + 540) % 360) - 180);
}

/** Vrai si la caméra regarde vers le Nord, à la tolérance près. */
export function versLeNord(cap, tolerance = TOLERANCE_NORD) {
  return cap != null && Math.abs(ecartAuNord(cap)) <= tolerance;
}

/** « 32° trop à l'Est », « 8° trop à l'Ouest », « vers le Nord ». */
export function texteEcart(cap, tolerance = TOLERANCE_NORD) {
  const e = Math.round(ecartAuNord(cap));
  if (Math.abs(ecartAuNord(cap)) <= tolerance) return 'vers le Nord';
  return `${Math.abs(e)}° trop à l'${e > 0 ? 'Est' : 'Ouest'}`;
}

/**
 * La boussole est-elle sûre ? caps : les derniers caps lus (°, environ 1 seconde). Peu sûre s'il y en a moins de 3 ou
 * s'ils s'écartent de plus de 10° entre eux (aiguille qui saute, métal proche).
 */
export function boussoleSure(caps, ecartMax = 10) {
  if (!Array.isArray(caps) || caps.length < 3) return false;
  const ecarts = caps.map((c) => ecartAuNord(c - caps[0]));
  return Math.max(...ecarts) - Math.min(...ecarts) <= ecartMax;
}

/**
 * 0.519.0 (n° 186) : cap (°) de la direction du HAUT de la tablette (son axe Y), pour tourner le schéma d'une chambre
 * comme la tablette qu'on tient à plat ou penchée devant soi. Tablette debout (écran face à soi) : le haut pointe vers
 * le ciel, on prend alors la direction où regarde le dos de la tablette. null si un angle manque.
 */
export function capDuHaut({ alpha, beta, gamma } = {}) {
  if (![alpha, beta, gamma].every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
  const a = rad(alpha), b = rad(beta);
  const est = -Math.cos(b) * Math.sin(a), nord = Math.cos(a) * Math.cos(b);
  if (Math.hypot(est, nord) < 0.35) return capDeLaCamera({ alpha, beta, gamma });
  return ((Math.atan2(est, nord) * 180) / Math.PI + 360) % 360;
}
