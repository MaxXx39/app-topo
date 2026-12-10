// Photo vers le Nord (0.517.0, demande n° 185, tous les modes) : avant la photo d'une chambre, une fenêtre montre
// où regarde la tablette sur une réglette de boussole (zone verte = Nord ± 15°). Le bouton de la photo est gris tant
// que la tablette ne regarde pas vers le Nord, vert quand c'est bon ; l'appareil photo s'ouvre ensuite.
// Boussole qui saute (métal proche) : la photo se prend quand même, avec « Boussole peu sûre » gardé avec la photo.
// Sans boussole (PC, certaines tablettes) : « Je suis face au Nord » (gardé « sans boussole »).
// Les autres photos restent libres : « Autre photo (pas vers le Nord) ».
import { capDeLaCamera, ecartAuNord, versLeNord, texteEcart, boussoleSure, TOLERANCE_NORD } from '../topo/cap-photo.js';

/** La réglette : de l'Ouest (−90°) à l'Est (+90°), le Nord au milieu ; zone verte ± tolérance ; repère = où on regarde. */
function svgReglette(cap, tolerance) {
  const L = 300, x = (ecart) => 150 + (Math.max(-90, Math.min(90, ecart)) / 90) * 140;
  const graduations = [-90, -60, -30, 0, 30, 60, 90].map((e) => `<line x1="${x(e)}" x2="${x(e)}" y1="26" y2="${e % 90 === 0 ? 44 : 38}" />`).join('');
  const repere = cap == null ? '' : `<path class="repere-nord ${versLeNord(cap, tolerance) ? 'ok' : ''}" d="M${x(ecartAuNord(cap))} 24 l-9 -16 h18 z" />`;
  return `<svg class="reglette-nord" viewBox="0 0 ${L} 62" role="img" aria-label="Boussole : ${cap == null ? 'pas de lecture' : texteEcart(cap, tolerance)}">
      <rect class="zone-nord" x="${x(-tolerance)}" y="26" width="${x(tolerance) - x(-tolerance)}" height="18" rx="3" />
      <g class="traits-nord">${graduations}<line x1="10" x2="290" y1="44" y2="44" /></g>
      <text x="10" y="58" text-anchor="middle">O</text><text x="150" y="58" text-anchor="middle" class="lettre-nord">N</text><text x="290" y="58" text-anchor="middle">E</text>
      ${repere}
    </svg>`;
}

/**
 * Ouvre la fenêtre. prendre({ nord, cap, boussole }) est appelé au toucher du bouton (dans le geste : l'appareil photo
 * peut s'ouvrir tout de suite) : nord = photo vers le Nord ; cap (° ou null) ; boussole = 'ok', 'peu-sure' ou 'absente'.
 * tolerance : écart permis (°). Renvoie { fermer }.
 */
export function ouvrirPhotoNord({ prendre, tolerance = TOLERANCE_NORD }) {
  document.querySelector('dialog.fenetre-photo-nord')?.remove();
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-photo-nord';
  let cap = null;
  let recents = []; // [{ cap, t }] de la dernière seconde
  let absente = false;
  const etat = () => (cap == null ? 'absente' : boussoleSure(recents.map((r) => r.cap)) ? 'ok' : 'peu-sure');
  const dessiner = () => {
    const bon = versLeNord(cap, tolerance);
    const sure = etat() === 'ok';
    let message;
    if (cap == null) message = absente ? 'Pas de boussole sur cet appareil' : 'Lecture de la boussole…';
    else if (bon) message = 'Vers le Nord : photo possible';
    else message = `Tourne la tablette vers le Nord : ${texteEcart(cap, tolerance)}`;
    fenetre.innerHTML = `
      <h2>Photo vers le Nord</h2>
      ${svgReglette(cap, tolerance)}
      <p class="message-nord ${bon ? 'ok' : ''}" role="status">${message}</p>
      ${cap != null && !sure ? '<p class="avertissement-nord">⚠ Boussole peu sûre (métal proche ?) : la photo sera notée « boussole peu sûre »</p>' : ''}
      <div class="boutons-photo-nord">
        ${cap == null && absente
          ? '<button type="button" class="bouton bouton-nord ok" data-action="sans-boussole">Je suis face au Nord : photo</button>'
          : `<button type="button" class="bouton bouton-nord ${bon ? 'ok' : ''}" data-action="nord" ${bon ? '' : 'aria-disabled="true"'}>Photo vers le Nord</button>`}
        <button type="button" class="bouton-secondaire" data-action="libre">Autre photo (pas vers le Nord)</button>
        <button type="button" class="bouton-secondaire" data-action="fermer">Fermer</button>
      </div>`;
  };
  const recevoir = (evenement) => {
    // Seule une vraie boussole compte (cap absolu) ; iPhone / iPad : cap donné directement (tablette à plat).
    let lu = null;
    if (typeof evenement.webkitCompassHeading === 'number') lu = evenement.webkitCompassHeading;
    else if (evenement.absolute || evenement.type === 'deviceorientationabsolute') lu = capDeLaCamera(evenement);
    if (lu == null) return;
    cap = lu;
    const t = Date.now();
    recents = [...recents.filter((r) => t - r.t < 1000), { cap, t }];
    dessiner();
  };
  const nomEvenement = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  window.addEventListener(nomEvenement, recevoir);
  const attente = setTimeout(() => {
    if (cap == null) {
      absente = true;
      dessiner();
    }
  }, 2000);
  const fermer = () => fenetre.close();
  fenetre.addEventListener('close', () => {
    window.removeEventListener(nomEvenement, recevoir);
    clearTimeout(attente);
    fenetre.remove();
  });
  fenetre.addEventListener('click', (evenement) => {
    const bouton = evenement.target.closest('button[data-action]');
    if (!bouton) return;
    const action = bouton.dataset.action;
    if (action === 'fermer') return fermer();
    if (action === 'nord' && !versLeNord(cap, tolerance)) {
      // Bouton gris : il reste touchable et dit pourquoi.
      const message = fenetre.querySelector('.message-nord');
      if (message) message.classList.add('refus');
      return undefined;
    }
    const infos = action === 'nord' ? { nord: true, cap: Math.round(cap * 10) / 10, boussole: etat() }
      : action === 'sans-boussole' ? { nord: true, cap: null, boussole: 'absente' }
        : { nord: false, cap: cap == null ? null : Math.round(cap * 10) / 10, boussole: etat() };
    fermer();
    prendre(infos);
    return undefined;
  });
  dessiner();
  document.body.append(fenetre);
  fenetre.showModal();
  return { fermer };
}
