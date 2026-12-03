// Fenêtre « Exporter » des applis (0.404.0, demande n° 39, étape 2 ; décision d20 : « une seule fenêtre Exporter partout,
// aussi depuis les applis, déjà réglée sur ce qu'on regarde »). C'est la page Projet › Exporter (module.js) dans une
// fenêtre : format, « Quoi ? » par catégories, réglages, puis Exporter. Elle s'ouvre avec le format et les cases de
// l'appli (rien n'est retenu) et les éléments propres à l'appli (vue 3D, mesure rapide, plan de chantier ouvert…).
import { creerModuleExport } from './module.js';
import { bulle } from '../aide/bulles.js';

/**
 * Ouvre la fenêtre par-dessus tout (aussi par-dessus une appli plein écran). actions : celles de la page Exporter
 * (main.js) ; projet : le projet ouvert ; reglage : { format, ids, extras, boutonsEnPlus } (voir module.js).
 * Renvoie la fenêtre (dialog), retirée de la page quand elle se ferme.
 */
export function ouvrirFenetreExporter(actions, projet, reglage = {}) {
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-exporter';
  fenetre.setAttribute('aria-label', 'Exporter');
  fenetre.innerHTML = `
    <div class="barre-exporter">
      <strong>Exporter</strong> ${bulle('exporterProjet')}
      <span class="espace"></span>
      <button type="button" class="bouton-barre" data-fermer-exporter aria-label="Fermer" title="Fermer">✕</button>
    </div>
    <div class="corps-exporter"></div>`;
  document.body.append(fenetre);
  creerModuleExport(fenetre.querySelector('.corps-exporter'), actions, { format: null, ids: [], extras: {}, boutonsEnPlus: [], ...reglage }).afficher(projet);
  fenetre.addEventListener('click', (ev) => {
    if (ev.target.closest('[data-fermer-exporter]')) fenetre.close();
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  fenetre.showModal();
  return fenetre;
}
