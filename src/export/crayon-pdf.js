// Crayon PDF (0.377.0, mise en page commune des PDF, décision du 30.11 : « traits nets partout ») : un objet qui se
// comporte comme le « contexte » d'une toile (canvas 2D) mais qui écrit dans un document jsPDF, en vrais traits.
// Ainsi les dessins de Plans de chantier (cartouche, flèche du Nord, barre d'échelle, titre) servent tels quels dans les
// PDF des autres applis, nets même en zoomant. Unités : celles du document (mm) ; on dessine avec s = 1 px par mm.
// Seul ce dont ces dessins ont besoin est fait : chemins (moveTo, lineTo, arc, rect, closePath), fill, stroke, fillRect,
// strokeRect, fillText, drawImage, save / restore, translate / rotate / scale, globalAlpha, couleurs #rrggbb et rgba().
import { texteWinAnsi } from '../topo/comparaison-pdf.js';

/** Couleur CSS → { rvb: [r, v, b], alpha } (#rgb, #rrggbb, rgb(), rgba() ; sinon noir). */
export function lireCouleur(c) {
  const t = String(c ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(t)) return { rvb: [1, 3, 5].map((i) => parseInt(t.slice(i, i + 2), 16)), alpha: 1 };
  if (/^#[0-9a-f]{3}$/.test(t)) return { rvb: [1, 2, 3].map((i) => parseInt(t[i] + t[i], 16)), alpha: 1 };
  const m = t.match(/^rgba?\(([^)]+)\)$/);
  if (m) {
    const v = m[1].split(',').map((x) => Number(x.trim()));
    return { rvb: v.slice(0, 3).map((x) => Math.max(0, Math.min(255, Math.round(x || 0)))), alpha: v.length > 3 && Number.isFinite(v[3]) ? v[3] : 1 };
  }
  if (t === 'white') return { rvb: [255, 255, 255], alpha: 1 };
  return { rvb: [0, 0, 0], alpha: 1 };
}

/** Matrice 2D [a, b, c, d, e, f] (comme le canvas) : produit m × n. */
const produit = (m, n) => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];

/** Couleur d'un style : texte CSS, ou dégradé du crayon (couleur du milieu pour un linéaire, du bord pour un rond). */
function couleurDuStyle(style) {
  if (style && typeof style === 'object' && Array.isArray(style.arrets)) {
    if (!style.arrets.length) return { rvb: [0, 0, 0], alpha: 0 };
    const cible = style.sorte === 'rond' ? 1 : 0.5;
    const proche = style.arrets.reduce((m, a) => (Math.abs(a[0] - cible) < Math.abs(m[0] - cible) ? a : m));
    return lireCouleur(proche[1]);
  }
  return lireCouleur(style);
}

/** Couleur passée par un filtre « grayscale(1) brightness(0.7) » (phases assombries des plans de chantier). */
export function filtrerCouleur({ rvb, alpha }, filtre) {
  const f = String(filtre ?? '');
  let c = rvb;
  if (/grayscale/.test(f)) {
    const g = Math.round(0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]);
    c = [g, g, g];
  }
  const lum = Number((f.match(/brightness\(([\d.]+)\)/) ?? [])[1]);
  if (Number.isFinite(lum)) c = c.map((v) => Math.max(0, Math.min(255, Math.round(v * lum))));
  return { rvb: c, alpha };
}

/**
 * Crayon pour le document jsPDF « doc ». 0.468.0 (n° 139, PDF des plans de chantier en traits) : aussi découpe (clip,
 * avec save / restore du PDF), tirets, bouts et angles des traits, remplissage pair-impair, dégradés (une couleur),
 * roundRect, ellipse, strokeText (contour des textes), filtre gris, alphaGroupe (transparence d'un groupe d'objets) ;
 * une ombre floue (filter blur) n'est pas dessinée. imagesRatees : images qui n'ont pas pu être posées (autre site).
 */
export function crayonPdf(doc) {
  let m = [1, 0, 0, 1, 0, 0];
  let chemins = []; // [[ [x, y] … ], …] dans le repère de la feuille
  let courant = null;
  const pile = [];
  const etat = { fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, globalAlpha: 1, font: '10px Helvetica', textAlign: 'left', textBaseline: 'alphabetic', lineJoin: 'miter', lineCap: 'butt', filter: 'none', tirets: [] };
  const vers = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const echelleM = () => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
  const opacite = (a) => {
    if (typeof doc.GState !== 'function' || typeof doc.setGState !== 'function') return;
    doc.setGState(new doc.GState({ opacity: a, 'stroke-opacity': a }));
  };
  const couleur = (style) => filtrerCouleur(couleurDuStyle(style), etat.filter);
  const alphaTotal = (a) => a * etat.globalAlpha * (ctx.alphaGroupe ?? 1);
  /** Le chemin en cours écrit dans le PDF (moveTo / lineTo / close), sans le peindre. Renvoie faux s'il est vide. */
  const tracer = () => {
    let rien = true;
    for (const c of chemins) {
      if (c.length < 2) continue;
      doc.moveTo(c[0][0], c[0][1]);
      for (let i = 1; i < c.length; i++) doc.lineTo(c[i][0], c[i][1]);
      if (c.ferme) doc.close();
      rien = false;
    }
    return !rien;
  };

  const ctx = {
    canvas: { width: 0, height: 0 },
    estCrayon: true,
    alphaGroupe: 1,
    imagesRatees: 0,
    save() {
      pile.push({ m: [...m], etat: { ...etat, tirets: [...etat.tirets] } });
      doc.saveGraphicsState();
    },
    restore() {
      const r = pile.pop();
      if (!r) return;
      m = r.m;
      Object.assign(etat, r.etat);
      doc.restoreGraphicsState();
    },
    setTransform(a, b, c, d, e, f) {
      m = typeof a === 'object' && a ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f];
    },
    getTransform() {
      return { a: m[0], b: m[1], c: m[2], d: m[3], e: m[4], f: m[5] };
    },
    resetTransform() {
      m = [1, 0, 0, 1, 0, 0];
    },
    transform(a, b, c, d, e, f) {
      m = produit(m, [a, b, c, d, e, f]);
    },
    translate(x, y) {
      m = produit(m, [1, 0, 0, 1, x, y]);
    },
    rotate(r) {
      m = produit(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0]);
    },
    scale(x, y) {
      m = produit(m, [x, 0, 0, y, 0, 0]);
    },
    beginPath() {
      chemins = [];
      courant = null;
    },
    moveTo(x, y) {
      courant = [vers(x, y)];
      chemins.push(courant);
    },
    lineTo(x, y) {
      if (!courant) return ctx.moveTo(x, y);
      courant.push(vers(x, y));
    },
    closePath() {
      if (courant?.length) {
        courant.ferme = true;
        courant = [courant[0]];
        chemins.push(courant);
      }
    },
    rect(x, y, l, h) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + l, y);
      ctx.lineTo(x + l, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    },
    roundRect(x, y, l, h, rayons = 0) {
      const r0 = Math.max(0, Math.min(Math.abs(l) / 2, Math.abs(h) / 2, Number(Array.isArray(rayons) ? rayons[0] : rayons) || 0));
      if (!r0) return ctx.rect(x, y, l, h);
      ctx.moveTo(x + r0, y);
      ctx.arc(x + l - r0, y + r0, r0, -Math.PI / 2, 0);
      ctx.arc(x + l - r0, y + h - r0, r0, 0, Math.PI / 2);
      ctx.arc(x + r0, y + h - r0, r0, Math.PI / 2, Math.PI);
      ctx.arc(x + r0, y + r0, r0, Math.PI, (3 * Math.PI) / 2);
      ctx.closePath();
    },
    arc(x, y, r, debut, fin, inverse = false) {
      ctx.ellipse(x, y, r, r, 0, debut, fin, inverse);
    },
    ellipse(x, y, rx, ry, rotation, debut, fin, inverse = false) {
      let d = fin - debut;
      if (inverse) d = d > 0 ? d - 2 * Math.PI : d;
      else if (d < 0) d += 2 * Math.PI;
      if (Math.abs(fin - debut) >= 2 * Math.PI - 1e-9) d = inverse ? -2 * Math.PI : 2 * Math.PI;
      const n = Math.max(8, Math.ceil((Math.abs(d) / (2 * Math.PI)) * 48));
      const [cr, sr] = [Math.cos(rotation || 0), Math.sin(rotation || 0)];
      for (let i = 0; i <= n; i++) {
        const a = debut + (d * i) / n;
        const [u, v] = [rx * Math.cos(a), ry * Math.sin(a)];
        const px = x + u * cr - v * sr;
        const py = y + u * sr + v * cr;
        if (i === 0 && !courant) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    },
    createLinearGradient() {
      const g = { sorte: 'lineaire', arrets: [] };
      g.addColorStop = (o, c) => g.arrets.push([Number(o), c]);
      return g;
    },
    createRadialGradient() {
      const g = { sorte: 'rond', arrets: [] };
      g.addColorStop = (o, c) => g.arrets.push([Number(o), c]);
      return g;
    },
    createPattern() {
      // 0.471.0 (n° 139) : texture des matériaux (motif répété) : pas dessinée dans le PDF (style transparent),
      // la zone garde sa couleur unie de matériau, peinte juste avant.
      return { sorte: 'motif', arrets: [] };
    },
    clip() {
      // Découpe du PDF : elle dure jusqu'au restore() correspondant (comme sur une toile).
      if (tracer()) {
        doc.clip();
        doc.discardPath();
      }
    },
    fill(regle) {
      if (/blur/.test(etat.filter)) return; // ombre floue : pas en traits
      const { rvb, alpha } = couleur(etat.fillStyle);
      if (alphaTotal(alpha) <= 0.002) return;
      doc.setFillColor(...rvb);
      opacite(alphaTotal(alpha));
      if (tracer()) (regle === 'evenodd' ? doc.fillEvenOdd() : doc.fill());
      opacite(1);
    },
    stroke() {
      if (/blur/.test(etat.filter)) return;
      const { rvb, alpha } = couleur(etat.strokeStyle);
      if (alphaTotal(alpha) <= 0.002) return;
      const k = echelleM();
      doc.setDrawColor(...rvb);
      doc.setLineWidth(Math.max(0.05, etat.lineWidth * k));
      doc.setLineDashPattern(etat.tirets.map((t) => t * k), 0);
      doc.setLineCap({ round: 'round', square: 'projecting' }[etat.lineCap] ?? 'butt');
      doc.setLineJoin({ round: 'round', bevel: 'bevel' }[etat.lineJoin] ?? 'miter');
      opacite(alphaTotal(alpha));
      if (tracer()) doc.stroke();
      opacite(1);
      if (etat.tirets.length) doc.setLineDashPattern([], 0);
    },
    fillRect(x, y, l, h) {
      const sauf = chemins;
      const saufCourant = courant;
      ctx.beginPath();
      ctx.rect(x, y, l, h);
      ctx.fill();
      chemins = sauf;
      courant = saufCourant;
    },
    strokeRect(x, y, l, h) {
      const sauf = chemins;
      const saufCourant = courant;
      ctx.beginPath();
      ctx.rect(x, y, l, h);
      ctx.stroke();
      chemins = sauf;
      courant = saufCourant;
    },
    clearRect() {},
    setLineDash(t) {
      etat.tirets = Array.isArray(t) ? t.filter((v) => Number.isFinite(v) && v >= 0) : [];
    },
    getLineDash() {
      return [...etat.tirets];
    },
    measureText(t) {
      const { taille } = police();
      doc.setFontSize(taille);
      return { width: (doc.getTextWidth(texteWinAnsi(String(t))) * 1) / echelleM() };
    },
    fillText(t, x, y) {
      ecrire(t, x, y, false);
    },
    strokeText(t, x, y) {
      ecrire(t, x, y, true);
    },
    drawImage(image, ...args) {
      // drawImage(image, x, y), (image, x, y, l, h) ; la forme à 9 nombres (découpe de l'image) n'est pas faite.
      const [x, y] = args;
      const l = args.length >= 4 ? args[2] : (image?.naturalWidth || image?.width || 0);
      const h = args.length >= 4 ? args[3] : (image?.naturalHeight || image?.height || 0);
      try {
        const [px, py] = vers(x, y);
        const k = echelleM();
        const adresse = imagePng(image);
        const sorte = /^data:image\/jpe?g/i.test(adresse) ? 'JPEG' : 'PNG';
        opacite(alphaTotal(1));
        doc.addImage(adresse, sorte, px, py, l * k, h * k, undefined, 'FAST');
        opacite(1);
      } catch {
        // image illisible (autre site) : on n'arrête pas le PDF, l'appelant le dit
        ctx.imagesRatees += 1;
      }
    },
  };
  /** Texte plein ou en contour (halo blanc des étiquettes). */
  function ecrire(t, x, y, contour) {
    const { taille, gras } = police();
    const { rvb, alpha } = couleur(contour ? etat.strokeStyle : etat.fillStyle);
    if (alphaTotal(alpha) <= 0.002) return;
    doc.setFont('helvetica', gras ? 'bold' : 'normal');
    doc.setFontSize(taille);
    if (contour) {
      doc.setDrawColor(...rvb);
      doc.setLineWidth(Math.max(0.05, etat.lineWidth * echelleM()));
      doc.setLineJoin('round');
    } else doc.setTextColor(...rvb);
    opacite(alphaTotal(alpha));
    // 0.471.0 (n° 139) : jsPDF décale mal un texte tourné centré (il centre comme si le texte était droit) :
    // l'alignement et la ligne de base sont calculés ici, dans le repère de la toile, puis le texte part
    // « à gauche, sur sa ligne de base » au bon endroit (cotes et rayons de grue dans leur cadre).
    const texte = texteWinAnsi(String(t));
    const px0 = Number((etat.font.match(/([\d.]+)px/) ?? [])[1]) || 10;
    const largeur = doc.getTextWidth(texte) / echelleM();
    const dx = { center: -largeur / 2, right: -largeur, end: -largeur }[etat.textAlign] ?? 0;
    // Hauteurs de l'Helvetica en part de la taille : haut des capitales ≈ 0.72, bas des jambages ≈ 0.21.
    const dy = { middle: 0.36, top: 0.76, hanging: 0.76, bottom: -0.21, ideographic: -0.21 }[etat.textBaseline] ?? 0;
    const [px, py] = vers(x + dx, y + dy * px0);
    const angle = (-Math.atan2(m[1], m[0]) * 180) / Math.PI;
    doc.text(texte, px, py, { align: 'left', baseline: 'alphabetic', ...(Math.abs(angle) > 0.01 ? { angle } : {}), ...(contour ? { renderingMode: 'stroke' } : {}) });
    opacite(1);
  }
  /** Taille (points) et graisse de la police réglée (« 700 12.3px Helvetica… », px = mm ici). */
  function police() {
    const t = Number((etat.font.match(/([\d.]+)px/) ?? [])[1]) || 10;
    return { taille: (t * echelleM()) / 0.3528, gras: /\b(bold|[6-9]00)\b/.test(etat.font) };
  }
  for (const cle of Object.keys(etat)) {
    if (cle === 'tirets') continue;
    Object.defineProperty(ctx, cle, { get: () => etat[cle], set: (v) => { etat[cle] = v; }, enumerable: true });
  }
  return ctx;
}

/** Image (élément img ou toile) → adresse PNG (les logos SVG ou JPEG passent tous par une toile). */
const enPng = new WeakMap();
function imagePng(image) {
  if (typeof image === 'string') return image;
  // Logo déjà en data:image/png ou jpeg (logos livrés, logos choisis) : posé tel quel.
  if (/^data:image\/(png|jpe?g)/i.test(image?.src ?? '')) return image.src;
  if (enPng.has(image)) return enPng.get(image);
  // 0.468.0 : une grande toile (fond swisstopo et plans importés d'une page de plan de chantier) part en JPEG, bien plus léger.
  if (typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement && image.width * image.height > 250000) return image.toDataURL('image/jpeg', 0.9);
  const l = image.naturalWidth || image.width;
  const h = image.naturalHeight || image.height;
  const q = Math.min(4, 1200 / Math.max(1, l));
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.round(l * q));
  toile.height = Math.max(1, Math.round(h * q));
  toile.getContext('2d').drawImage(image, 0, 0, toile.width, toile.height);
  const adresse = toile.toDataURL('image/png');
  enPng.set(image, adresse);
  return adresse;
}
