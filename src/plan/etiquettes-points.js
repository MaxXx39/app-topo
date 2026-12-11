// 0.506.0 (n° 179) : dessin des étiquettes de points sur le plan (SVG, par-dessus tout), selon les règles
// (topo/regles-etiquettes.js). Trois styles (maquette du 10.12) :
//  A Cadre : cadre blanc bordé de noir, repère noir avec une flèche sur le point ;
//  B Trait : pas de cadre, le nom souligné, repère coudé à la couleur du point ;
//  C Bulle : le nom dans un bandeau à la couleur du point, le reste dessous, repère sans flèche.
// Chaque étiquette se déplace au doigt ou à la souris : deplacer(cle, dx, dy) garde son nouveau décalage (pixels).

const NS = 'http://www.w3.org/2000/svg';
const TAILLE = 12; // px
const INTERLIGNE = 15;
const MARGE = 4;
let contexteMesure = null;

/** Largeur d'un texte en pixels (canvas ; à défaut, une estimation). */
function largeurTexte(texte, gras) {
  if (typeof document !== 'undefined' && !contexteMesure) contexteMesure = document.createElement('canvas').getContext?.('2d') ?? null;
  if (!contexteMesure) return texte.length * TAILLE * 0.6;
  contexteMesure.font = `${gras ? 700 : 500} ${TAILLE}px system-ui, sans-serif`;
  return contexteMesure.measureText(texte).width;
}

const el = (type, attributs = {}) => {
  const e = document.createElementNS(NS, type);
  for (const [k, v] of Object.entries(attributs)) e.setAttribute(k, String(v));
  return e;
};

/** Boîte de l'étiquette (coin haut-gauche relatif au point) : { x, y, l, h, hBandeau }. */
export function boiteEtiquette(e) {
  const l = Math.max(...e.lignes.map((t, i) => largeurTexte(t, i === 0))) * 1.06 + 2 * MARGE;
  const h = e.lignes.length * INTERLIGNE + 2 * MARGE - 3;
  // L'étiquette est posée au bout du décalage : à droite du repère si on la tire à droite, sinon à gauche.
  const x = e.dx >= 0 ? e.dx : e.dx - l;
  const y = e.dy - h / 2;
  return { x, y, l, h };
}

/** Bout du repère sur l'étiquette (point du bord le plus proche du point du plan). */
function attache(b) {
  const x = Math.max(b.x, Math.min(0, b.x + b.l));
  const y = Math.max(b.y, Math.min(0, b.y + b.h));
  // Sur le bord gauche ou droit, au milieu de la hauteur (plus propre qu'un coin).
  if (x === b.x || x === b.x + b.l) return { x, y: b.y + b.h / 2 };
  return { x: b.x + b.l / 2, y };
}

/** Une étiquette dessinée (groupe placé sur le point). */
export function groupeEtiquette(e) {
  const g = el('g', { class: `etiquette-point style-${e.style}`, 'data-cle': e.cle });
  const b = boiteEtiquette(e);
  const a = attache(b);
  const repere = el('g', { class: 'repere-etiquette' });
  if (e.style === 'B') {
    // Repère coudé : du point au bout du trait souligné.
    const yTrait = b.y + MARGE + INTERLIGNE - 1;
    const xBout = e.dx >= 0 ? b.x : b.x + b.l;
    repere.append(el('polyline', { points: `0,0 ${xBout},${yTrait} ${e.dx >= 0 ? b.x + b.l : b.x},${yTrait}`, fill: 'none', stroke: e.couleur, 'stroke-width': 1.6 }));
  } else {
    repere.append(el('line', { x1: 0, y1: 0, x2: a.x, y2: a.y, stroke: e.style === 'A' ? '#111827' : e.couleur, 'stroke-width': 1.3 }));
    if (e.style === 'A') {
      // Petite flèche sur le point.
      const angle = Math.atan2(a.y, a.x);
      const p = (r, d) => `${(Math.cos(angle + d) * r).toFixed(1)},${(Math.sin(angle + d) * r).toFixed(1)}`;
      repere.append(el('polygon', { points: `0,0 ${p(8, 0.35)} ${p(8, -0.35)}`, fill: '#111827' }));
    } else repere.append(el('circle', { cx: 0, cy: 0, r: 2.5, fill: e.couleur }));
  }
  g.append(repere);
  const corps = el('g', { class: 'corps-etiquette' });
  if (e.style === 'A') corps.append(el('rect', { x: b.x, y: b.y, width: b.l, height: b.h, rx: 2, fill: '#ffffff', stroke: '#111827', 'stroke-width': 1 }));
  if (e.style === 'B') corps.append(el('rect', { x: b.x, y: b.y, width: b.l, height: b.h, fill: '#ffffff', 'fill-opacity': 0.7 }));
  if (e.style === 'C') {
    corps.append(el('rect', { x: b.x, y: b.y, width: b.l, height: b.h, rx: 4, fill: '#ffffff', stroke: e.couleur, 'stroke-width': 1.5 }));
    corps.append(el('rect', { x: b.x, y: b.y, width: b.l, height: INTERLIGNE + MARGE, rx: 4, fill: e.couleur }));
  }
  e.lignes.forEach((t, i) => {
    const texte = el('text', { x: b.x + MARGE, y: b.y + MARGE + (i + 1) * INTERLIGNE - 4, 'font-size': TAILLE, 'font-weight': i === 0 ? 700 : 500, fill: e.style === 'C' && i === 0 ? '#ffffff' : '#111827' });
    texte.textContent = t;
    corps.append(texte);
  });
  g.append(corps);
  return g;
}

/**
 * Dessine les étiquettes dans le SVG du plan. etiquettes = [{ cle, est, nord, lignes, style, couleur, dx, dy }] ;
 * versEcran(est, nord) = { x, y } ; deplacer(cle, dx, dy) est appelé à la fin d'un glisser.
 */
export function dessinerEtiquettesPoints(svg, etiquettes, versEcran, deplacer, { toucher = null, choisis = [] } = {}) {
  if (!etiquettes?.length && !choisis.length) return;
  const couche = el('g', { class: 'etiquettes-points' });
  // 0.525.0 (n° 179) : points choisis à la main, entourés pendant « Toucher des points ».
  for (const c of choisis) {
    const q = versEcran(c.est, c.nord);
    if (Number.isFinite(q.x) && Number.isFinite(q.y)) couche.append(el('circle', { class: 'point-choisi-etiquette', cx: q.x, cy: q.y, r: 13 }));
  }
  for (const e of etiquettes ?? []) {
    const q = versEcran(e.est, e.nord);
    if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) continue;
    const g = groupeEtiquette(e);
    g.setAttribute('transform', `translate(${q.x} ${q.y})`);
    // Glisser l'étiquette : le repère suit ; le plan ne bouge pas pendant ce temps.
    g.addEventListener('pointerdown', (evenement) => {
      if (evenement.button > 0) return;
      evenement.stopPropagation();
      evenement.preventDefault();
      const depart = { x: evenement.clientX, y: evenement.clientY };
      let fin = { dx: e.dx, dy: e.dy };
      g.setPointerCapture?.(evenement.pointerId);
      const bouger = (ev) => {
        ev.stopPropagation();
        fin = { dx: Math.round(e.dx + ev.clientX - depart.x), dy: Math.round(e.dy + ev.clientY - depart.y) };
        const neuf = groupeEtiquette({ ...e, ...fin });
        g.replaceChildren(...neuf.childNodes);
      };
      const lacher = (ev) => {
        ev.stopPropagation();
        g.removeEventListener('pointermove', bouger);
        g.removeEventListener('pointerup', lacher);
        g.removeEventListener('pointercancel', lacher);
        if (fin.dx !== e.dx || fin.dy !== e.dy) deplacer?.(e.cle, fin.dx, fin.dy);
        // 0.525.0 (n° 179) : un simple toucher (sans glisser) ouvre les choix de cette étiquette.
        else if (ev.type === 'pointerup') toucher?.(e.cle, ev.clientX, ev.clientY);
      };
      g.addEventListener('pointermove', bouger);
      g.addEventListener('pointerup', lacher);
      g.addEventListener('pointercancel', lacher);
    });
    // Le clic qui suit un glisser ne doit pas ouvrir la fiche d'un point dessous.
    g.addEventListener('click', (ev) => ev.stopPropagation());
    couche.append(g);
  }
  svg.append(couche);
}

/**
 * 0.525.0 (n° 179) : étiquette d'exemple (SVG en texte) pour la fenêtre des réglages : lignes, style, couleur.
 * Le point est à gauche, l'étiquette à droite, comme sur le plan.
 */
export function svgExempleEtiquette({ lignes, style, couleur }) {
  const e = { cle: 'exemple', lignes: lignes.length ? lignes : ['—'], style, couleur, dx: 34, dy: -6 };
  const b = boiteEtiquette(e);
  const svg = el('svg', { class: 'exemple-etiquette', width: Math.ceil(b.x + b.l + 24), height: Math.ceil(b.h + 28), viewBox: `-14 ${Math.floor(b.y - 8)} ${Math.ceil(b.x + b.l + 24)} ${Math.ceil(b.h + 28)}`, role: 'img', 'aria-label': 'Exemple d\'étiquette' });
  svg.append(el('circle', { cx: 0, cy: 0, r: 5, fill: couleur, stroke: '#111827', 'stroke-width': 1 }), groupeEtiquette(e));
  return svg.outerHTML;
}
