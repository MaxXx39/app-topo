// 0.539.0 (n° 203) : le type complet d'une abréviation (bibliothèque des types de Lever, donnée par main.js), pour les
// exports : familles du tableau du PDF, symboles du DXF. Sans bibliothèque donnée : les types de départ.
import { LIBELLES_CHANTIER_DEPART } from '../topo/chantier.js';

let lireTypeDuLibelle = () => null;
export function decrireTypesAvec(fonction) {
  lireTypeDuLibelle = fonction;
}
export const typeDuLibelle = (abreviation) => (abreviation ? lireTypeDuLibelle(abreviation) ?? LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === abreviation) ?? null : null);
