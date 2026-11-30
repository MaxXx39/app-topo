// Données des coupes du projet (0.368.0) : projet.coupes = [{ id, nom (A, B… sans limite), couleur, debut, fin
// ({ est, nord }, m MN95), exageration (1, 2, 5, 10), dansPdf, masques (id des surfaces / maquettes décochées, 'reseaux', 'cadastre'), points (points
// proches montrés), distancePoints (m), profondeur (m, 0 = aucune), mesures ([{ a, b }] en { distance, altitude }) }]. Sans écran ici (utilisé aussi à l'ouverture des projets).
import { nouvelIdentifiant } from '../topo/surface.js';
import { nomCoupeSuivant } from '../topo/coupe.js';

/** Distances proposées pour les points proches de la coupe (m) ; 1 m au départ (choix du 30.11). */
export const DISTANCES_POINTS = [0.5, 1, 2, 5];
export const DISTANCE_POINTS_DEPART = 1;

/** Profondeurs de vue proposées (m, 0.369.0, « à tester ») ; 0 = Aucune (au départ) ; « Libre » = valeur tapée. */
export const PROFONDEURS = [1, 2, 5, 10];

/** Couleurs des coupes, dans l'ordre de création (la même sur le plan et dans la fenêtre). */
export const COULEURS_COUPES = ['#f97316', '#0ea5e9', '#16a34a', '#db2777', '#7c3aed', '#ca8a04', '#0d9488', '#dc2626'];

/** Nouvelle coupe ajoutée au projet (nom et couleur libres suivants). Sa position se trace ensuite sur le plan. */
export function nouvelleCoupe(projet) {
  const nom = nomCoupeSuivant(projet.coupes.map((c) => c.nom));
  const prises = new Set(projet.coupes.map((c) => c.couleur));
  const couleur = COULEURS_COUPES.find((c) => !prises.has(c)) ?? COULEURS_COUPES[projet.coupes.length % COULEURS_COUPES.length];
  const nouvelle = { id: nouvelIdentifiant(), nom, couleur, debut: null, fin: null, exageration: 1, dansPdf: false, masques: [], points: true, distancePoints: DISTANCE_POINTS_DEPART, profondeur: 0, mesures: [] };
  projet.coupes.push(nouvelle);
  return nouvelle;
}

/**
 * Complète les coupes d'un ancien projet (avant 0.368.0 : A et B sans couleur ni réglages). Ne change ni leur nom,
 * ni leur position. Renvoie vrai si quelque chose a été ajouté.
 */
export function completerCoupes(projet) {
  let change = false;
  for (const [i, coupe] of (projet.coupes ?? []).entries()) {
    if (!coupe.couleur) {
      coupe.couleur = COULEURS_COUPES[i % COULEURS_COUPES.length];
      change = true;
    }
    if (!Array.isArray(coupe.masques)) {
      coupe.masques = [];
      change = true;
    }
    if (typeof coupe.points !== 'boolean') {
      coupe.points = true;
      change = true;
    }
    if (!(coupe.profondeur >= 0)) {
      coupe.profondeur = 0;
      change = true;
    }
    if (!Array.isArray(coupe.mesures)) {
      coupe.mesures = [];
      change = true;
    }
    if (!DISTANCES_POINTS.includes(coupe.distancePoints)) {
      coupe.distancePoints = DISTANCE_POINTS_DEPART;
      change = true;
    }
  }
  return change;
}

