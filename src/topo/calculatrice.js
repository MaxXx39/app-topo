// Calculatrice (0.384.0, demande du 01.12) : dans le clavier de Topo (champs de nombre) et en application à part.
// Calcul d'une expression tapée, sans eval (on lit le texte nous-mêmes) : + − × ÷, parenthèses, %, √ et ² ;
// « Ans » = le dernier résultat. Pas de trigonométrie (choix de l'utilisateur). Rien ici ne touche à la page.
// Règles : × et ÷ avant + et − ; « 50% » = 0,5 (un nombre suivi de % est divisé par 100) ; « √9 » = 3, « √(9+7) » = 4 ;
// « 3² » = 9 ; « 2(3+1) » = 8 (multiplication sous-entendue) ; une parenthèse oubliée à la fin est fermée toute seule.

/** Signes reconnus (on accepte aussi * / et la virgule décimale tapés au clavier d'un PC). */
const SIGNES = new Set(['+', '-', '×', '÷', '(', ')', '%', '√', '²']);

/** Découpe le texte en morceaux : nombres et signes. Lance une Error lisible si un signe est inconnu. */
function decouper(texte, dernier) {
  const t = String(texte ?? '').replace(/\*/g, '×').replace(/\//g, '÷').replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
  const morceaux = [];
  let i = 0;
  while (i < t.length) {
    const c = t[i];
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < t.length && /[0-9.]/.test(t[j])) j++;
      const n = t.slice(i, j);
      if ((n.match(/\./g) ?? []).length > 1 || n === '.') throw new Error(`nombre mal écrit : « ${n} »`);
      morceaux.push({ n: Number(n) });
      i = j;
    } else if (t.startsWith('Ans', i)) {
      if (dernier == null || !Number.isFinite(dernier)) throw new Error('pas encore de résultat pour « Ans »');
      morceaux.push({ n: dernier });
      i += 3;
    } else if (SIGNES.has(c)) {
      morceaux.push({ s: c });
      i++;
    } else throw new Error(`signe inconnu : « ${c} »`);
  }
  return morceaux;
}

/**
 * Calcule le texte. Renvoie { ok: true, valeur } ou { ok: false, erreur } (texte en français).
 * dernier = résultat d'avant (pour « Ans »), ou null.
 */
export function calculer(texte, dernier = null) {
  let morceaux;
  try {
    morceaux = decouper(texte, dernier);
  } catch (e) {
    return { ok: false, erreur: e.message };
  }
  if (!morceaux.length) return { ok: false, erreur: 'rien à calculer' };
  let i = 0;
  const voir = () => morceaux[i];
  const estSigne = (s) => morceaux[i]?.s === s;
  // Peut-on commencer un facteur ici ? (pour la multiplication sous-entendue : « 2(3) », « 2√9 », « (1)(2) »)
  const debutFacteur = () => voir() && (voir().n !== undefined || voir().s === '(' || voir().s === '√');

  function expression() {
    let v = terme();
    while (estSigne('+') || estSigne('-')) {
      const s = voir().s;
      i++;
      const d = terme();
      v = s === '+' ? v + d : v - d;
    }
    return v;
  }
  function terme() {
    let v = facteur();
    for (;;) {
      if (estSigne('×')) { i++; v *= facteur(); } else if (estSigne('÷')) {
        i++;
        const d = facteur();
        if (d === 0) throw new Error('division par zéro');
        v /= d;
      } else if (debutFacteur()) v *= facteur();
      else return v;
    }
  }
  function facteur() {
    if (estSigne('-')) { i++; return -facteur(); }
    if (estSigne('+')) { i++; return facteur(); }
    if (estSigne('√')) {
      i++;
      const v = facteur();
      if (v < 0) throw new Error('racine d\'un nombre négatif');
      return Math.sqrt(v);
    }
    let v = premier();
    while (estSigne('²') || estSigne('%')) {
      v = voir().s === '²' ? v * v : v / 100;
      i++;
    }
    return v;
  }
  function premier() {
    const m = voir();
    if (!m) throw new Error('calcul pas terminé');
    if (m.n !== undefined) { i++; return m.n; }
    if (m.s === '(') {
      i++;
      const v = expression();
      if (estSigne(')')) i++;
      else if (i < morceaux.length) throw new Error('parenthèse mal fermée');
      return v;
    }
    throw new Error(`« ${m.s} » mal placé`);
  }

  try {
    const valeur = expression();
    if (i < morceaux.length) throw new Error(`« ${morceaux[i].s ?? morceaux[i].n} » mal placé`);
    if (!Number.isFinite(valeur)) throw new Error('résultat trop grand');
    return { ok: true, valeur };
  } catch (e) {
    return { ok: false, erreur: e.message };
  }
}

/** Résultat écrit pour un champ : point décimal, 6 décimales au plus (zéros inutiles enlevés), jamais « -0 ». */
export function formaterResultat(valeur) {
  if (!Number.isFinite(valeur)) return '';
  const v = Number(valeur.toFixed(6));
  return String(Object.is(v, -0) || v === 0 ? 0 : v);
}

/**
 * Touche de la calculatrice appliquée au texte du calcul. Touches : chiffres, '.', + - × ÷ ( ) % √ ², 'Ans',
 * 'C' (tout effacer), '⌫' (dernier signe). Renvoie le nouveau texte.
 */
export function toucheCalcul(texte, touche) {
  const t = String(texte ?? '');
  if (touche === 'C') return '';
  if (touche === '⌫') return t.endsWith('Ans') ? t.slice(0, -3) : t.slice(0, -1);
  if (t.length >= 60) return t;
  return t + touche;
}

/** Touches de la calculatrice : lignes { t: texte, v: valeur, l: largeur, a: touche d'action }. */
export const TOUCHES_CALCUL = [
  [{ t: 'C', v: 'C', a: true }, { t: '(', v: '(' }, { t: ')', v: ')' }, { t: '%', v: '%' }, { t: '⌫', v: '⌫', a: true }],
  [{ t: '7', v: '7' }, { t: '8', v: '8' }, { t: '9', v: '9' }, { t: '÷', v: '÷' }, { t: '√', v: '√' }],
  [{ t: '4', v: '4' }, { t: '5', v: '5' }, { t: '6', v: '6' }, { t: '×', v: '×' }, { t: 'x²', v: '²' }],
  [{ t: '1', v: '1' }, { t: '2', v: '2' }, { t: '3', v: '3' }, { t: '−', v: '-' }, { t: 'Ans', v: 'Ans' }],
  [{ t: '0', v: '0' }, { t: '.', v: '.' }, { t: '=', v: '=', a: true }, { t: '+', v: '+' }, { t: '±', v: '±', a: true }],
];

/** ± : change le signe du dernier nombre du calcul (« 12+3 » → « 12+(-3) » ; « -5 » → « 5 »). */
export function changerSigne(texte) {
  const t = String(texte ?? '');
  const m = t.match(/(\(-)?(\d+\.?\d*|Ans)(\))?$/);
  if (!m) return t.endsWith('-') ? t.slice(0, -1) : `${t}-`;
  const avant = t.slice(0, m.index);
  if (m[1] && m[3]) return avant + m[2];
  if (avant === '-') return m[2];
  if (avant === '') return `-${m[2]}`;
  return `${avant}(-${m[2]})`;
}
