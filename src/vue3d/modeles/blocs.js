// Modèle 3D d'un bloc de Plans de chantier (0.381.0) : le modèle dessiné s'il existe (engins.js, autres modèles par famille),
// sinon le modèle provisoire tiré du dessin 2D (depuis-2d.js). Repère : x = x du symbole, y = hauteur, z = −y du symbole.
import { MODELES_3D } from './engins.js';
import { modeleDepuis2D } from './depuis-2d.js';
import { couleurPrincipale, primitivesRecolorees } from '../../topo/couleur-bloc.js';

/** Familles de modèles ajoutées par d'autres fichiers : [(entree) → fabrique ou null]. */
export const FAMILLES_3D = [];

/**
 * { objet: THREE.Group, provisoire: bool } pour une entrée de bibliothèque (ou un objet posé) : { cle, nom, categorie,
 * symbole } ; couleur : couleur de base voulue (sinon celle du modèle).
 */
export function modele3DBloc(entree, { couleur } = {}) {
  const def = MODELES_3D[entree.cle];
  // 0.381.0 : couleurs du bloc 2D pour les camions, voitures, Manuscop, raboteuses… ; jaune Perrin pour les autres engins
  if (def) return { objet: def.creer({ couleur: couleur || def.couleurDefaut || (def.couleurDu2D ? couleurPrincipale(entree.symbole?.primitives) : undefined) || undefined, pose: entree.pose ?? entree }), provisoire: false };
  for (const famille of FAMILLES_3D) {
    const f = famille(entree);
    if (f) return { objet: f({ couleur: couleur || couleurPrincipale(entree.symbole?.primitives) || undefined }), provisoire: false };
  }
  const prims = couleur ? primitivesRecolorees(entree.symbole?.primitives ?? [], couleur) : entree.symbole?.primitives;
  return { objet: modeleDepuis2D(prims, 1.2), provisoire: true };
}
