// Fenêtre du choix des calques (Geler / Isoler) et fenêtre « Calque touché » (0.473.0, n° 141, maquette A1) : la même dans
// Lever (main.js) et dans les applis plein écran (Plans de chantier, Plateformes, Métré ; 0.476.0, n° 124 « harmoniser »).
// Ce fichier ne fait que le HTML ; les boutons portent data-action (valider-calques, annuler-calques, couleur-calque,
// isoler-calque, geler-calque, masquer-calque) et le champ « Autre… » data-couleur-libre.
import { echapper } from '../outils/echapper.js';

/** Couleurs proposées pour un calque touché. */
export const COULEURS_CALQUE_TOUCHE = ['#f2a20c', '#dc2626', '#2563eb', '#16a34a', '#111827', '#a21caf'];

/**
 * HTML de la fenêtre. mode : 'geler' | 'isoler' | 'touche' ; elements : éléments touchés ({ calqueNom, planNom }) ;
 * couleur : couleur actuelle du calque touché (mode 'touche').
 */
export function htmlFenetreCalques({ mode, elements = [], couleur = '' }) {
  if (mode === 'touche') {
    const trouve = elements[0];
    if (!trouve) {
      return `<div class="encadre-annotation fiche-point" role="dialog" aria-label="Calque touché">
      <div class="entete-encadre-annotation"><strong>Calque touché</strong><span></span>
        <button type="button" class="fermer-encadre-annotation" data-action="annuler-calques" aria-label="Fermer">×</button></div>
      <div>Touchez un trait d'un plan</div>
    </div>`;
    }
    const actuelle = String(couleur ?? '').toLowerCase();
    const pastilles = COULEURS_CALQUE_TOUCHE.map((c) => `<button type="button" class="pastille-calque${c === actuelle ? ' choisie' : ''}" data-action="couleur-calque" data-couleur="${c}" style="background:${c}" aria-label="Couleur ${c}"></button>`).join('');
    const libre = /^#[0-9a-f]{6}$/.test(actuelle) ? actuelle : '#f2a20c';
    return `<div class="encadre-annotation fiche-point fiche-calque-touche" role="dialog" aria-label="Calque ${echapper(trouve.calqueNom || 'sans nom')}">
      <div class="entete-encadre-annotation"><strong>${echapper(trouve.calqueNom || 'Calque sans nom')}</strong><span>${echapper(trouve.planNom ?? '')}</span>
        <button type="button" class="fermer-encadre-annotation" data-action="annuler-calques" aria-label="Fermer">×</button></div>
      <div class="ligne-calque-touche"><span class="libelle-calque-touche">Couleur du calque (tous ses objets)</span>${pastilles}
        <label class="bouton secondaire autre-couleur-calque">Autre…<input type="color" data-couleur-libre value="${libre}"></label></div>
      <div class="ligne-calque-touche"><button type="button" class="bouton bouton-isoler-calque" data-action="isoler-calque">Isoler</button>
        <button type="button" class="bouton secondaire" data-action="geler-calque">Geler</button>
        <button type="button" class="bouton secondaire" data-action="masquer-calque">Masquer</button></div>
    </div>`;
  }
  const n = elements.length;
  const noms = [...new Set(elements.map((e) => e.calqueNom || 'Calque sans nom'))];
  return `<div class="encadre-annotation fiche-point" role="dialog" aria-label="Choix des calques">
      <div class="entete-encadre-annotation"><strong>${mode === 'geler' ? 'Geler' : 'Isoler'}</strong><span>${n} élément${n > 1 ? 's' : ''}</span></div>
      ${n > 0 ? `<div>${noms.map(echapper).join(' · ')}</div>` : '<div>Touchez un ou plusieurs éléments du plan</div>'}
      <div class="ligne-boutons-selection"><button type="button" class="bouton" data-action="valider-calques" ${n === 0 ? 'disabled' : ''}>Valider</button>
        <button type="button" class="bouton secondaire" data-action="annuler-calques">Annuler</button></div>
    </div>`;
}

/** Message après Isoler / Geler / Masquer d'un calque touché. */
export function messageCalqueTouche(nom, action) {
  const mots = { 'isoler-calque': 'isolé', 'geler-calque': 'gelé', 'masquer-calque': 'masqué' };
  return `${nom || 'Calque sans nom'} ${mots[action]} · Plan › ↺ Tout réafficher pour le remettre`;
}
