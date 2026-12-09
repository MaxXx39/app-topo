// 0.484.0 (n° 156, réponse A « souris seulement ») : vrai sur un PC à la souris (Topo Web hors tablette, Topo Bureau) :
// les applis de terrain y prennent les accroches et l'Ortho de Plans de chantier ; les tablettes (Topo Android,
// Topo Tablette Windows) gardent leurs accroches au doigt.
import { estDansAppliAndroid, estDansAppliBureau } from '../android/pont.js';

export function estSourisPc() {
  return (!estDansAppliAndroid() || estDansAppliBureau()) && typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
}
