// Fenêtres d'outil du plan (0.371.0 : Coupe, 3D) : même comportement partout (décision « harmoniser toujours » du 30.11).
//  - Site PC, Topo Bureau, Topo Tablette : fenêtre flottante, déplacée par sa barre de titre (souris ou doigt), taille réglée
//    par le coin ; place et taille gardées sur l'appareil (localStorage, clé donnée).
//  - Tablette Android, téléphone, écran étroit : plein écran (réglages en tiroir, géré par chaque fenêtre).
import { estDansAppliAndroid } from '../android/pont.js';
import { enPaysage } from './orientation.js';

/** Vrai si une fenêtre d'outil s'ouvre en plein écran (tablette Android, téléphone, écran de moins de 900 px). */
export function fenetreEnPleinEcran() {
  // 0.540.0 (n° 206) : tablette de terrain tenue en portrait = plein écran ; en paysage = fenêtre flottante.
  return (estDansAppliAndroid() && !window.AppliAndroid?.estBureau && !enPaysage()) || !window.matchMedia('(min-width: 900px)').matches;
}

function lire(cle) {
  try {
    return JSON.parse(localStorage.getItem(cle) ?? 'null');
  } catch {
    return null;
  }
}

function ecrire(cle, valeur) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    // rien : la fenêtre reprendra sa place de départ
  }
}

/**
 * Rend la fenêtre (dialog.flottante) déplaçable par "selecteurBarre" et retient sa place et sa taille sous "cle".
 * actif() : faux quand il ne faut ni déplacer ni retenir (fenêtre réduite…).
 */
export function installerFenetreFlottante(fenetre, { cle, selecteurBarre, actif = () => true }) {
  const position = lire(cle);
  if (position) Object.assign(fenetre.style, { left: `${position.x}px`, top: `${position.y}px`, width: `${position.l}px`, height: `${position.h}px` });
  const memoriser = () => {
    if (!fenetre.open || !actif()) return;
    const r = fenetre.getBoundingClientRect();
    if (r.width > 0) ecrire(cle, { x: Math.round(r.left), y: Math.round(r.top), l: Math.round(r.width), h: Math.round(r.height) });
  };
  let prise = null;
  fenetre.addEventListener('pointerdown', (evenement) => {
    const barre = evenement.target.closest(selecteurBarre);
    if (!barre || evenement.target.closest('button, select, input') || !actif()) return;
    const r = fenetre.getBoundingClientRect();
    prise = { id: evenement.pointerId, dx: evenement.clientX - r.left, dy: evenement.clientY - r.top };
    barre.setPointerCapture(evenement.pointerId);
  });
  fenetre.addEventListener('pointermove', (evenement) => {
    if (!prise || evenement.pointerId !== prise.id) return;
    const x = Math.min(window.innerWidth - 80, Math.max(0, evenement.clientX - prise.dx));
    const y = Math.min(window.innerHeight - 40, Math.max(0, evenement.clientY - prise.dy));
    Object.assign(fenetre.style, { left: `${x}px`, top: `${y}px` });
  });
  const lacher = (evenement) => {
    if (prise && evenement.pointerId === prise.id) {
      prise = null;
      memoriser();
    }
  };
  fenetre.addEventListener('pointerup', lacher);
  fenetre.addEventListener('pointercancel', lacher);
  // Taille réglée par le coin (CSS resize) : gardée pour la prochaine ouverture.
  new ResizeObserver(() => memoriser()).observe(fenetre);
}
