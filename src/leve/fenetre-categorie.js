// 0.499.0 (n° 172, maquettes T2 à T5 validées le 10.12) : fenêtre d'une catégorie de types du levé, ouverte par la roue ⚙
// de la fenêtre « Type du point » (Expert). Deux onglets : « Types » (chaque type montre ce qu'il demande ; ✎ pour le
// modifier ; « + Nouveau type dans … ») et « Listes » (les listes de la catégorie et leurs valeurs ; les natures et leurs
// couleurs se modifient ici). Un type ne voit que les listes de sa catégorie.
import { echapper } from '../outils/echapper.js';
import { demanderTexte } from '../outils/choix.js';
import { symboleDeForme } from '../plan/formes.js';
import { CATEGORIES_CHANTIER, categorieDuLibelle, couleurDuType, couleurDeNature, listesDeCategorie, listesDuType, TITRES_LISTES, NOMS_MODES_LEVE, DIAMETRES_LEVER, MATERIAUX, NOMBRES_LISTE, TYPES_LEVE } from '../topo/chantier.js';
import { lireLibellesChantier, libellesAChoisir, lireNaturesChantier, enregistrerNaturesChantier } from './libelles-chantier.js';
import { ouvrirNouveauType } from './fenetre-type.js';

/** Valeurs montrées pour une liste fixe ; null = on tape la valeur. */
const VALEURS_FIXES = {
  forme: ['Rond', 'Carré'],
  leveSur: Object.values(NOMS_MODES_LEVE),
  diametre: [...DIAMETRES_LEVER, 'Autre…'],
  materiau: MATERIAUX,
  nombre: NOMBRES_LISTE,
  profondeur: null,
  gaine: null,
  largeur: null,
  typeLeve: TYPES_LEVE.map(([, t]) => t),
  remarque: null,
};
const INDICES = { profondeur: 'nombre tapé (ex. 1,25)', gaine: 'texte tapé (ex. 92 ou 80/92)', largeur: 'texte tapé (ex. 15 cm)', remarque: 'texte tapé' };

/**
 * Ouvre la fenêtre de la catégorie « cle ». actions : { ajouterType(saisie, pourTous), modifierType(abreviation, saisie),
 * retour() (revenir à la fenêtre du type), apres() (redessiner Lever) } ; les deux premières renvoient { erreur } si refusé.
 */
export function ouvrirFenetreCategorie(cle, actions, onglet = 'types') {
  const nomCategorie = CATEGORIES_CHANTIER.find(([c]) => c === cle)?.[1] ?? '';
  const sorteNature = cle === 'reseau' ? 'reseau' : 'bordure';
  const fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-choix fenetre-type-leve fenetre-categorie-leve';
  let revenir = false;

  const types = () => libellesAChoisir(lireLibellesChantier()).filter((l) => categorieDuLibelle(l) === cle);
  const listes = () => listesDeCategorie(cle);

  function htmlTypes() {
    const lignes = types().map((t) => `<div class="ligne-type-categorie">
        <i class="symbole-libelle" style="color: ${couleurDuType(t)}">${symboleDeForme(t.forme)}</i>
        <strong>${echapper(t.nom)}</strong><small class="abr-type-categorie">${echapper(t.abreviation)}</small>
        <span class="pastilles-type-categorie"><span class="pastille-role">${t.libre ? 'Point' : t.ligne ? 'Ligne' : 'Point'}</span>${listesDuType(t).map((l) => `<span class="pastille-demande">${echapper(TITRES_LISTES[l])}</span>`).join('')}${t.duProjet ? '<span class="pastille-role">ce projet</span>' : ''}</span>
        ${t.libre ? '' : `<button type="button" class="crayon-type-categorie" data-modifier-type="${echapper(t.abreviation)}" aria-label="Modifier ${echapper(t.nom)}">✎</button>`}
      </div>`).join('');
    return `${lignes || '<p class="vide">Aucun type dans cette catégorie.</p>'}
      <button type="button" class="bouton nouveau-type-categorie" data-nouveau-type>+ Nouveau type dans ${echapper(nomCategorie)}</button>`;
  }

  function htmlListes() {
    const natures = lireNaturesChantier();
    return listes().map((l) => {
      if (l === 'nature') {
        const valeurs = natures[sorteNature].map((n) => `<span class="valeur-liste-categorie nature"><input type="color" data-couleur-nature="${echapper(n)}" value="${couleurDeNature(n, natures.couleurs)}" aria-label="Couleur de ${echapper(n)}">${echapper(n)}<button type="button" data-retirer-nature="${echapper(n)}" aria-label="Retirer ${echapper(n)}">✕</button></span>`).join('');
        return `<div class="liste-categorie"><div class="tete-liste-categorie"><strong>Nature</strong><span class="pastille-role">liste · donne la couleur du point</span></div>
          <div class="valeurs-liste-categorie">${valeurs}<button type="button" class="plus-valeur-liste" data-plus-nature>+ valeur</button></div></div>`;
      }
      const valeurs = VALEURS_FIXES[l];
      return `<div class="liste-categorie"><div class="tete-liste-categorie"><strong>${echapper(TITRES_LISTES[l])}</strong><span class="pastille-role">${valeurs ? `${valeurs.length} choix` : 'tapé'}</span></div>
        <div class="valeurs-liste-categorie">${valeurs ? valeurs.map((v) => `<span class="valeur-liste-categorie">${echapper(v)}</span>`).join('') : `<span class="valeur-liste-categorie tape">${INDICES[l]}</span>`}</div></div>`;
    }).join('');
  }

  function dessiner() {
    fenetre.innerHTML = `
      <div class="titre-type-leve"><button type="button" class="fermer-type-leve" data-retour aria-label="Retour aux types">‹</button><h2>${echapper(nomCategorie)}</h2><button type="button" class="fermer-type-leve" data-fermer aria-label="Fermer">✕</button></div>
      <div class="onglets-categorie" role="tablist">
        <button type="button" role="tab" class="${onglet === 'types' ? 'actif' : ''}" aria-selected="${onglet === 'types'}" data-onglet="types">Types (${types().length})</button>
        <button type="button" role="tab" class="${onglet === 'listes' ? 'actif' : ''}" aria-selected="${onglet === 'listes'}" data-onglet="listes">Listes (${listes().length})</button>
      </div>
      <div class="corps-categorie">${onglet === 'types' ? htmlTypes() : htmlListes()}</div>
      <p class="erreur" data-zone="erreur"></p>`;
  }

  /** Enregistre les natures de la catégorie (les autres ne changent pas) puis redessine. */
  function changerNatures(modifier) {
    const natures = lireNaturesChantier();
    modifier(natures);
    enregistrerNaturesChantier(natures);
    actions.apres?.();
    dessiner();
  }
  const dire = (texte) => { fenetre.querySelector('[data-zone="erreur"]').textContent = texte; };

  fenetre.addEventListener('change', (evenement) => {
    const couleur = evenement.target.closest('[data-couleur-nature]');
    if (couleur) changerNatures((n) => { n.couleurs = { ...n.couleurs, [couleur.dataset.couleurNature]: couleur.value }; });
  });
  fenetre.addEventListener('click', async (evenement) => {
    if (evenement.target === fenetre || evenement.target.closest('[data-fermer]')) return fenetre.close();
    const bouton = evenement.target.closest('button');
    if (!bouton) return;
    if ('retour' in bouton.dataset) {
      revenir = true;
      return fenetre.close();
    }
    if (bouton.dataset.onglet) {
      onglet = bouton.dataset.onglet;
      return dessiner();
    }
    const rouvrir = () => ouvrirFenetreCategorie(cle, actions, onglet);
    if ('nouveauType' in bouton.dataset) {
      fenetre.close();
      return ouvrirNouveauType(cle, actions.ajouterType, lireLibellesChantier().map((l) => l.abreviation), { apres: rouvrir });
    }
    if (bouton.dataset.modifierType) {
      const type = types().find((t) => t.abreviation === bouton.dataset.modifierType);
      fenetre.close();
      return ouvrirNouveauType(cle, null, [], { type, modifier: (saisie) => actions.modifierType(type.abreviation, saisie), apres: rouvrir });
    }
    if (bouton.dataset.retirerNature) {
      const nom = bouton.dataset.retirerNature;
      if (lireNaturesChantier()[sorteNature].length <= 1) return dire('Il faut garder au moins une nature.');
      return changerNatures((n) => { n[sorteNature] = n[sorteNature].filter((v) => v !== nom); });
    }
    if ('plusNature' in bouton.dataset) {
      const nom = String((await demanderTexte({ titre: 'Nouvelle nature', valeur: '' })) ?? '').trim();
      if (!nom) return undefined;
      if (lireNaturesChantier()[sorteNature].includes(nom)) return dire(`« ${nom} » est déjà dans la liste.`);
      return changerNatures((n) => { n[sorteNature] = [...n[sorteNature], nom]; });
    }
    return undefined;
  });
  fenetre.addEventListener('close', () => {
    fenetre.remove();
    if (revenir) actions.retour?.();
  });
  dessiner();
  document.body.append(fenetre);
  fenetre.showModal();
}
