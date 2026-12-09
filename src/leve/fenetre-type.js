// Fenêtre « Type du point » / « Type de la ligne » de Lever (0.487.0, demande n° 157) : sur les tablettes, la rangée
// des types (Libre, Chambre, Grille… ou TN, RG…) est retirée du haut de l'écran ; le type est une case du bandeau
// (entre l'ID point et Enreg.). Toucher la case ouvre cette fenêtre : grands boutons avec le symbole de chaque type.
// Les boutons de la fenêtre touchent les vrais boutons de la rangée (cachée), donc le choix fait exactement la même
// chose qu'avant. 0.488.0 (n° 158) : levé chantier, une ligne par catégorie de la bibliothèque.
import { echapper } from '../outils/echapper.js';
import { aAcces } from '../reglages/reglages.js';
import { CATEGORIES_CHANTIER, CASES_NOUVEAU_TYPE, abreviationDuNom } from '../topo/chantier.js';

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

/**
 * Ouvre la fenêtre ; titre = « Type du point » ou « Type de la ligne ». ajouterType(saisie, pourTous) (facultatif) :
 * 0.493.0 (n° 161) : un « + » par catégorie (Expert, levé chantier) ouvre la fenêtre « Nouveau type ».
 */
export function ouvrirFenetreType(conteneur, titre, { ajouterType = null, prises = [] } = {}) {
  const { liste, chantier } = boutonsTypes(conteneur);
  if (!liste.length) return;
  const bibliotheque = boutonBibliotheque(conteneur);
  const plus = chantier && Boolean(ajouterType) && aAcces('expert');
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
    if (!boutons.length && !plus) return '';
    return `<div class="categorie-type-leve"><span class="nom-categorie-type">${echapper(nom)}</span><div class="types-categorie">${boutons.map(([b, i]) => boutonType(b, i)).join('')}</div>${plus ? `<button type="button" class="plus-type-leve" data-nouveau-type="${cle}" title="Ajouter un type dans ${echapper(nom)}" aria-label="Ajouter un type dans ${echapper(nom)}">+</button>` : ''}</div>`;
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
    else if (bouton.dataset.nouveauType) ouvrirNouveauType(bouton.dataset.nouveauType, ajouterType, prises);
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
}

/**
 * 0.493.0 (n° 161, maquette du 09.12) : fenêtre « + Nouveau type » d'une catégorie : nom, abréviation (proposée, modifiable),
 * Point ou Ligne, et ce que le levé demandera (au départ rien : comme un point normal). Deux enregistrements (Expert) :
 * « Enreg. (ce projet) » et « Enreg. pour tout le monde » (bibliothèque commune). ajouterType renvoie { erreur } si refusé.
 */
export function ouvrirNouveauType(categorie, ajouterType, prises = []) {
  const nomCategorie = CATEGORIES_CHANTIER.find(([c]) => c === categorie)?.[1] ?? '';
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-type-leve fenetre-nouveau-type'; // même allure que la fenêtre du type
  let ligne = false;
  let abreviationTouchee = false;
  fenetre.innerHTML = `
    <div class="titre-type-leve"><h2>+ Nouveau type · ${echapper(nomCategorie)}</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
    <div class="corps-nouveau-type">
      <label class="champ-nouveau-type">Nom<input type="text" data-nt="nom" autocomplete="off" placeholder="ex. Talus"></label>
      <label class="champ-nouveau-type">Abréviation<input type="text" data-nt="abreviation" autocomplete="off" autocapitalize="characters" placeholder="mise toute seule"></label>
      <div class="titre-cases-type">Se lève en</div>
      <div class="point-ligne-type" role="group" aria-label="Point ou ligne"><button type="button" class="actif" data-pl="point" aria-pressed="true">Point</button><button type="button" data-pl="ligne" aria-pressed="false">Ligne</button></div>
      <div class="titre-cases-type">Ce que le levé demande</div>
      <div class="cases-nouveau-type">${CASES_NOUVEAU_TYPE.map(([cle, t]) => `<label class="case-nouveau-type"><input type="checkbox" data-case="${cle}"><span>${echapper(t)}</span></label>`).join('')}</div>
      <p class="erreur" data-zone="erreur"></p>
      <div class="pied-nouveau-type">
        <button type="button" class="bouton" data-enreg="projet">Enreg. (ce projet)</button>
        <button type="button" class="bouton-secondaire" data-enreg="tous">Enreg. pour tout le monde</button>
      </div>
    </div>`;
  const champ = (cle) => fenetre.querySelector(`[data-nt="${cle}"]`);
  champ('nom').addEventListener('input', () => {
    if (!abreviationTouchee) champ('abreviation').value = abreviationDuNom(champ('nom').value, prises);
  });
  champ('abreviation').addEventListener('input', () => { abreviationTouchee = champ('abreviation').value.trim() !== ''; });
  fenetre.addEventListener('change', (evenement) => {
    const c = evenement.target.closest('[data-case]');
    if (c) c.closest('.case-nouveau-type').classList.toggle('actif', c.checked);
  });
  fenetre.addEventListener('click', (evenement) => {
    if (evenement.target === fenetre || evenement.target.closest('[data-fermer]')) {
      fenetre.close();
      return;
    }
    const pl = evenement.target.closest('[data-pl]');
    if (pl) {
      ligne = pl.dataset.pl === 'ligne';
      for (const b of fenetre.querySelectorAll('[data-pl]')) {
        b.classList.toggle('actif', b === pl);
        b.setAttribute('aria-pressed', String(b === pl));
      }
      return;
    }
    const enreg = evenement.target.closest('[data-enreg]');
    if (!enreg) return;
    const saisie = {
      nom: champ('nom').value,
      abreviation: champ('abreviation').value,
      categorie,
      ligne,
      cases: [...fenetre.querySelectorAll('[data-case]:checked')].map((c) => c.dataset.case),
    };
    const r = ajouterType(saisie, enreg.dataset.enreg === 'tous') ?? {};
    if (r.erreur) fenetre.querySelector('[data-zone="erreur"]').textContent = r.erreur;
    else fenetre.close();
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
  champ('nom').focus();
}
