// Couleurs de départ des engins réalistes : celles du fichier entreprise (0.406.0 : rien de propre à une entreprise dans
// le code ; sans fichier, l'appli est neutre, les engins sont gris). Lues à chaque fabrication d'un modèle.
import { couleursEntreprise } from '../../topo/entreprise.js';

/** Couleur de base des engins (pelles, compacteurs, grues…). */
export const couleurEngins = () => couleursEntreprise().engins;
/** Jaune et orange des camions (cabine, benne). */
export const jauneCamion = () => couleursEntreprise().jaune;
export const orangeCamion = () => couleursEntreprise().orange;
