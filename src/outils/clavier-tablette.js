// Clavier de Topo (0.378.0, demande du 01.12) : sur les tablettes (APK Android et Topo Tablette), un clavier à nous à la
// place de celui du système : un grand pavé de chiffres pour les champs de nombre, et un clavier AZERTY (lettres, accents,
// symboles) pour les textes. Il se pose en bas de l'écran, DANS la fenêtre ouverte s'il y en a une (une fenêtre modale
// bloque tout ce qui est en dehors). On l'enlève dans Réglages › Affichage (« Clavier de Topo »).
// Les calculs sont dans topo/saisie-clavier.js. Les champs reçoivent inputmode="none" : le clavier du système ne s'ouvre plus.
import { estDansAppliAndroid, estDansAppliBureau } from '../android/pont.js';
import { lireReglages } from '../reglages/reglages.js';
import { PAVE, COUCHES_TEXTE, veutDesChiffres, champSaisissable, touchePave, tamponComplet, tamponFinal } from '../topo/saisie-clavier.js';
import { echapper } from './echapper.js';

/** Vrai sur une tablette (APK ou Topo Tablette ; pas sur le site PC ni Topo Bureau). */
export const clavierTopoDisponible = () => estDansAppliAndroid() && !estDansAppliBureau();
/** Vrai si le clavier de Topo est en service (tablette et réglage laissé à « oui »). */
export const clavierTopoActif = () => clavierTopoDisponible() && lireReglages().clavierTopo !== false;

let clavier = null; // élément du clavier
let champ = null; // champ en cours de saisie
let couche = 'lettres'; // 'lettres' | 'symboles' | 'pave'
let majuscule = false; // ⇧ : la prochaine lettre en majuscule
let tampon = ''; // champs de nombre : ce qui est tapé (un nombre à moitié tapé comme « 1. » n'est pas valable dans le champ)
let remplace = false; // champs de nombre : le 1er chiffre remplace la valeur d'avant

/** Prévient l'appli qu'un champ a changé (comme une vraie frappe). */
const signaler = (type) => champ?.dispatchEvent(new Event(type, { bubbles: true }));

function titreDuChamp() {
  const lib = champ?.getAttribute('aria-label') || champ?.closest('label')?.querySelector('span')?.textContent || champ?.placeholder || champ?.name || '';
  return String(lib).trim().slice(0, 60);
}

function dessiner() {
  if (!clavier || !champ) return;
  const chiffres = couche === 'pave';
  const lignes = chiffres ? PAVE : COUCHES_TEXTE[couche];
  const affiche = chiffres ? tampon : champ.value;
  clavier.className = `clavier-topo ${chiffres ? 'clavier-topo-pave' : 'clavier-topo-texte'}`;
  clavier.innerHTML = `<div class="clavier-topo-saisie"><span class="clavier-topo-titre">${echapper(titreDuChamp())}</span>
      <span class="clavier-topo-valeur${remplace ? ' selectionne' : ''}">${echapper(affiche || '')}</span></div>
    ${lignes.map((ligne) => `<div class="clavier-topo-ligne">${ligne.map((k) => {
      const texte = !chiffres && couche === 'lettres' && majuscule && k.v.length === 1 && /[a-zéèàçù]/.test(k.v) ? k.t.toUpperCase() : k.t;
      return `<button type="button" tabindex="-1" class="clavier-topo-touche${k.a ? ' action' : ''}${k.v === 'maj' && majuscule ? ' actif' : ''}${k.v === 'ok' ? ' ok' : ''}" data-touche="${echapper(k.v)}" style="flex: ${k.l ?? 1}">${echapper(texte)}</button>`;
    }).join('')}</div>`).join('')}`;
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

function valider() {
  const cible = champ;
  if (couche === 'pave' && cible) { tampon = tamponFinal(tampon); cible.value = tampon; signaler('input'); }
  signaler('change');
  cible?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true, cancelable: true }));
  fermer();
  cible?.blur();
}

function toucher(valeur) {
  if (!champ) return;
  if (valeur === 'ok') return valider();
  if (couche === 'pave') {
    if (valeur === 'retour') ({ tampon, remplace } = touchePave(tampon, '⌫', remplace));
    else ({ tampon, remplace } = touchePave(tampon, valeur, remplace));
    majNombre();
    return dessiner();
  }
  if (valeur === 'maj') { majuscule = !majuscule; return dessiner(); }
  if (valeur === 'symboles' || valeur === 'lettres') { couche = valeur; return dessiner(); }
  if (valeur === 'retour') effacer();
  else if (valeur === 'gauche' || valeur === 'droite') {
    const p = (champ.selectionStart ?? 0) + (valeur === 'gauche' ? -1 : 1);
    champ.setSelectionRange(Math.max(0, Math.min(champ.value.length, p)), Math.max(0, Math.min(champ.value.length, p)));
  } else {
    inserer(majuscule && couche === 'lettres' ? valeur.toUpperCase() : valeur);
    if (majuscule) majuscule = false;
  }
  dessiner();
}

function ouvrir(nouveau) {
  champ = nouveau;
  const chiffres = veutDesChiffres(champ.type, champ.getAttribute('inputmode') === 'none' ? champ.dataset.modeChamp ?? '' : champ.getAttribute('inputmode') ?? '');
  couche = chiffres ? 'pave' : 'lettres';
  majuscule = false;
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
  if (clavier.parentElement !== hote) hote.append(clavier);
  dessiner();
  document.body.classList.add('clavier-topo-ouvert', 'clavier-ouvert');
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
  champ = null;
  document.body.classList.remove('clavier-topo-ouvert', 'clavier-ouvert');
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
  return true;
}
