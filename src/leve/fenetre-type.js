// Fenêtre « Type du point » / « Type de la ligne » de Lever (0.487.0, demande n° 157) : sur les tablettes, la rangée
// des types (Libre, Chambre, Grille… ou TN, RG…) est retirée du haut de l'écran ; le type est une case du bandeau
// (entre l'ID point et Enreg.). Toucher la case ouvre cette fenêtre : grands boutons avec le symbole de chaque type.
// Les boutons de la fenêtre touchent les vrais boutons de la rangée (cachée), donc le choix fait exactement la même
// chose qu'avant. 0.488.0 (n° 158) : levé chantier, une ligne par catégorie de la bibliothèque.
import { echapper } from '../outils/echapper.js';
import { aAcces } from '../reglages/reglages.js';
import { CATEGORIES_CHANTIER } from '../topo/chantier.js';

/** Vrais boutons des types dans l'écran de Lever (rangée du Levé chantier ou libellés des autres levés). */
export function boutonsTypes(conteneur) {
  const chantier = [...conteneur.querySelectorAll('.chantier-leve .chip-chantier[data-champ-chantier="libelle"]')];
  if (chantier.length) return { liste: chantier, chantier: true };
  return { liste: [...conteneur.querySelectorAll('.libelles-terrain .puce-libelle')], chantier: false };
}

/** Le bouton « ⚙ » de la bibliothèque, seulement s'il est permis dans le mode de l'appli. */
function boutonBibliotheque(conteneur) {
  const bouton = conteneur.querySelector('.chantier-leve .bouton-crayon-libelles, .libelles-terrain .bouton-crayon-libelles');
  if (!bouton) return null;
  if (bouton.classList.contains('seulement-expert') && !aAcces('expert')) return null;
  if (bouton.classList.contains('seulement-intermediaire') && !aAcces('intermediaire')) return null;
  return bouton;
}

/** Ouvre la fenêtre ; titre = « Type du point » ou « Type de la ligne ». */
export function ouvrirFenetreType(conteneur, titre) {
  const { liste, chantier } = boutonsTypes(conteneur);
  if (!liste.length) return;
  const bibliotheque = boutonBibliotheque(conteneur);
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-type-leve';
  const contenu = (bouton) => {
    const symbole = bouton.querySelector('.symbole-libelle')?.outerHTML ?? '';
    // Levé chantier : le nom entier (title) ; autres levés : abréviation + sens.
    if (chantier) return `${symbole}<span>${echapper(bouton.getAttribute('title') || bouton.textContent.trim())}</span>`;
    const court = bouton.querySelector('strong')?.textContent.trim() ?? '';
    const sens = bouton.querySelector('strong + span')?.textContent.trim() ?? '';
    return `${symbole}<span>${echapper(court)}${sens ? `<small>${echapper(sens)}</small>` : ''}</span>`;
  };
  const boutonType = (b, i) => `<button type="button" class="${b.classList.contains('actif') ? 'actif' : ''}" data-type="${i}" aria-pressed="${b.classList.contains('actif')}">${contenu(b)}</button>`;
  // 0.488.0 (n° 158, réponse du 09.12) : levé chantier = une ligne par catégorie (Terrain, Canalisations…), tout visible d'un coup.
  const lignesParCategorie = () => `<div class="categories-type-leve">${CATEGORIES_CHANTIER.map(([cle, nom]) => {
    const boutons = liste.map((b, i) => [b, i]).filter(([b]) => (b.dataset.categorie || 'divers') === cle);
    if (!boutons.length) return '';
    return `<div class="categorie-type-leve"><span class="nom-categorie-type">${echapper(nom)}</span><div class="types-categorie">${boutons.map(([b, i]) => boutonType(b, i)).join('')}</div></div>`;
  }).join('')}</div>`;
  fenetre.innerHTML = `
    <div class="titre-type-leve"><h2>${echapper(titre)}</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
    ${chantier ? lignesParCategorie() : `<div class="grille-type-leve">${liste.map(boutonType).join('')}</div>`}
    ${bibliotheque ? '<div class="pied-type-leve"><button type="button" class="bouton-secondaire" data-bibliotheque>⚙ Modifier les types (bibliothèque)</button></div>' : ''}`;
  fenetre.addEventListener('click', (evenement) => {
    if (evenement.target === fenetre) {
      fenetre.close();
      return;
    }
    const bouton = evenement.target.closest('button');
    if (!bouton) return;
    fenetre.close();
    if (bouton.dataset.type != null) liste[Number(bouton.dataset.type)]?.click();
    else if ('bibliotheque' in bouton.dataset) bibliotheque?.click();
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
}
