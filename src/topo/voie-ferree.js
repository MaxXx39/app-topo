// Ligne « Voie ferrée » de Plans de chantier (0.442.0, demande n° 118) : on dessine l'axe de la voie, l'appli dessine
// les deux rails, les traverses et le ballast, en 2D et en 3D. Mesures de la voie normale validées par l'utilisateur
// le 07.12 (texte v30 de l'Atelier). Toutes les longueurs en mètres.

export const VOIE_NORMALE = {
  ecartement: 1.435, // entre les faces intérieures des champignons des deux rails
  railHauteur: 0.172, // rail 60 E2 (UIC 60)
  railChampignon: 0.072, // largeur du champignon (le dessus du rail)
  railPatin: 0.15, // largeur du patin (le pied du rail)
  traverseLongueur: 2.6, // traverse béton, en travers de la voie
  traverseLargeur: 0.3, // le long de la voie
  traverseEntraxe: 0.6, // d'axe en axe
  ballastSousTraverse: 0.3, // épaisseur du ballast sous les traverses
  banquette: 0.5, // ballast plat après le bout des traverses, de chaque côté
  talus: 1.5, // talus 3/2 : 1,5 m à plat pour 1 m de haut
};

// Épaisseur d'une traverse béton : pas dans les mesures validées, valeur de dessin (indicative) pour la 3D seulement.
export const TRAVERSE_EPAISSEUR = 0.2;

/**
 * Profil en travers de la voie (distances depuis l'axe, m) :
 *  - rail : distance de l'axe d'un rail (milieu du champignon) ;
 *  - traverse : demi-longueur d'une traverse ;
 *  - crete : demi-largeur du dessus du ballast (traverse + banquette) ;
 *  - pied : demi-largeur du pied du ballast (crête + talus × épaisseur).
 */
export function profilVoie(v = VOIE_NORMALE) {
  const traverse = v.traverseLongueur / 2;
  const crete = traverse + v.banquette;
  return {
    rail: (v.ecartement + v.railChampignon) / 2,
    traverse,
    crete,
    pied: crete + v.talus * v.ballastSousTraverse,
  };
}

/** Largeur totale de la voie vue de dessus (pied du ballast d'un côté à l'autre), m : 4,50 m en voie normale. */
export const largeurVoie = (v = VOIE_NORMALE) => 2 * profilVoie(v).pied;
