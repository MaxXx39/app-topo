// Altitude d'un objet par rapport au terrain de référence (0.368.0, règle de l'utilisateur du 30.11, coupes et 3D) :
// un objet dont le Z est proche du terrain (à 50 m au plus, plus ou moins) est dessiné à son vrai Z ;
// un objet à Z = 0 (ou sans Z), ou loin du terrain, est posé sur la surface de référence.
// Unités : m.

/** Écart au terrain (m) au-delà duquel le Z d'un objet n'est plus cru : il est posé sur la surface. */
export const ECART_MAX_TERRAIN = 50;

/**
 * Altitude à utiliser pour dessiner un objet.
 * - z : altitude de l'objet (m), null / 0 si inconnue
 * - zReference : altitude de la surface de référence à cet endroit (m), null hors surface ou sans surface
 * Renvoie { altitude, posee } : posee = vrai si l'objet est posé sur la surface (son Z n'est pas utilisé) ;
 * altitude null si l'objet n'a ni Z utilisable ni surface sous lui.
 */
export function altitudeAUtiliser(z, zReference, ecartMax = ECART_MAX_TERRAIN) {
  const aUnZ = Number.isFinite(z) && z !== 0;
  const aUneReference = Number.isFinite(zReference);
  if (aUnZ && (!aUneReference || Math.abs(z - zReference) <= ecartMax)) return { altitude: z, posee: false };
  if (aUneReference) return { altitude: zReference, posee: true };
  return { altitude: Number.isFinite(z) ? z : null, posee: false };
}
