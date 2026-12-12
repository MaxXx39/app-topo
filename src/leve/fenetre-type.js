// Fenêtre « Type du point » / « Type de la ligne » de Lever (0.487.0, demande n° 157) : sur les tablettes, la rangée
// des types (Libre, Chambre, Grille… ou TN, RG…) est retirée du haut de l'écran ; le type est une case du bandeau
// (entre l'ID point et Enreg.). Toucher la case ouvre cette fenêtre : grands boutons avec le symbole de chaque type.
// Les boutons de la fenêtre touchent les vrais boutons de la rangée (cachée), donc le choix fait exactement la même
// chose qu'avant. 0.488.0 (n° 158) : levé chantier, une ligne par catégorie de la bibliothèque.
import { echapper } from '../outils/echapper.js';
import { aAcces } from '../reglages/reglages.js';
import { CATEGORIES_CHANTIER, CASES_NOUVEAU_TYPE, abreviationDuNom, listesDeCategorie, listesDuType, titreDeListe, NOMS_MODES_LEVE, COULEURS_CATEGORIES } from '../topo/chantier.js';
import { FORMES } from '../plan/formes.js';
import { lireListesChantier } from './libelles-chantier.js';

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
export function ouvrirFenetreType(conteneur, titre, { ajouterType = null, ouvrirCategorie = null } = {}) {
  const { liste, chantier } = boutonsTypes(conteneur);
  if (!liste.length) return;
  const bibliotheque = boutonBibliotheque(conteneur);
  // 0.499.0 (n° 172, maquette T1) : une roue ⚙ par catégorie (Expert) à la place du « + » : types et listes de la catégorie.
  const plus = chantier && Boolean(ajouterType) && Boolean(ouvrirCategorie) && aAcces('expert');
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
    return `<div class="categorie-type-leve" data-categorie-ligne="${cle}"><span class="nom-categorie-type"><b>${echapper(nom)}</b><small>${boutons.length} type${boutons.length > 1 ? 's' : ''}</small></span><div class="types-categorie">${boutons.map(([b, i]) => boutonType(b, i)).join('')}</div>${plus ? `<button type="button" class="plus-type-leve roue-categorie-type" data-categorie-type="${cle}" title="Types et listes de ${echapper(nom)}" aria-label="Types et listes de ${echapper(nom)}">⚙</button>` : ''}</div>`;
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
    else if (bouton.dataset.categorieType) ouvrirCategorie(bouton.dataset.categorieType);
  });
  fenetre.addEventListener('close', () => fenetre.remove());
  document.body.append(fenetre);
  fenetre.showModal();
  fenetre.querySelector('.types-categorie button.actif')?.scrollIntoView({ block: 'nearest' });
}

/**
 * 0.493.0 (n° 161, maquette du 09.12) : fenêtre « + Nouveau type » d'une catégorie : nom, abréviation (proposée, modifiable),
 * Point ou Ligne, et ce que le levé demandera (au départ rien : comme un point normal). Deux enregistrements (Expert) :
 * « Enreg. (ce projet) » et « Enreg. pour tout le monde » (bibliothèque commune). ajouterType renvoie { erreur } si refusé.
 */
export function ouvrirNouveauType(categorie, ajouterType, prises = [], { type = null, modifier = null, apres = null } = {}) {
  // 0.499.0 (n° 172) : la même fenêtre modifie un type (type donné : abréviation fixe, un seul « Enreg. ») ; seules les
  // listes de la catégorie sont proposées ; « Levé sur » demande sur quoi (tampon, dessus tuyau, FE) ; logo et couleur.
  const nomCategorie = CATEGORIES_CHANTIER.find(([c]) => c === categorie)?.[1] ?? '';
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-type-leve fenetre-nouveau-type'; // même allure que la fenêtre du type
  let ligne = Boolean(type?.ligne);
  let abreviationTouchee = false;
  const coches = new Set(type ? listesDuType(type) : []);
  const modes = new Set(type?.modes?.length ? type.modes : ['tampon', 'fe']);
  // 0.501.0 (n° 174) : les listes ajoutées à la catégorie (« + Nouvelle liste ») se cochent comme les autres.
  const perso = lireListesChantier().perso;
  const titresLongs = new Map(CASES_NOUVEAU_TYPE);
  const cases = listesDeCategorie(categorie, perso).map((cle) => [cle, titresLongs.get(cle) ?? titreDeListe(cle)]);
  fenetre.innerHTML = `
    <div class="titre-type-leve"><h2>${type ? `✎ ${echapper(type.nom)}` : '+ Nouveau type'} · ${echapper(nomCategorie)}</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
    <div class="corps-nouveau-type">
      <label class="champ-nouveau-type">Nom<input type="text" data-nt="nom" autocomplete="off" placeholder="ex. Talus" value="${echapper(type?.nom ?? '')}"></label>
      <label class="champ-nouveau-type">Abréviation<input type="text" data-nt="abreviation" autocomplete="off" autocapitalize="characters" placeholder="mise toute seule" value="${echapper(type?.abreviation ?? '')}" ${type ? 'readonly' : ''}></label>
      <div class="titre-cases-type">Se lève en</div>
      <div class="point-ligne-type" role="group" aria-label="Point ou ligne"><button type="button" class="${ligne ? '' : 'actif'}" data-pl="point" aria-pressed="${!ligne}">Point</button><button type="button" class="${ligne ? 'actif' : ''}" data-pl="ligne" aria-pressed="${ligne}">Ligne</button></div>
      <div class="logo-couleur-type">
        <label class="champ-nouveau-type">Logo<select data-nt="forme">${FORMES.map(([cle, signe, nom]) => `<option value="${cle}" ${cle === (type?.forme ?? '') ? 'selected' : ''}>${signe} ${echapper(nom)}</option>`).join('')}</select></label>
        <label class="champ-nouveau-type">Couleur<input type="color" data-nt="couleur" value="${type?.couleur ?? COULEURS_CATEGORIES[categorie] ?? '#6b7280'}"></label>
      </div>
      <div class="titre-cases-type">Ce que le levé demande (listes de ${echapper(nomCategorie)})</div>
      <div class="cases-nouveau-type">${cases.map(([cle, t]) => `<label class="case-nouveau-type ${coches.has(cle) ? 'actif' : ''}"><input type="checkbox" data-case="${echapper(cle)}" ${coches.has(cle) ? 'checked' : ''}><span>${echapper(t)}</span></label>`).join('')}</div>
      <div class="modes-nouveau-type" data-zone="modes" ${coches.has('leveSur') ? '' : 'hidden'}>
        <div class="titre-cases-type">Levé sur</div>
        <div class="cases-nouveau-type">${Object.entries(NOMS_MODES_LEVE).map(([cle, t]) => `<label class="case-nouveau-type ${modes.has(cle) ? 'actif' : ''}"><input type="checkbox" data-mode-type="${cle}" ${modes.has(cle) ? 'checked' : ''}><span>${echapper(t)}</span></label>`).join('')}</div>
      </div>
      <p class="erreur" data-zone="erreur"></p>
      <div class="pied-nouveau-type">
        ${type ? '<button type="button" class="bouton" data-enreg="modifier">Enregistrer</button>' : `<button type="button" class="bouton" data-enreg="projet">Enregistrer (ce projet)</button>
        <button type="button" class="bouton-secondaire" data-enreg="tous">Enregistrer pour tout le monde</button>`}
      </div>
    </div>`;
  const champ = (cle) => fenetre.querySelector(`[data-nt="${cle}"]`);
  champ('nom').addEventListener('input', () => {
    if (!type && !abreviationTouchee) champ('abreviation').value = abreviationDuNom(champ('nom').value, prises);
  });
  champ('abreviation').addEventListener('input', () => { abreviationTouchee = champ('abreviation').value.trim() !== ''; });
  fenetre.addEventListener('change', (evenement) => {
    const c = evenement.target.closest('[data-case], [data-mode-type]');
    if (!c) return;
    c.closest('.case-nouveau-type').classList.toggle('actif', c.checked);
    if (c.dataset.case === 'leveSur') fenetre.querySelector('[data-zone="modes"]').hidden = !c.checked;
  });
  let enregistre = false;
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
      forme: champ('forme').value,
      couleur: champ('couleur').value,
      cases: [...fenetre.querySelectorAll('[data-case]:checked')].map((c) => c.dataset.case),
      modes: [...fenetre.querySelectorAll('[data-mode-type]:checked')].map((c) => c.dataset.modeType),
      perso,
    };
    const r = (type ? modifier(saisie) : ajouterType(saisie, enreg.dataset.enreg === 'tous')) ?? {};
    if (r.erreur) fenetre.querySelector('[data-zone="erreur"]').textContent = r.erreur;
    else {
      enregistre = true;
      fenetre.close();
    }
  });
  fenetre.addEventListener('close', () => {
    fenetre.remove();
    // Ouverte depuis la fenêtre d'une catégorie : on y revient (aussi après ✕).
    apres?.(enregistre);
  });
  document.body.append(fenetre);
  fenetre.showModal();
  if (!type) champ('nom').focus(); // modifier un type : pas de clavier tout de suite
}
