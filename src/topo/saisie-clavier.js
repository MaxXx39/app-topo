// Clavier de Topo pour les tablettes (0.378.0, demande du 01.12) : calculs de la saisie et dispositions des touches.
// Rien ici ne touche à la page (voir outils/clavier-tablette.js) : de petites fonctions faciles à tester.

const touches = (texte) => [...texte].map((c) => ({ t: c, v: c }));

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

/**
 * Pavé de chiffres : lignes de touches { t: texte affiché, v: valeur ou action, l: largeur (1 par défaut), a: action }.
 * 0.384.0 : touche « Calc » (calculatrice, le résultat va dans le champ).
 */
export const PAVE = [
  [{ t: '7', v: '7' }, { t: '8', v: '8' }, { t: '9', v: '9' }, { t: '⌫', v: 'retour', a: true }],
  [{ t: '4', v: '4' }, { t: '5', v: '5' }, { t: '6', v: '6' }, { t: '±', v: '-', a: true }],
  [{ t: '1', v: '1' }, { t: '2', v: '2' }, { t: '3', v: '3' }, { t: 'Calc', v: 'calc', a: true }],
  [{ t: '0', v: '0', l: 2 }, { t: '.', v: '.' }, { t: 'OK', v: 'ok', a: true }],
];

/** Pavé des numéros (affaire, n° de chantier… 0.384.0) : chiffres, espace, tiret et point ; le texte va tel quel dans le champ.
 * 0.540.0 (n° 204) : aussi « / » (Ø gaine 80/92, pente H/V 5/4). */
export const PAVE_NUMERO = [
  [{ t: '7', v: '7' }, { t: '8', v: '8' }, { t: '9', v: '9' }, { t: '⌫', v: 'retour', a: true }],
  [{ t: '4', v: '4' }, { t: '5', v: '5' }, { t: '6', v: '6' }, { t: '-', v: '-' }],
  [{ t: '1', v: '1' }, { t: '2', v: '2' }, { t: '3', v: '3' }, { t: 'espace', v: ' ', a: true }],
  [{ t: '0', v: '0' }, { t: '.', v: '.' }, { t: '/', v: '/' }, { t: 'OK', v: 'ok', a: true }],
];

/** Pavé de chiffres à droite du clavier de texte (0.384.0 : séparé des lettres, dans un cadre d'une autre couleur). */
export const PAVE_TEXTE = [touches('789'), touches('456'), touches('123'), touches('0.-')];

/**
 * Dispositions du clavier de texte (AZERTY suisse), partie lettres (le pavé de chiffres est à côté : PAVE_TEXTE) :
 * lettres (minuscules ; ⇧ = majuscule, deux appuis = verrouillé) et symboles. ◀ ▶ (curseur) et ✕ sont dans le bandeau.
 */
export const COUCHES_TEXTE = {
  lettres: [
    touches('azertyuiop'),
    touches('qsdfghjklm'),
    [{ t: '⇧', v: 'maj', l: 1.5, a: true }, ...touches('wxcvbn'), { t: '\'', v: '\'' }, { t: '⌫', v: 'retour', l: 1.5, a: true }],
    [{ t: '?123', v: 'symboles', l: 1.5, a: true }, ...touches('éèàç'), { t: 'Ø', v: 'Ø' }, { t: 'espace', v: ' ', l: 2.5 }, { t: 'OK', v: 'ok', l: 1.5, a: true }],
  ],
  symboles: [
    touches('@#€%&*+()='),
    touches('!?"\':;/\\_~'),
    [...touches(',²°êâôîû'), { t: 'Ø', v: 'Ø' }, { t: '⌫', v: 'retour', l: 1.5, a: true }],
    [{ t: 'ABC', v: 'lettres', l: 1.5, a: true }, { t: 'espace', v: ' ', l: 6 }, { t: 'OK', v: 'ok', l: 1.5, a: true }],
  ],
};

/**
 * 0.541.0 (n° 204) : clavier en page complète : la touche OK prend le nom de l'action du formulaire (« Ajouter »…) et,
 * s'il y a une case après, une touche « Suivant ▶ » est ajoutée juste avant. Rend une copie des lignes.
 */
export function touchesDuFormulaire(lignes, { action = 'OK', suivant = false } = {}) {
  const sortie = [];
  for (const ligne of lignes) {
    const ok = ligne.find((k) => k.v === 'ok');
    if (!ok) { sortie.push(ligne); continue; }
    const nom = action || 'OK';
    if (ligne.length > 5 && (suivant || nom.length > 3)) {
      // Clavier de texte : la ligne du bas est pleine : OK (et Suivant) passent sur une ligne à eux, en dessous.
      sortie.push(ligne.filter((k) => k !== ok).map((k) => (k.v === ' ' ? { ...k, l: (k.l ?? 1) + (ok.l ?? 1) } : k)));
      sortie.push([...(suivant ? [{ t: 'Suivant ▶', v: 'suivant', a: true }] : []), { ...ok, t: nom, l: 1 }]);
      continue;
    }
    const copie = [];
    for (const k of ligne) {
      if (k === ok && suivant) copie.push({ t: 'Suivant ▶', v: 'suivant', a: true, l: k.l ?? 1 });
      copie.push(k === ok ? { ...k, t: nom } : k);
    }
    sortie.push(copie);
  }
  return sortie;
}

/** Nom court d'un bouton d'action pour la touche OK (« + Ajouter le point » → « Ajouter le point ») ; vide si ce n'en est pas un. */
export function nomAction(texte) {
  const t = String(texte ?? '').replace(/\s+/g, ' ').replace(/^[+＋✓]\s*/, '').trim();
  if (!t || t.length > 22) return '';
  return /^(OK|Ajouter|Enregistrer|Enreg\.?|Valider|Créer|Renommer|Appliquer|Décaler|Calculer|Garder|Remplacer|Modifier|Poser|Lever)(?![\p{L}])/iu.test(t) ? t : '';
}

/** Délai (ms) entre deux appuis sur ⇧ pour verrouiller les majuscules. */
export const DOUBLE_APPUI_MS = 450;

/**
 * Touche ⇧ : majuscules 'non' → 'une' (la prochaine lettre) ; deux appuis rapides → 'verrou' (toutes les lettres) ;
 * un appui quand c'est verrouillé → 'non'. ecart = temps depuis l'appui d'avant sur ⇧ (ms).
 */
export function toucheMaj(etat, ecart = Infinity) {
  if (etat === 'verrou') return 'non';
  if (etat === 'une') return ecart <= DOUBLE_APPUI_MS ? 'verrou' : 'non';
  return 'une';
}

/** Majuscules après une lettre tapée : 'une' s'arrête, 'verrou' reste. */
export const majApresLettre = (etat) => (etat === 'une' ? 'non' : etat);

/**
 * Quel clavier pour ce champ ? 'pave' (nombre : pavé + calculatrice), 'numero' (chiffres seuls mais texte libre : numéro
 * d'affaire, n° de chantier…) ou 'texte'. marque = attribut data-clavier du champ ('chiffres' | 'numero' | 'texte'),
 * qui passe avant le type du champ.
 */
export function typeDeClavier(type, inputmode, marque = '') {
  if (marque === 'chiffres') return 'pave';
  if (marque === 'numero') return 'numero';
  if (marque === 'texte') return 'texte';
  return veutDesChiffres(type, inputmode) ? 'pave' : 'texte';
}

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
