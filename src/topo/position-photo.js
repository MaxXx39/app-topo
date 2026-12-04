// Photo placée par sa position GPS (0.416.0, demande n° 78) : degrés WGS84 de la photo → MN95 (Est, Nord, m) avec les
// formules approchées de swisstopo (~1 m, voir tuiles3d.js). Le GPS d'un téléphone est lui-même à quelques mètres près :
// bon pour placer une photo sur le plan, pas pour implanter.
import { mn95De } from './tuiles3d.js';

// Cadre large de la Suisse en MN95 (m) : hors de ce cadre, la position n'a pas de sens pour le plan.
const SUISSE = { estMin: 2480000, estMax: 2840000, nordMin: 1070000, nordMax: 1300000 };

/** { est, nord } MN95 (arrondis au mm) d'une position GPS { latitude, longitude }, ou { erreur } hors de Suisse. */
export function positionPhotoMn95(gps) {
  if (!gps) return { erreur: 'pas de position GPS dans la photo' };
  const { est, nord } = mn95De(gps.longitude, gps.latitude);
  if (!(est >= SUISSE.estMin && est <= SUISSE.estMax && nord >= SUISSE.nordMin && nord <= SUISSE.nordMax)) return { erreur: 'la position de la photo n\'est pas en Suisse' };
  return { est: Math.round(est * 1000) / 1000, nord: Math.round(nord * 1000) / 1000 };
}
