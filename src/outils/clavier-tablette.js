// Clavier de Topo (0.378.0, demande du 01.12) : sur les tablettes (APK Android et Topo Tablette), un clavier à nous à la
// place de celui du système : un grand pavé de chiffres pour les champs de nombre, et un clavier AZERTY (lettres, accents,
// symboles) pour les textes. Il se pose en bas de l'écran, DANS la fenêtre ouverte s'il y en a une (une fenêtre modale
// bloque tout ce qui est en dehors). On l'enlève dans Réglages › Affichage (« Clavier de Topo »).
// Les calculs sont dans topo/saisie-clavier.js. Les champs reçoivent inputmode="none" : le clavier du système ne s'ouvre plus.
import { estDansAppliAndroid, estDansAppliBureau } from '../android/pont.js';
import { lireReglages } from '../reglages/reglages.js';
import { PAVE, PAVE_NUMERO, PAVE_TEXTE, COUCHES_TEXTE, typeDeClavier, champSaisissable, touchePave, tamponComplet, tamponFinal, toucheMaj, majApresLettre } from '../topo/saisie-clavier.js';
import { calculer, formaterResultat, toucheCalcul, changerSigne, TOUCHES_CALCUL } from '../topo/calculatrice.js';
import { echapper } from './echapper.js';

/** Vrai sur une tablette (APK ou Topo Tablette ; pas sur le site PC ni Topo Bureau). */
export const clavierTopoDisponible = () => estDansAppliAndroid() && !estDansAppliBureau();
/** Vrai si le clavier de Topo est en service (tablette et réglage laissé à « oui »). */
export const clavierTopoActif = () => clavierTopoDisponible() && lireReglages().clavierTopo !== false;

let clavier = null; // élément du clavier
let voile = null; // 0.536.0 (n° 201 R4) : fond flouté derrière le clavier (ne prend pas les touchers)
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
function titreDuChamp() {
  if (!champ) return '';
  const lab = champ.closest('label');
  const pour = champ.id ? document.querySelector(`label[for="${CSS.escape(champ.id)}"]`) : null;
  const cellule = champ.closest('td');
  const tete = cellule ? cellule.closest('table')?.querySelector(`thead th:nth-child(${cellule.cellIndex + 1})`) : null;
  const lib = champ.getAttribute('aria-label') || texteSeul(pour) || lab?.querySelector('span')?.textContent || texteSeul(lab)
    || champ.closest('tr')?.querySelector('th')?.textContent || tete?.textContent || champ.title || champ.placeholder || '';
  return String(lib).replace(/\s+/g, ' ').trim().slice(0, 60);
}

/** Où se trouve le champ (0.536.0, n° 201 R4 : « ce qu'on tape et pourquoi ») : titre de la fenêtre ou du bandeau. */
function contexteDuChamp() {
  if (!champ) return '';
  const fenetre = champ.closest('dialog');
  const titre = fenetre?.querySelector('h1, h2, h3, .titre-fenetre, .titre-editeur, header strong')?.textContent
    || champ.closest('fieldset')?.querySelector('legend')?.textContent || '';
  const t = String(titre).replace(/\s+/g, ' ').trim().slice(0, 60);
  return t && t !== titreDuChamp() ? t : '';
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
  clavier.className = `clavier-topo ${pave ? 'clavier-topo-pave' : couche === 'calc' ? 'clavier-topo-calc' : 'clavier-topo-texte'}`;
  const fleches = texte ? '<button type="button" tabindex="-1" class="clavier-topo-bandeau-bouton" data-touche="gauche" aria-label="Curseur à gauche">◀</button><button type="button" tabindex="-1" class="clavier-topo-bandeau-bouton" data-touche="droite" aria-label="Curseur à droite">▶</button>' : '';
  const contexte = contexteDuChamp();
  const bandeau = `<div class="clavier-topo-saisie"><span class="clavier-topo-titre">${contexte ? `<small class="clavier-topo-contexte">${echapper(contexte)}</small>` : ''}${couche === 'calc' ? 'Calculatrice · ' : ''}${echapper(titreDuChamp() || 'Saisie')}</span>
      <span class="clavier-topo-valeur${remplace && couche === 'pave' ? ' selectionne' : ''}">${echapper(affiche || '')}</span>${apercu ? `<span class="clavier-topo-apercu">${apercu}</span>` : ''}
      ${fleches}<button type="button" tabindex="-1" class="clavier-topo-bandeau-bouton clavier-topo-fermer" data-touche="fermer" aria-label="Fermer le clavier">✕</button></div>`;
  let corps;
  if (couche === 'calc') {
    corps = `${lignesDe(TOUCHES_CALCUL)}<div class="clavier-topo-ligne">${touche({ t: '← Pavé', v: 'pave', a: true })}${touche({ t: 'Valider dans le champ', v: 'valider-calc', l: 3, a: true }, null, ' ok')}</div>`;
  } else if (pave) {
    corps = lignesDe(couche === 'numero' ? PAVE_NUMERO : PAVE);
  } else {
    const lettre = (k) => {
      const estLettre = couche === 'lettres' && k.v.length === 1 && /[a-zéèàçù]/.test(k.v);
      const maj = k.v === 'maj' ? (majuscule === 'verrou' ? ' actif verrou' : majuscule === 'une' ? ' actif' : '') : '';
      return touche(k, k.v === 'maj' && majuscule === 'verrou' ? '⇪' : estLettre && majuscule !== 'non' ? k.t.toUpperCase() : k.t, maj);
    };
    corps = `<div class="clavier-topo-colonnes"><div class="clavier-topo-lettres">${lignesDe(COUCHES_TEXTE[couche], lettre)}</div>
      <div class="clavier-topo-chiffres">${lignesDe(PAVE_TEXTE)}</div></div>`;
  }
  clavier.innerHTML = bandeau + corps;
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

/** Range le clavier en gardant ce qui est tapé (✕, 0.384.0) ; avec entree, valide aussi le champ (OK : comme la touche Entrée). */
function valider(entree = true) {
  const cible = champ;
  if (couche === 'pave' && cible) { tampon = tamponFinal(tampon); cible.value = tampon; signaler('input'); }
  signaler('change');
  if (entree) cible?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
  fermer();
  cible?.blur();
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
      if (t) toucher(t.dataset.touche);
    });
  }
  const hote = champ.closest('dialog[open]') ?? document.body; // une fenêtre modale bloque tout ce qui est en dehors d'elle
  // Le voile floute la page ; dans une fenêtre, c'est le fond de la fenêtre (::backdrop) qui est flouté (style.css).
  if (!voile) { voile = document.createElement('div'); voile.className = 'clavier-topo-voile'; voile.setAttribute('aria-hidden', 'true'); }
  if (hote === document.body) { if (voile.parentElement !== hote) hote.append(voile); } else voile.remove();
  if (clavier.parentElement !== hote) hote.append(clavier);
  dessiner();
  // 0.524.0 (n° 169) : clavier ouvert pour une fenêtre (nom d'un levé…) : la page derrière ne bouge pas
  // (« clavier-ouvert » la réarrange pour garder visible le champ tapé : inutile derrière une fenêtre).
  // Case des bandeaux de Lever : les bandeaux montent juste au-dessus du clavier, sans changer d'allure.
  const dansFenetre = hote !== document.body;
  const surBandeaux = !dansFenetre && Boolean(champ.closest('#leve-direct .bandeaux-a5')) && !document.body.classList.contains('mode-telephone');
  document.body.classList.add('clavier-topo-ouvert');
  document.body.classList.toggle('clavier-ouvert', !dansFenetre && !surBandeaux);
  document.body.classList.toggle('clavier-dans-fenetre', dansFenetre);
  document.body.classList.toggle('clavier-sur-bandeaux', surBandeaux);
  const h = clavier.offsetHeight;
  document.documentElement.style.setProperty('--hauteur-clavier-topo', `${h}px`);
  requestAnimationFrame(() => {
    // Le champ reste visible au-dessus du clavier.
    const r = champ?.getBoundingClientRect();
    if (r && r.bottom > window.innerHeight - h - 8) champ.scrollIntoView({ block: 'center', behavior: 'auto' });
  });
}

function fermer() {
  clavier?.remove();
  voile?.remove();
  champ = null;
  document.body.classList.remove('clavier-topo-ouvert', 'clavier-ouvert', 'clavier-dans-fenetre', 'clavier-sur-bandeaux');
  document.documentElement.style.removeProperty('--hauteur-clavier-topo');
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
