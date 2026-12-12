// 0.540.0 (n° 206) : la mise en page suit la forme de l'écran, pas l'appareil.
//  - Topo Android ou Topo Tablette Windows tenu en paysage (plus large que haut) : mise en page « paysage » (celle de la
//    tablette Windows d'avant : panneau à gauche, plan à droite) ; tenu en portrait : celle d'Android (plan en haut).
//  - Topo Bureau et Topo Web (navigateur) : inchangés (sans cette marque, comme avant).
// La marque sur la page reste « appli-windows » (nom historique des règles de style).
import { estDansAppliAndroid, estDansAppliBureau } from '../android/pont.js';

/** Vrai si l'écran doit prendre la mise en page « paysage ». Un téléphone en paysage (moins de 500 px de haut) reste en portrait. */
export function paysageVoulu(largeur = window.innerWidth, hauteur = window.innerHeight) {
  if (!estDansAppliAndroid() || estDansAppliBureau()) return false;
  return largeur > hauteur && hauteur >= 500;
}

/** Vrai si la page a la mise en page « paysage » en ce moment. */
export function enPaysage() {
  return typeof document !== 'undefined' && document.body.classList.contains('appli-windows');
}

/** Pose la marque et la tient à jour quand on tourne l'appareil ; `quandChange` est appelé après chaque changement. */
export function suivreOrientation(quandChange = () => {}) {
  document.body.classList.toggle('appli-windows', paysageVoulu()); // au départ : sans rappel (la page n'est pas encore prête)
  const appliquer = () => {
    const voulu = paysageVoulu();
    if (voulu === enPaysage()) return;
    document.body.classList.toggle('appli-windows', voulu);
    quandChange(voulu);
  };
  window.addEventListener('resize', appliquer);
  window.matchMedia?.('(orientation: landscape)').addEventListener?.('change', appliquer);
}
