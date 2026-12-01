// Clavier de Topo pour les tablettes (0.378.0, demande du 01.12) : calculs de la saisie et dispositions des touches.
// Rien ici ne touche à la page (voir outils/clavier-tablette.js) : de petites fonctions faciles à tester.

/** Nombre de caractères au plus dans un champ de nombre. */
const LONGUEUR_MAX = 14;

/**
 * Touche du pavé de chiffres appliquée à ce qui est tapé : tampon = texte actuel du champ de nombre, remplace = vrai
 * tant que rien n'a été tapé (le 1er chiffre remplace la valeur d'avant, ⌫ l'efface d'un coup).
 * Renvoie { tampon, remplace }. Touches : '0'-'9', '.', '-' (change le signe), '⌫'.
 */
export function touchePave(tampon, touche, remplace = false) {
  const t = remplace ? '' : String(tampon ?? '');
  if (touche === '⌫') return { tampon: remplace ? '' : t.slice(0, -1), remplace: false };
  if (touche === '-') return { tampon: t.startsWith('-') ? t.slice(1) : `-${t}`, remplace: false };
  if (touche === '.') {
    if (t.includes('.')) return { tampon: t, remplace: false };
    return { tampon: t === '' || t === '-' ? `${t}0.` : `${t}.`, remplace: false };
  }
  if (!/^[0-9]$/.test(touche) || t.length >= LONGUEUR_MAX) return { tampon: t, remplace: false };
  return { tampon: t === '0' ? touche : t === '-0' ? `-${touche}` : `${t}${touche}`, remplace: false };
}

/** Le texte tapé est-il un nombre complet (donc à mettre dans le champ) ? « 1. », « - » et vide ne le sont pas. */
export function tamponComplet(tampon) {
  return /^-?\d+(\.\d+)?$/.test(String(tampon ?? ''));
}

/** Texte à garder quand on valide : « 1. » devient « 1 », « - » devient vide. */
export function tamponFinal(tampon) {
  const t = String(tampon ?? '');
  if (tamponComplet(t)) return t;
  const sansPoint = t.replace(/\.$/, '');
  return tamponComplet(sansPoint) ? sansPoint : '';
}

/** Pavé de chiffres : lignes de touches { t: texte affiché, v: valeur ou action, l: largeur (1 par défaut) }. */
export const PAVE = [
  [{ t: '7', v: '7' }, { t: '8', v: '8' }, { t: '9', v: '9' }, { t: '⌫', v: 'retour', a: true }],
  [{ t: '4', v: '4' }, { t: '5', v: '5' }, { t: '6', v: '6' }, { t: '±', v: '-', a: true }],
  [{ t: '1', v: '1' }, { t: '2', v: '2' }, { t: '3', v: '3' }, { t: '.', v: '.' }],
  [{ t: '0', v: '0', l: 2 }, { t: 'OK', v: 'ok', l: 2, a: true }],
];

const touches = (texte) => [...texte].map((c) => ({ t: c, v: c }));

/** Dispositions du clavier de texte (AZERTY suisse) : lettres (minuscules), majuscules (via ⇧) et symboles. */
export const COUCHES_TEXTE = {
  lettres: [
    touches('1234567890'),
    touches('azertyuiop'),
    touches('qsdfghjklm'),
    [{ t: '⇧', v: 'maj', l: 1.5, a: true }, ...touches('wxcvbn'), { t: '⌫', v: 'retour', l: 1.5, a: true }],
    [{ t: '?123', v: 'symboles', l: 1.5, a: true }, ...touches('éèàçù'), { t: 'espace', v: ' ', l: 3 }, { t: '◀', v: 'gauche', a: true }, { t: '▶', v: 'droite', a: true }, { t: 'OK', v: 'ok', l: 1.5, a: true }],
  ],
  symboles: [
    touches('1234567890'),
    touches('@#€%&*-+()'),
    touches('!?"\':;/\\_='),
    [{ t: 'ABC', v: 'lettres', l: 1.5, a: true }, ...touches('.,²°êâôîû'), { t: '⌫', v: 'retour', l: 1.5, a: true }],
    [{ t: 'espace', v: ' ', l: 6 }, { t: '◀', v: 'gauche', a: true }, { t: '▶', v: 'droite', a: true }, { t: 'OK', v: 'ok', l: 1.5, a: true }],
  ],
};

/** Le champ veut-il des chiffres ? (type number / tel, ou inputmode numeric / decimal). */
export function veutDesChiffres(type, inputmode) {
  return ['number', 'tel'].includes(type) || ['numeric', 'decimal'].includes(inputmode);
}

/** Le champ peut-il être tapé avec le clavier de Topo ? (champs de texte et de nombre, pas les cases, couleurs, dates, fichiers…) */
export function champSaisissable(element) {
  if (!element) return false;
  if (element.readOnly || element.disabled) return false;
  if (element.tagName === 'TEXTAREA') return true;
  if (element.tagName !== 'INPUT') return false;
  return ['text', 'number', 'search', 'tel', 'email', 'url', 'password', ''].includes(element.type) || element.type === undefined;
}
