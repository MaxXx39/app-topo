// Clavier de Topo (0.378.0, demande du 01.12) : sur les tablettes (APK Android et Topo Tablette), un clavier à nous à la
// place de celui du système : un grand pavé de chiffres pour les champs de nombre, et un clavier AZERTY (lettres, accents,
// symboles) pour les textes. 0.541.0 (n° 204) : il prend toute la page, DANS la fenêtre ouverte s'il y en a une (une fenêtre
// modale bloque tout ce qui est en dehors). On l'enlève dans Réglages › Affichage (« Clavier de Topo »).
// Les calculs sont dans topo/saisie-clavier.js. Les champs reçoivent inputmode="none" : le clavier du système ne s'ouvre plus.
import { estDansAppliAndroid, estDansAppliBureau } from '../android/pont.js';
import { lireReglages } from '../reglages/reglages.js';
import { PAVE, PAVE_NUMERO, PAVE_TEXTE, COUCHES_TEXTE, typeDeClavier, champSaisissable, touchePave, tamponComplet, tamponFinal, toucheMaj, majApresLettre, touchesDuFormulaire, nomAction } from '../topo/saisie-clavier.js';
import { calculer, formaterResultat, toucheCalcul, changerSigne, TOUCHES_CALCUL } from '../topo/calculatrice.js';
import { echapper } from './echapper.js';

/** Vrai sur une tablette (APK ou Topo Tablette ; pas sur le site PC ni Topo Bureau). */
export const clavierTopoDisponible = () => estDansAppliAndroid() && !estDansAppliBureau();
/** Vrai si le clavier de Topo est en service (tablette et réglage laissé à « oui »). */
export const clavierTopoActif = () => clavierTopoDisponible() && lireReglages().clavierTopo !== false;

let clavier = null; // élément du clavier
let champ = null; // champ en cours de saisie
let couche = 'lettres'; // 'lettres' | 'symboles' | 'pave' | 'numero' | 'calc'
let majuscule = 'non'; // ⇧ : 'non' | 'une' (la prochaine lettre) | 'verrou' (0.384.0 : deux appuis rapides)
let dernierMaj = 0; // heure du dernier appui sur ⇧ (ms)
let tampon = ''; // champs de nombre : ce qui est tapé (un nombre à moitié tapé comme « 1. » n'est pas valable dans le champ)
let remplace = false; // champs de nombre : le 1er chiffre remplace la valeur d'avant
let calcul = ''; // calculatrice (0.384.0) : le calcul tapé
let dernierResultat = null; // « Ans »
let erreurCalcul = '';

/** Prévient l'appli qu'un champ a changé (comme une vraie frappe). */
const signaler = (type) => champ?.dispatchEvent(new Event(type, { bubbles: true }));

/** Texte d'un libellé sans le texte des champs qu'il contient. */
const texteSeul = (el) => [...(el?.childNodes ?? [])].filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !n.matches('input, select, textarea, button, datalist, .bulle-aide'))).map((n) => n.textContent).join(' ').replace(/\s+/g, ' ').trim();

/** Titre du champ tapé (0.384.0 : rappelé en haut du clavier) : étiquette, libellé, en-tête de ligne ou de colonne, sinon l'exemple. */
function titreDuChamp(el = champ) {
  if (!el) return '';
  const champ = el;
  const lab = champ.closest('label');
  const pour = champ.id ? document.querySelector(`label[for="${CSS.escape(champ.id)}"]`) : null;
  const cellule = champ.closest('td');
  const tete = cellule ? cellule.closest('table')?.querySelector(`thead th:nth-child(${cellule.cellIndex + 1})`) : null;
  const lib = champ.getAttribute('aria-label') || texteSeul(pour) || lab?.querySelector('span')?.textContent || texteSeul(lab)
    || champ.closest('tr')?.querySelector('th')?.textContent || tete?.textContent || champ.title || champ.placeholder || '';
  return String(lib).replace(/\s+/g, ' ').trim().slice(0, 60);
}

/** Où se trouve le champ (0.536.0, n° 201 R4 ; 0.541.0 : aussi hors fenêtre) : titre de la fenêtre, Lever, ou titre de la partie. */
function contexteDuChamp() {
  if (!champ) return '';
  const fenetre = champ.closest('dialog');
  let titre = fenetre?.querySelector('h1, h2, h3, .titre-fenetre, .titre-editeur, header strong')?.textContent
    || champ.closest('fieldset')?.querySelector('legend')?.textContent || '';
  if (!titre && champ.closest('#leve-direct')) {
    const type = document.querySelector('#leve-direct .case-type-bandeau .nom-type-bandeau, #leve-direct .case-type-bandeau strong')?.textContent;
    titre = `Lever${type ? ` · ${type}` : ''}`;
  }
  if (!titre) titre = champ.closest('section, .panneau, .page-appli')?.querySelector('h2, h3')?.textContent || '';
  const t = String(titre).replace(/\s+/g, ' ').trim().slice(0, 60);
  return t && t !== titreDuChamp() ? t : '';
}

// 0.541.0 (n° 204) : clavier en page complète. Les autres cases du même formulaire (fenêtre, bandeaux de Lever,
// formulaire) sont des boutons avec leur valeur ; « Suivant ▶ » passe à la case d'après ; la touche OK fait l'action du
// formulaire (le bouton « Ajouter », « Enregistrer »… de la fenêtre), sinon elle valide comme la touche Entrée.

/** Le formulaire du champ : fenêtre, bandeaux de Lever ou formulaire ; null = case seule. */
const groupeDe = (el) => el?.closest('dialog, #leve-direct .bandeaux-a5, form, fieldset, [data-groupe-clavier]') ?? null;

/** Les cases du formulaire (visibles, modifiables), dans l'ordre de la page ; au plus 10. */
function casesDuGroupe() {
  const groupe = groupeDe(champ);
  if (!groupe) return [champ];
  const cases = [...groupe.querySelectorAll('input, textarea')].filter((el) => champSaisissable(el) && !clavier?.contains(el) && el.getClientRects().length > 0);
  if (!cases.includes(champ)) return [champ];
  if (cases.length <= 10) return cases;
  const i = cases.indexOf(champ);
  const debut = Math.max(0, Math.min(i - 4, cases.length - 10));
  return cases.slice(debut, debut + 10);
}

/** Le bouton d'action du formulaire (« Ajouter », « Enregistrer »…), ou null. Pas pour les bandeaux de Lever (OK = retour). */
function boutonAction() {
  const groupe = groupeDe(champ);
  if (!groupe || groupe.matches('.bandeaux-a5')) return null;
  // Case de recherche (utilisateur, point…) : OK range seulement le clavier, on choisit ensuite dans la liste filtrée.
  if (champ.type === 'search' || /recherche|chercher/i.test(`${champ.className} ${champ.dataset.champ ?? ''} ${champ.placeholder ?? ''}`)) return null;
  const boutons = [...groupe.querySelectorAll('button')].filter((b) => !clavier?.contains(b) && !b.disabled && b.getAttribute('aria-disabled') !== 'true'
    && !b.matches('.bouton-retour, [data-action="fermer"], [data-cle="fermer"]') && b.getClientRects().length > 0 && nomAction(b.textContent));
  return boutons.at(-1) ?? null;
}

const touche = (k, texte, classes = '') => `<button type="button" tabindex="-1" class="clavier-topo-touche${k.a ? ' action' : ''}${classes}${k.v === 'ok' ? ' ok' : ''}" data-touche="${echapper(k.v)}" style="flex: ${k.l ?? 1}">${echapper(texte ?? k.t)}</button>`;
const lignesDe = (lignes, f = (k) => touche(k)) => lignes.map((ligne) => `<div class="clavier-topo-ligne">${ligne.map(f).join('')}</div>`).join('');

function dessiner() {
  if (!clavier || !champ) return;
  const pave = couche === 'pave' || couche === 'numero';
  const texte = couche === 'lettres' || couche === 'symboles';
  let affiche = couche === 'pave' ? tampon : champ.value;
  let apercu = '';
  if (couche === 'calc') {
    affiche = calcul;
    const r = calcul ? calculer(calcul, dernierResultat) : null;
    apercu = erreurCalcul ? `<span class="clavier-topo-erreur">${echapper(erreurCalcul)}</span>` : r?.ok ? `= ${echapper(formaterResultat(r.valeur))}` : '';
  }
  clavier.className = `clavier-topo clavier-topo-plein ${pave ? 'clavier-topo-pave' : couche === 'calc' ? 'clavier-topo-calc' : 'clavier-topo-texte'}`;
  const fleches = texte ? '<button type="button" tabindex="-1" class="clavier-topo-bandeau-bouton" data-touche="gauche" aria-label="Curseur à gauche">◀</button><button type="button" tabindex="-1" class="clavier-topo-bandeau-bouton" data-touche="droite" aria-label="Curseur à droite">▶</button>' : '';
  const contexte = contexteDuChamp();
  const cases = casesDuGroupe();
  const ici = cases.indexOf(champ);
  const action = boutonAction();
  const nomOk = action ? nomAction(action.textContent) : 'OK';
  const suivant = ici >= 0 && ici < cases.length - 1;
  const valeurDe = (el) => (el === champ ? affiche : el.value);
  const tete = `<div class="clavier-topo-tete"><span class="clavier-topo-contexte">${echapper(contexte || titreDuChamp() || 'Saisie')}</span>
      <button type="button" tabindex="-1" class="clavier-topo-bandeau-bouton clavier-topo-fermer" data-touche="fermer" aria-label="Fermer le clavier (garde ce qui est tapé)">✕</button></div>`;
  const boutonsCases = cases.length > 1 ? `<div class="clavier-topo-cases">${cases.map((el, i) => `<button type="button" tabindex="-1" class="clavier-topo-case${el === champ ? ' actif' : ''}" data-case="${i}"><small>${echapper(titreDuChamp(el) || `Case ${i + 1}`)}</small><span>${echapper(valeurDe(el) || '—')}</span></button>`).join('')}</div>` : '';
  const bandeau = `${tete}<div class="clavier-topo-gauche">${boutonsCases}<div class="clavier-topo-saisie"><span class="clavier-topo-titre">${couche === 'calc' ? 'Calculatrice · ' : ''}${echapper(titreDuChamp() || 'Saisie')}</span>
      <span class="clavier-topo-valeur${remplace && couche === 'pave' ? ' selectionne' : ''}">${echapper(affiche || '')}</span>${apercu ? `<span class="clavier-topo-apercu">${apercu}</span>` : ''}
      ${fleches}</div></div>`;
  const avecFormulaire = (lignes) => touchesDuFormulaire(lignes, { action: nomOk, suivant });
  let corps;
  if (couche === 'calc') {
    corps = `${lignesDe(TOUCHES_CALCUL)}<div class="clavier-topo-ligne">${touche({ t: '← Pavé', v: 'pave', a: true })}${touche({ t: 'Valider dans le champ', v: 'valider-calc', l: 3, a: true }, null, ' ok')}</div>`;
  } else if (pave) {
    corps = lignesDe(avecFormulaire(couche === 'numero' ? PAVE_NUMERO : PAVE));
  } else {
    const lettre = (k) => {
      const estLettre = couche === 'lettres' && k.v.length === 1 && /[a-zéèàçù]/.test(k.v);
      const maj = k.v === 'maj' ? (majuscule === 'verrou' ? ' actif verrou' : majuscule === 'une' ? ' actif' : '') : '';
      return touche(k, k.v === 'maj' && majuscule === 'verrou' ? '⇪' : estLettre && majuscule !== 'non' ? k.t.toUpperCase() : k.t, maj);
    };
    corps = `<div class="clavier-topo-colonnes"><div class="clavier-topo-lettres">${lignesDe(avecFormulaire(COUCHES_TEXTE[couche]), lettre)}</div>
      <div class="clavier-topo-chiffres">${lignesDe(PAVE_TEXTE)}</div></div>`;
  }
  clavier.innerHTML = `${bandeau}<div class="clavier-topo-touches">${corps}</div>`;
}

/** Insère du texte à la place de la sélection d'un champ de texte. */
function inserer(texte) {
  const debut = champ.selectionStart ?? champ.value.length;
  const fin = champ.selectionEnd ?? champ.value.length;
  champ.setRangeText(texte, debut, fin, 'end');
  signaler('input');
}

function effacer() {
  const debut = champ.selectionStart ?? champ.value.length;
  const fin = champ.selectionEnd ?? champ.value.length;
  if (debut !== fin) champ.setRangeText('', debut, fin, 'end');
  else if (debut > 0) champ.setRangeText('', debut - 1, debut, 'end');
  signaler('input');
}

/** Champ de nombre : met le texte tapé dans le champ quand c'est un nombre complet (sinon le champ garde l'ancien). */
function majNombre() {
  if (tampon === '' || tamponComplet(tampon)) {
    champ.value = tampon;
    signaler('input');
  }
}

/** Met ce qui est tapé dans le champ et prévient l'appli (sans fermer le clavier). */
function garder() {
  if (couche === 'pave' && champ) { tampon = tamponFinal(tampon); champ.value = tampon; signaler('input'); }
  signaler('change');
}

/**
 * Range le clavier en gardant ce qui est tapé (✕, 0.384.0) ; avec entree, valide aussi : 0.541.0 (n° 204) le bouton
 * d'action du formulaire s'il y en a un (« Ajouter »…), sinon comme la touche Entrée.
 */
function valider(entree = true) {
  const cible = champ;
  const action = entree ? boutonAction() : null;
  garder();
  if (entree && !action) cible?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
  fermer();
  cible?.blur();
  if (action?.isConnected) action.click();
}

/** 0.541.0 (n° 204) : passe à une autre case du formulaire (n = sa place dans les boutons), en gardant ce qui est tapé. */
function allerA(n) {
  const cases = casesDuGroupe();
  const groupe = groupeDe(champ);
  const cible = cases[n];
  if (!cible || cible === champ) return;
  const place = groupe ? [...groupe.querySelectorAll('input, textarea')].indexOf(cible) : -1;
  garder();
  // La page a pu redessiner le formulaire après « change » : on retrouve la case à la même place.
  const nouvelle = cible.isConnected ? cible : groupe?.isConnected ? groupe.querySelectorAll('input, textarea')[place] : null;
  if (nouvelle && champSaisissable(nouvelle)) nouvelle.focus({ preventScroll: true });
}

/** Calculatrice du clavier (0.384.0) : une touche. */
function toucherCalcul(valeur) {
  erreurCalcul = '';
  if (valeur === 'pave') { couche = 'pave'; return dessiner(); }
  if (valeur === '=' || valeur === 'valider-calc') {
    const r = calculer(calcul, dernierResultat);
    if (!r.ok) { erreurCalcul = r.erreur; return dessiner(); }
    dernierResultat = r.valeur;
    calcul = formaterResultat(r.valeur);
    if (valeur === '=') return dessiner();
    tampon = calcul; // le résultat va dans le champ, puis le champ est validé (comme OK)
    couche = 'pave';
    return valider();
  }
  calcul = valeur === '±' ? changerSigne(calcul) : toucheCalcul(calcul, valeur);
  return dessiner();
}

function toucher(valeur) {
  if (!champ) return;
  if (valeur === 'fermer') return valider(false);
  if (couche === 'calc') return toucherCalcul(valeur);
  if (valeur === 'ok') return valider();
  if (valeur === 'suivant') return allerA(casesDuGroupe().indexOf(champ) + 1);
  if (couche === 'pave') {
    if (valeur === 'calc') {
      couche = 'calc';
      calcul = tamponComplet(tampon) ? tampon : ''; // on part de la valeur du champ (ex. 412.35 + 0.5)
      erreurCalcul = '';
      return dessiner();
    }
    if (valeur === 'retour') ({ tampon, remplace } = touchePave(tampon, '⌫', remplace));
    else ({ tampon, remplace } = touchePave(tampon, valeur, remplace));
    majNombre();
    return dessiner();
  }
  if (valeur === 'maj') {
    const maintenant = Date.now();
    majuscule = toucheMaj(majuscule, maintenant - dernierMaj);
    dernierMaj = maintenant;
    return dessiner();
  }
  if (valeur === 'symboles' || valeur === 'lettres') { couche = valeur; return dessiner(); }
  if (valeur === 'retour') effacer();
  else if (valeur === 'gauche' || valeur === 'droite') {
    const p = (champ.selectionStart ?? 0) + (valeur === 'gauche' ? -1 : 1);
    champ.setSelectionRange(Math.max(0, Math.min(champ.value.length, p)), Math.max(0, Math.min(champ.value.length, p)));
  } else {
    const lettre = couche === 'lettres' && /^[a-zéèàçù]$/.test(valeur);
    inserer(lettre && majuscule !== 'non' ? valeur.toUpperCase() : valeur);
    if (lettre) majuscule = majApresLettre(majuscule);
  }
  dessiner();
}

function ouvrir(nouveau) {
  champ = nouveau;
  const sorte = typeDeClavier(champ.type, champ.getAttribute('inputmode') === 'none' ? champ.dataset.modeChamp ?? '' : champ.getAttribute('inputmode') ?? '', champ.dataset.clavier ?? '');
  const chiffres = sorte === 'pave';
  couche = sorte === 'texte' ? 'lettres' : sorte;
  majuscule = 'non';
  erreurCalcul = '';
  tampon = chiffres ? String(champ.value ?? '') : '';
  remplace = chiffres && tampon !== '';
  if (!clavier) {
    clavier = document.createElement('div');
    clavier.setAttribute('role', 'group');
    clavier.setAttribute('aria-label', 'Clavier de Topo');
    // Les touches ne prennent pas le focus : le champ reste actif et garde son curseur.
    clavier.addEventListener('pointerdown', (ev) => ev.preventDefault());
    clavier.addEventListener('click', (ev) => {
      const t = ev.target.closest('[data-touche]');
      if (t) return toucher(t.dataset.touche);
      const c = ev.target.closest('[data-case]');
      if (c) allerA(Number(c.dataset.case));
    });
  }
  const hote = champ.closest('dialog[open]') ?? document.body; // une fenêtre modale bloque tout ce qui est en dehors d'elle
  if (clavier.parentElement !== hote) hote.append(clavier);
  dessiner();
  // 0.541.0 (n° 204) : le clavier prend toute la page (fenêtre, bandeaux de Lever, page) : rien ne bouge derrière.
  document.body.classList.add('clavier-topo-ouvert');
}

function fermer() {
  clavier?.remove();
  champ = null;
  document.body.classList.remove('clavier-topo-ouvert');
}

/** Branche le clavier de Topo (une seule fois, au démarrage) ; ne fait rien hors des tablettes. */
export function installerClavierTopo() {
  if (!clavierTopoDisponible()) return false;
  // 0.379.2 : Topo Tablette (windows/Topo/pont-windows.js) demande le clavier de Windows au toucher d'un champ ; il lit
  // ceci pour ne pas le faire quand notre clavier est en service (sinon les deux claviers sortaient).
  window.__clavierTopoActif = () => clavierTopoActif();
  // Avant même le focus : le champ touché n'ouvre pas le clavier du système (inputmode « none »).
  const taire = (ev) => {
    const c = ev.target;
    if (!clavierTopoActif() || !champSaisissable(c) || c.getAttribute('inputmode') === 'none') return;
    if (c.getAttribute('inputmode')) c.dataset.modeChamp = c.getAttribute('inputmode');
    c.setAttribute('inputmode', 'none');
  };
  document.addEventListener('pointerdown', taire, true);
  document.addEventListener('focusin', (ev) => {
    const c = ev.target;
    if (!clavierTopoActif() || !champSaisissable(c) || clavier?.contains(c)) return;
    taire(ev);
    ouvrir(c);
    window.AppliAndroid?.cacherClavierWindows?.(); // Topo Tablette : si le clavier de Windows était sorti, on le range
  });
  document.addEventListener('focusout', (ev) => {
    if (!champ || ev.target !== champ) return;
    setTimeout(() => {
      const actif = document.activeElement;
      if (!champSaisissable(actif)) fermer(); // on a touché ailleurs : le clavier part (un autre champ le reprend)
    }, 120);
  });
  // 0.536.0 (n° 201 R4) : touches d'un vrai clavier (Windows) : le pavé reprend ce qui est tapé, sinon OK remettait
  // l'ancienne valeur (ou vidait le champ). Les frappes du clavier de Topo ne sont pas « vraies » (isTrusted faux).
  document.addEventListener('input', (ev) => {
    if (!champ || ev.target !== champ || !ev.isTrusted) return;
    if (couche === 'pave') { tampon = String(champ.value ?? ''); remplace = false; }
    dessiner();
  }, true);
  // 0.512.0 : une fenêtre fermée pendant la frappe (ou le champ retiré de l'écran) : le clavier part aussi.
  document.addEventListener('close', (ev) => {
    if (champ && (!champ.isConnected || ev.target.contains?.(champ))) fermer();
  }, true);
  return true;
}
