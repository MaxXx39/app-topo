// Application « Calculatrice » (0.384.0, demande du 01.12, tous les modes) : une petite fenêtre, la même calculatrice que
// celle du clavier de Topo (calculs : topo/calculatrice.js). Les touches du PC marchent aussi (chiffres, + - * /, Entrée,
// Retour arrière, Échap). Les 10 derniers calculs restent affichés tant que l'appli est ouverte ; toucher une ligne la reprend.
import { calculer, formaterResultat, toucheCalcul, changerSigne, TOUCHES_CALCUL } from '../topo/calculatrice.js';
import { echapper } from '../outils/echapper.js';

let fenetre = null;
let calcul = '';
let dernier = null;
let erreur = '';
const historique = []; // [{ calcul, resultat }]

function dessiner() {
  const r = calcul && !erreur ? calculer(calcul, dernier) : null;
  const apercu = erreur ? `<span class="calc-erreur">${echapper(erreur)}</span>` : r?.ok ? `= ${echapper(formaterResultat(r.valeur))}` : '';
  fenetre.innerHTML = `<div class="barre-titre-calculatrice"><strong>Calculatrice</strong>
      <button type="button" class="calc-fermer" data-calc="fermer" aria-label="Fermer la calculatrice">✕</button></div>
    <div class="calc-ecran"><div class="calc-calcul">${echapper(calcul) || '&nbsp;'}</div><div class="calc-apercu">${apercu || '&nbsp;'}</div></div>
    <div class="calc-touches">${TOUCHES_CALCUL.map((ligne) => `<div class="calc-ligne">${ligne.map((k) => `<button type="button" class="calc-touche${k.a ? ' action' : ''}${k.v === '=' ? ' egal' : ''}" data-calc="${echapper(k.v)}">${echapper(k.t)}</button>`).join('')}</div>`).join('')}</div>
    ${historique.length ? `<ul class="calc-historique">${historique.map((h, i) => `<li><button type="button" data-calc-histo="${i}" title="Reprendre ce résultat">${echapper(h.calcul)} = <strong>${echapper(h.resultat)}</strong></button></li>`).join('')}</ul>` : ''}`;
}

function toucher(v) {
  if (v === 'fermer') return fenetre.close();
  erreur = '';
  if (v === '=') {
    const r = calculer(calcul, dernier);
    if (!r.ok) { erreur = r.erreur; return dessiner(); }
    const resultat = formaterResultat(r.valeur);
    historique.unshift({ calcul, resultat });
    historique.length = Math.min(historique.length, 10);
    dernier = r.valeur;
    calcul = resultat;
  } else calcul = v === '±' ? changerSigne(calcul) : toucheCalcul(calcul, v);
  return dessiner();
}

/** Touches du clavier du PC → touches de la calculatrice. */
function toucheDuPc(ev) {
  if (!fenetre?.open || ev.target.closest?.('input, textarea, select')) return;
  const k = ev.key;
  const table = { '*': '×', x: '×', '/': '÷', ':': '÷', Enter: '=', '=': '=', Backspace: '⌫', Delete: 'C', ',': '.', '^': '²' };
  const v = /^[0-9.+\-()%]$/.test(k) ? k : table[k];
  if (!v) return;
  ev.preventDefault();
  toucher(v);
}

/** Ouvre la calculatrice (une seule à la fois). */
export function ouvrirCalculatrice() {
  if (fenetre?.open) return;
  fenetre = document.createElement('dialog');
  fenetre.className = 'fenetre-calculatrice';
  fenetre.setAttribute('aria-label', 'Calculatrice');
  fenetre.addEventListener('click', (ev) => {
    const h = ev.target.closest('[data-calc-histo]');
    if (h) { calcul = historique[Number(h.dataset.calcHisto)]?.resultat ?? calcul; erreur = ''; return dessiner(); }
    const b = ev.target.closest('[data-calc]');
    if (b) toucher(b.dataset.calc);
    else if (ev.target === fenetre) fenetre.close(); // toucher à côté = fermer
  });
  // Sur le document : chaque touche redessine la fenêtre (le bouton qui avait le focus disparaît).
  document.addEventListener('keydown', toucheDuPc);
  fenetre.addEventListener('close', () => { document.removeEventListener('keydown', toucheDuPc); fenetre.remove(); fenetre = null; });
  document.body.append(fenetre);
  dessiner();
  fenetre.showModal();
}
