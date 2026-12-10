// 0.499.0 (n° 172, maquettes T2 à T5 validées le 10.12) : fenêtre d'une catégorie de types du levé, ouverte par la roue ⚙
// de la fenêtre « Type du point » (Expert). Deux onglets : « Types » (chaque type montre ce qu'il demande ; ✎ pour le
// modifier ; « + Nouveau type dans … ») et « Listes » (les listes de la catégorie et leurs valeurs ; les natures et leurs
// couleurs se modifient ici). Un type ne voit que les listes de sa catégorie.
import { echapper } from '../outils/echapper.js';
import { demanderTexte, demanderChoix } from '../outils/choix.js';
import { symboleDeForme } from '../plan/formes.js';
import { CATEGORIES_CHANTIER, categorieDuLibelle, couleurDuType, couleurDeNature, listesDeCategorie, listesDuType, titreDeListe, estListePerso, refusTitreListe, NOMS_MODES_LEVE, TYPES_LEVE } from '../topo/chantier.js';
import { lireLibellesChantier, libellesAChoisir, lireNaturesChantier, enregistrerNaturesChantier, lireListesChantier, enregistrerListesChantier, retirerListePerso } from './libelles-chantier.js';
import { ouvrirNouveauType } from './fenetre-type.js';

/** Listes dont les choix sont fixes (les calculs en dépendent) ; null = on tape la valeur. */
const VALEURS_FIXES = {
  forme: ['Rond', 'Carré'],
  leveSur: Object.values(NOMS_MODES_LEVE),
  profondeur: null,
  gaine: null,
  largeur: null,
  typeLeve: TYPES_LEVE.map(([, t]) => t),
  remarque: null,
};
/** 0.501.0 (n° 174) : listes dont on change les valeurs ici (clé dans lireListesChantier) : question posée par « + valeur ». */
const LISTES_A_VALEURS = { diametre: 'Nouveau Ø (mm)', materiau: 'Nouveau matériau', nombre: 'Nouveau nombre' };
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
  const listes = () => listesDeCategorie(cle, lireListesChantier().perso);

  function htmlTypes() {
    const lignes = types().map((t) => `<div class="ligne-type-categorie">
        <i class="symbole-libelle" style="color: ${couleurDuType(t)}">${symboleDeForme(t.forme)}</i>
        <strong>${echapper(t.nom)}</strong><small class="abr-type-categorie">${echapper(t.abreviation)}</small>
        <span class="pastilles-type-categorie"><span class="pastille-role">${t.libre ? 'Point' : t.ligne ? 'Ligne' : 'Point'}</span>${listesDuType(t).map((l) => `<span class="pastille-demande">${echapper(titreDeListe(l))}</span>`).join('')}${t.duProjet ? '<span class="pastille-role">ce projet</span>' : ''}</span>
        ${t.libre ? '' : `<button type="button" class="crayon-type-categorie" data-modifier-type="${echapper(t.abreviation)}" aria-label="Modifier ${echapper(t.nom)}">✎</button>`}
      </div>`).join('');
    return `${lignes || '<p class="vide">Aucun type dans cette catégorie.</p>'}
      <button type="button" class="bouton nouveau-type-categorie" data-nouveau-type>+ Nouveau type dans ${echapper(nomCategorie)}</button>`;
  }

  function htmlListes() {
    const natures = lireNaturesChantier();
    const lesListes = lireListesChantier();
    return listes().map((l) => {
      if (l === 'nature') {
        const valeurs = natures[sorteNature].map((n) => `<span class="valeur-liste-categorie nature"><input type="color" data-couleur-nature="${echapper(n)}" value="${couleurDeNature(n, natures.couleurs)}" aria-label="Couleur de ${echapper(n)}">${echapper(n)}<button type="button" data-retirer-nature="${echapper(n)}" aria-label="Retirer ${echapper(n)}">✕</button></span>`).join('');
        return `<div class="liste-categorie"><div class="tete-liste-categorie"><strong>Nature</strong><span class="pastille-role">liste · donne la couleur du point</span></div>
          <div class="valeurs-liste-categorie">${valeurs}<button type="button" class="plus-valeur-liste" data-plus-nature>+ valeur</button></div></div>`;
      }
      const puces = (liste, extra = '') => `<div class="valeurs-liste-categorie">${liste.map((v) => `<span class="valeur-liste-categorie modifiable">${echapper(v)}<button type="button" data-retirer-valeur="${echapper(v)}" data-liste="${echapper(l)}" aria-label="Retirer ${echapper(v)}">✕</button></span>`).join('')}${extra}<button type="button" class="plus-valeur-liste" data-plus-valeur="${echapper(l)}">+ valeur</button></div>`;
      if (estListePerso(l)) {
        const liste = lesListes.perso.find((p) => p.titre === titreDeListe(l));
        return `<div class="liste-categorie"><div class="tete-liste-categorie"><strong>${echapper(liste.titre)}</strong><span class="pastille-role">liste ajoutée · ${liste.valeurs.length} choix</span><button type="button" class="retirer-liste-categorie" data-retirer-liste="${echapper(liste.titre)}" aria-label="Supprimer la liste ${echapper(liste.titre)}">✕</button></div>${puces(liste.valeurs)}</div>`;
      }
      if (LISTES_A_VALEURS[l]) {
        return `<div class="liste-categorie"><div class="tete-liste-categorie"><strong>${echapper(titreDeListe(l))}</strong><span class="pastille-role">${lesListes[l].length} choix</span></div>${puces(lesListes[l], l === 'diametre' ? '<span class="valeur-liste-categorie tape">Autre… (tapé)</span>' : '')}</div>`;
      }
      const valeurs = VALEURS_FIXES[l];
      return `<div class="liste-categorie"><div class="tete-liste-categorie"><strong>${echapper(titreDeListe(l))}</strong><span class="pastille-role">${valeurs ? 'choix fixes' : 'tapé'}</span></div>
        <div class="valeurs-liste-categorie">${valeurs ? valeurs.map((v) => `<span class="valeur-liste-categorie">${echapper(v)}</span>`).join('') : `<span class="valeur-liste-categorie tape">${INDICES[l]}</span>`}</div></div>`;
    }).join('') + `<button type="button" class="bouton nouveau-type-categorie" data-nouvelle-liste>+ Nouvelle liste dans ${echapper(nomCategorie)}</button>`;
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
    // 0.501.0 (n° 174) : valeurs des listes (Ø, matériau, nombre, listes ajoutées) et « + Nouvelle liste ».
    if (bouton.dataset.plusValeur || bouton.dataset.retirerValeur) {
      const cleListe = bouton.dataset.plusValeur ?? bouton.dataset.liste;
      const lesListes = lireListesChantier();
      const perso = estListePerso(cleListe) ? lesListes.perso.find((p) => p.titre === titreDeListe(cleListe)) : null;
      const valeurs = perso ? perso.valeurs : lesListes[cleListe];
      let suite;
      if (bouton.dataset.retirerValeur) {
        if (!perso && valeurs.length <= 1) return dire('Il faut garder au moins une valeur.');
        suite = valeurs.filter((v) => String(v) !== bouton.dataset.retirerValeur);
      } else {
        const nombres = cleListe === 'diametre' || cleListe === 'nombre';
        const tape = String((await demanderTexte({ titre: perso ? `Nouvelle valeur de « ${perso.titre} »` : LISTES_A_VALEURS[cleListe], valeur: '', clavier: nombres ? 'decimal' : '' })) ?? '').trim();
        if (!tape) return undefined;
        const n = Number(tape.replace(',', '.'));
        if (cleListe === 'diametre' && !(n > 0)) return dire('Ø illisible : un nombre en millimètres (exemple : 315).');
        if (cleListe === 'nombre' && !(Number.isInteger(n) && n >= 1)) return dire('Nombre illisible : un nombre entier (exemple : 8).');
        const valeur = nombres ? n : tape;
        if (valeurs.some((v) => String(v) === String(valeur))) return dire(`« ${tape} » est déjà dans la liste.`);
        suite = [...valeurs, valeur];
      }
      if (perso) perso.valeurs = suite;
      else lesListes[cleListe] = suite;
      enregistrerListesChantier(lesListes);
      actions.apres?.();
      return dessiner();
    }
    if ('nouvelleListe' in bouton.dataset) {
      const titre = String((await demanderTexte({ titre: `Nom de la nouvelle liste (${nomCategorie})`, valeur: '' })) ?? '').trim();
      if (!titre) return undefined;
      const lesListes = lireListesChantier();
      const refus = refusTitreListe(titre, lesListes.perso);
      if (refus) return dire(`Liste refusée : ${refus}.`);
      lesListes.perso.push({ titre, categorie: cle, valeurs: [] });
      enregistrerListesChantier(lesListes);
      return dessiner();
    }
    if (bouton.dataset.retirerListe) {
      const titre = bouton.dataset.retirerListe;
      const choix = await demanderChoix({ titre: `Supprimer la liste « ${titre} » ?`, texte: 'Les types ne la demanderont plus. Les points déjà levés gardent leur valeur.', boutons: [{ cle: 'non', texte: 'Garder la liste', principal: true }, { cle: 'oui', texte: 'Supprimer la liste' }] });
      if (choix !== 'oui') return undefined;
      retirerListePerso(titre);
      actions.apres?.();
      return dessiner();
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
