// Levé chantier dans le plan du PDF (0.535.0, n° 201, R1) : comme à l'écran. Lignes à la couleur de leur nature (ou de
// leur type), symbole de chaque point (forme du type, couleur de la nature), chambres rondes à leur Ø (ou 60 cm) et
// ouvrages à 3 coins, tuyaux entre chambres avec flèche du sens de l'eau, texte « Ø250 PVC · 1.8 % » par tronçon, pièces
// posées (Té, Y…) et nom court des entrées / sorties le long du tuyau. Les données viennent de main.js (chantiersPourPdf).
import { cheminForme, formeEnTrait } from '../plan/formes.js';

/** « #rrggbb » → [r, v, b] (gris si illisible). */
export function rvb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex ?? '').trim());
  if (!m) return [75, 85, 99];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Tracé SVG (commandes M, L, Q, A, Z en coordonnées absolues, comme cheminForme) → morceaux de polyligne
 * [{ points: [[x, y], …], ferme }]. Les courbes (Q) et les arcs (A) sont découpés en petits segments.
 */
export function traitsDuChemin(d) {
  const jetons = String(d ?? '').match(/[MLQAZ]|-?\d*\.?\d+(?:e-?\d+)?/gi) ?? [];
  const morceaux = [];
  let courant = null;
  let i = 0;
  const nombre = () => Number(jetons[i++]);
  let x = 0, y = 0;
  while (i < jetons.length) {
    const c = jetons[i++];
    if (c === 'M') {
      x = nombre(); y = nombre();
      courant = { points: [[x, y]], ferme: false };
      morceaux.push(courant);
    } else if (c === 'L') {
      x = nombre(); y = nombre();
      courant?.points.push([x, y]);
    } else if (c === 'Q') {
      const [qx, qy, fx, fy] = [nombre(), nombre(), nombre(), nombre()];
      for (let k = 1; k <= 6; k += 1) {
        const t = k / 6;
        courant?.points.push([(1 - t) ** 2 * x + 2 * (1 - t) * t * qx + t * t * fx, (1 - t) ** 2 * y + 2 * (1 - t) * t * qy + t * t * fy]);
      }
      x = fx; y = fy;
    } else if (c === 'A') {
      const [rx, ry, , grand, sens, fx, fy] = [nombre(), nombre(), nombre(), nombre(), nombre(), nombre(), nombre()];
      for (const p of pointsDeLArc(x, y, rx, ry, grand, sens, fx, fy)) courant?.points.push(p);
      x = fx; y = fy;
    } else if (c === 'Z' || c === 'z') {
      if (courant) courant.ferme = true;
    }
  }
  return morceaux.filter((m) => m.points.length >= 2);
}

/** Points d'un arc SVG (rayons égaux, sans rotation), du point (x1, y1) exclu au point (x2, y2) inclus. */
function pointsDeLArc(x1, y1, rx, ry, grand, sens, x2, y2) {
  const r = Math.max(rx, ry, 1e-9);
  const dx = (x2 - x1) / 2, dy = (y2 - y1) / 2;
  const d2 = dx * dx + dy * dy;
  const rr = Math.max(r, Math.sqrt(d2));
  const h = Math.sqrt(Math.max(0, rr * rr - d2));
  const longueur = Math.sqrt(d2) || 1;
  // Centre : de part et d'autre de la corde, selon les drapeaux « grand arc » et « sens ».
  const signe = grand === sens ? -1 : 1;
  const cx = (x1 + x2) / 2 + (signe * h * -dy) / longueur;
  const cy = (y1 + y2) / 2 + (signe * h * dx) / longueur;
  let a1 = Math.atan2(y1 - cy, x1 - cx);
  let a2 = Math.atan2(y2 - cy, x2 - cx);
  if (sens && a2 < a1) a2 += 2 * Math.PI;
  if (!sens && a2 > a1) a2 -= 2 * Math.PI;
  if (Math.abs(a2 - a1) < 1e-9) a2 = a1 + (sens ? 2 : -2) * Math.PI;
  const n = Math.max(4, Math.ceil(Math.abs(a2 - a1) / (Math.PI / 12)));
  const points = [];
  for (let k = 1; k <= n; k += 1) {
    const a = a1 + ((a2 - a1) * k) / n;
    points.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  return points;
}

/** Polyligne (ouverte ou fermée) au crayon courant ; plein = remplie à la couleur de remplissage courante. */
function polyligne(doc, points, ferme, plein = false) {
  if (points.length < 2) return;
  const [x0, y0] = points[0];
  const ecarts = points.slice(1).map(([x, y], k) => [x - points[k][0], y - points[k][1]]);
  doc.lines(ecarts, x0, y0, [1, 1], plein ? 'F' : 'S', ferme);
}

/**
 * Symbole d'un point : forme du type (rond, carré, grille, arbre…) centrée en (x, y) mm, « rayon » r mm, à la couleur
 * donnée (liseré blanc autour des formes pleines, comme à l'écran).
 */
export function dessinerFormePdf(doc, forme, x, y, r, couleur) {
  const c = rvb(couleur);
  const trait = formeEnTrait(forme) || forme === 'rond-vide';
  doc.setDrawColor(...c);
  doc.setFillColor(...c);
  doc.setLineWidth(0.18);
  const d = cheminForme(forme ?? '', x, y, r);
  if (d === null) {
    if (trait) doc.circle(x, y, r, 'S');
    else doc.circle(x, y, r, 'F');
    return;
  }
  for (const m of traitsDuChemin(d)) polyligne(doc, m.points, m.ferme, !trait && m.ferme);
}

/**
 * Lignes, ouvrages et tuyaux des levés chantier cochés. chantiers : [{ lignes: [{ sommets: [{ est, nord }], couleur }],
 * formes: (formesDuChantier) [{ est, nord, rayon, couleur } | { coins, couleur } | { tuyau, couleur, noms }] }].
 * versPapier : { est, nord } → { x, y } mm ; echelle : 1:echelle.
 */
export function dessinerChantierPdf(doc, chantiers, versPapier, echelle) {
  const mmParMetre = 1000 / echelle;
  for (const ch of chantiers ?? []) {
    for (const ligne of ch.lignes ?? []) {
      doc.setDrawColor(...rvb(ligne.couleur));
      doc.setLineWidth(0.3);
      const pts = ligne.sommets.map(versPapier).map(({ x, y }) => [x, y]);
      if (ligne.tirets) doc.setLineDashPattern([1.2, 0.8], 0); // 0.539.0 (n° 203) : caniveaux en tirets
      polyligne(doc, pts, ligne.fermee);
      if (ligne.tirets) doc.setLineDashPattern([], 0);
    }
    for (const f of (ch.formes ?? []).filter((f) => !f.tuyau)) {
      doc.setDrawColor(...rvb(f.couleur));
      doc.setLineWidth(0.25);
      if (f.coins) polyligne(doc, f.coins.map(versPapier).map(({ x, y }) => [x, y]), f.coins.length > 2);
      else {
        const { x, y } = versPapier(f);
        doc.circle(x, y, Math.max(0.6, (f.rayon ?? 0.3) * mmParMetre), 'S');
      }
    }
    for (const f of (ch.formes ?? []).filter((f) => f.tuyau)) dessinerTuyauPdf(doc, f, versPapier);
  }
}

/**
 * 0.539.0 (n° 203) : texte d'un tuyau centré sur « centre » (mm), tourné dans le sens centre → vers, jamais à l'envers,
 * 0,8 mm au-dessus du trait (comme à l'écran).
 */
function texteLeLongPdf(doc, texte, centre, vers) {
  let a = Math.atan2(vers.y - centre.y, vers.x - centre.x);
  if (!Number.isFinite(a)) a = 0;
  if (a > Math.PI / 2) a -= Math.PI;
  if (a < -Math.PI / 2) a += Math.PI;
  const largeur = doc.getTextWidth(texte);
  const u = { x: Math.cos(a), y: Math.sin(a) }, n = { x: Math.sin(a), y: -Math.cos(a) };
  doc.text(texte, centre.x - u.x * largeur / 2 + n.x * 0.8, centre.y - u.y * largeur / 2 + n.y * 0.8, { angle: (-a * 180) / Math.PI });
}

/** Un tuyau entre deux chambres : tracé, flèche et texte par tronçon, pièces, noms courts des bouts. */
function dessinerTuyauPdf(doc, forme, versPapier) {
  const t = forme.tuyau;
  const c = rvb(forme.couleur);
  const pts = t.sommets.map(versPapier);
  doc.setDrawColor(...c);
  doc.setLineWidth(0.4);
  polyligne(doc, pts.map(({ x, y }) => [x, y]), false);
  doc.setFontSize(5.5);
  for (const tr of t.troncons?.length ? t.troncons : [t]) {
    if (tr.fleche) {
      const f = versPapier(tr.fleche);
      const v = versPapier(tr.fleche.vers);
      const a = Math.atan2(v.y - f.y, v.x - f.x);
      const tourne = (px, py) => [f.x + px * Math.cos(a) - py * Math.sin(a), f.y + px * Math.sin(a) + py * Math.cos(a)];
      doc.setFillColor(...c);
      polyligne(doc, [tourne(1.6, 0), tourne(-1.1, -1), tourne(-0.4, 0), tourne(-1.1, 1)], true, true);
      if (tr.texte) {
        if (tr.contrePente) doc.setTextColor(220, 38, 38); // 0.537.0 (R32) : contre-pente en rouge
        else doc.setTextColor(17, 24, 39);
        texteLeLongPdf(doc, tr.texte, f, v);
      }
    } else if (tr.texte) {
      const m = tr.milieu ? versPapier(tr.milieu) : pts[Math.floor((pts.length - 1) / 2)];
      const k = Math.max(0, Math.floor((pts.length - 1) / 2));
      const b = pts[Math.min(pts.length - 1, k + 1)] ?? pts[k];
      doc.setTextColor(17, 24, 39);
      texteLeLongPdf(doc, tr.texte, m, { x: m.x + (b.x - pts[k].x), y: m.y + (b.y - pts[k].y) });
    }
  }
  // Noms courts (S1, E2…) le long du tuyau, au départ de chaque chambre, jamais à l'envers.
  doc.setFontSize(4.5);
  for (const [nom, i, j] of [[forme.noms?.debut, 0, 1], [forme.noms?.fin, pts.length - 1, pts.length - 2]]) {
    if (!nom || !pts[j]) continue;
    const a = pts[i], b = pts[j];
    const longueur = Math.hypot(b.x - a.x, b.y - a.y);
    if (longueur < 5) continue;
    let angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    const recule = angle > 90 || angle < -90;
    if (recule) angle += 180;
    const x = a.x + ((b.x - a.x) / longueur) * 2.8, y = a.y + ((b.y - a.y) / longueur) * 2.8;
    doc.setTextColor(...c);
    doc.text(nom, x, y - 0.5, { angle: -angle, align: recule ? 'right' : 'left' });
  }
  for (const piece of t.pieces ?? []) {
    const p = versPapier(piece);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...c);
    doc.setLineWidth(0.25);
    doc.circle(p.x, p.y, 1.4, 'FD');
    doc.setFontSize(4.5);
    doc.setTextColor(17, 24, 39);
    doc.text(piece.lettre, p.x, p.y + 0.6, { align: 'center' });
  }
  doc.setTextColor(17, 24, 39);
}

/**
 * Légende des types levés (R3), dans la colonne de droite à la place du cadre « Volumes » d'un levé sans stock.
 * types : [{ texte, forme, couleur, ligne }] ; renvoie le y sous la légende.
 */
export function dessinerLegendeTypesPdf(doc, types, x, y, largeur) {
  // 0.539.0 (n° 203, « réduire la légende ») : plus petite (6 pt, 3,2 mm par ligne) et sur 2 colonnes au-delà de 6 types.
  doc.setFontSize(6);
  const colonnes = types.length > 6 ? 2 : 1;
  const largeurColonne = largeur / colonnes;
  const parColonne = Math.ceil(types.length / colonnes);
  const pas = 3.2;
  types.forEach((t, i) => {
    const xc = x + Math.floor(i / parColonne) * largeurColonne;
    const yc = y + (i % parColonne) * pas;
    if (yc > 150) return;
    if (t.ligne) {
      doc.setDrawColor(...rvb(t.couleur));
      doc.setLineWidth(0.5);
      if (t.tirets) doc.setLineDashPattern([1.2, 0.8], 0);
      doc.line(xc, yc - 1, xc + 5, yc - 1);
      if (t.tirets) doc.setLineDashPattern([], 0);
    } else dessinerFormePdf(doc, t.forme ?? '', xc + 2.5, yc - 1, 0.9, t.couleur);
    doc.setTextColor(17, 24, 39);
    doc.text(doc.splitTextToSize(t.texte, largeurColonne - 8)[0] ?? '', xc + 7, yc);
  });
  return y + parColonne * pas + 1;
}
