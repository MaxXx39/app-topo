// Dessin d'une coupe sur un canvas (0.370.0) : pour les cadres « coupe du projet » des feuilles de Plans de chantier
// (aperçu et PDF). Même dessin que l'écran (coupes/dessin.js, mesures en mm), décalé de (ox, oy) mm, s pixels par mm.
// texte(t, x, y, taillePt, { gras, couleur, align }) : la fonction de texte de la feuille (textes gardés pour le PDF).

const PT_PAR_MM = 1 / 0.3528;

/** Dessine la coupe préparée par preparerDessinCoupe. */
export function dessinerCoupeCanvas(ctx, dessin, { ox = 0, oy = 0, s = 1, texte }) {
  const X = (x) => (ox + x) * s;
  const Y = (y) => (oy + y) * s;
  const rvb = (c) => (Array.isArray(c) ? `rgb(${c.join(',')})` : c);
  const trait = (couleur, epaisseurMm, tirets = null) => {
    ctx.strokeStyle = rvb(couleur);
    ctx.lineWidth = Math.max(0.5, epaisseurMm * s);
    ctx.setLineDash(tirets ? tirets.map((t) => t * s) : []);
  };
  const ligne = (pts, ferme = false) => {
    if (pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(X(pts[0].x), Y(pts[0].y));
    for (const p of pts.slice(1)) ctx.lineTo(X(p.x), Y(p.y));
    if (ferme) ctx.closePath();
  };
  // Le texte en SVG est posé sur sa ligne de base ; celui de la feuille est centré en hauteur : on remonte d'un tiers du corps.
  const ecrire = (t, x, y, tailleMm, options = {}) => texte?.(t, ox + x, oy + y - tailleMm * 0.35, tailleMm * PT_PAR_MM, options);
  const { cadre } = dessin;
  const xFin = dessin.cotesX.at(-1).x;
  ctx.save();
  ctx.lineJoin = 'round';
  // Quadrillage, axes, cotes
  trait('#dde2e6', 0.15);
  for (const { x } of dessin.cotesX) { ctx.beginPath(); ctx.moveTo(X(x), Y(cadre.y)); ctx.lineTo(X(x), Y(cadre.y + cadre.hauteur)); ctx.stroke(); }
  for (const { y } of dessin.cotesY) { ctx.beginPath(); ctx.moveTo(X(cadre.x), Y(y)); ctx.lineTo(X(xFin), Y(y)); ctx.stroke(); }
  trait('#1b2b36', 0.3);
  ctx.beginPath();
  ctx.moveTo(X(cadre.x), Y(cadre.y));
  ctx.lineTo(X(cadre.x), Y(cadre.y + cadre.hauteur));
  ctx.lineTo(X(xFin), Y(cadre.y + cadre.hauteur));
  ctx.stroke();
  for (const { x, texte: t } of dessin.cotesX) ecrire(t, x, cadre.y + cadre.hauteur + 3.6, 2.6, { couleur: '#5f6d77', align: 'center' });
  for (const { y, texte: t } of dessin.cotesY) ecrire(t, cadre.x - 1, y + 0.9, 2.6, { couleur: '#5f6d77', align: 'right' });
  for (const { x, texte: t } of dessin.extremites) ecrire(t, x, cadre.y - 1.5, 3.6, { gras: true, align: 'center' });
  // Profondeur, objets, tranchées et tuyaux, limites
  for (const { couleur, lignes } of dessin.arrieres ?? []) {
    ctx.globalAlpha = 0.3;
    trait(couleur, 0.4);
    for (const l of lignes) { ligne(l); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  for (const o of dessin.objets ?? []) {
    ctx.globalAlpha = o.pale ? 0.28 : 1;
    trait(o.couleur, 0.35);
    ligne(o.points, o.ferme);
    if (o.ferme) {
      ctx.fillStyle = `${o.couleur}33`;
      ctx.fill();
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const t of dessin.tuyaux ?? []) {
    if (t.forme.length > 1) { trait('#92400e', 0.3, [1, 0.6]); ligne(t.forme); ctx.stroke(); }
    trait(t.couleur, 0.35);
    ctx.beginPath();
    ctx.ellipse(X(t.cx), Y(t.cy), t.rx * s, t.ry * s, 0, 0, 2 * Math.PI);
    ctx.fillStyle = `${t.couleur}55`;
    ctx.fill();
    ctx.stroke();
  }
  trait('#65a30d', 0.5);
  for (const l of dessin.limites ?? []) { if (l.couleur) ctx.strokeStyle = l.couleur; ctx.beginPath(); ctx.moveTo(X(l.x), Y(l.y - 3)); ctx.lineTo(X(l.x), Y(l.y + 1)); ctx.stroke(); }
  // Profils des surfaces
  for (const { couleur, lignes } of dessin.courbes) {
    trait(couleur, 0.6);
    for (const l of lignes) { ligne(l); ctx.stroke(); }
  }
  // Points proches
  for (const p of dessin.points ?? []) {
    trait('#1b2b36', 0.3);
    ctx.beginPath();
    ctx.arc(X(p.x), Y(p.y), 0.9 * s, 0, 2 * Math.PI);
    ctx.fillStyle = p.posee ? '#ffffff' : '#1b2b36';
    ctx.fill();
    ctx.stroke();
    ecrire(String(p.nom ?? ''), p.x, p.y - 1.5, 2.2, { align: 'center' });
  }
  // Mesures
  for (const m of dessin.mesures ?? []) {
    trait('#1b2b36', 0.3, [1.2, 0.6]);
    ctx.beginPath();
    ctx.moveTo(X(m.x1), Y(m.y1));
    ctx.lineTo(X(m.x2), Y(m.y2));
    ctx.stroke();
    ecrire(m.texte, (m.x1 + m.x2) / 2, Math.min(m.y1, m.y2) - 1.5, 2.4, { gras: true, align: 'center' });
  }
  ctx.restore();
}
