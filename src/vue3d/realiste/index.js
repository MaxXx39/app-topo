// Modèles 3D « réalistes » des blocs de Plans de chantier (0.385.0, demande du 03.12) : un fichier par bloc dans modeles/.
// Chaque modèle : { cle (clé du symbole de la bibliothèque), machine (la vraie machine copiée, écrite sur la planche),
// vue2D ('dessus' par défaut, 'face' pour les panneaux dessinés de face), creer({ couleur }) → THREE.Group }.
// PAS ENCORE BRANCHÉ dans l'appli : à valider d'abord sur les planches (outils-dev/planches-realistes).
import pelle20t from './modeles/pelle-20t.js';

export const MODELES_REALISTES = [pelle20t];

/** Modèle réaliste d'une clé de symbole, ou null. */
export const modeleRealiste = (cle) => MODELES_REALISTES.find((m) => m.cle === cle) ?? null;
