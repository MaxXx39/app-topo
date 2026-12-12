// Habillage commun des PDF (0.377.0) : flèche du Nord, barre d'échelle, cartouche (avec logos et texte au-dessus) et titre,
// dessinés en vrais traits avec les mêmes fonctions que Plans de chantier (plans-chantier/feuille.js) grâce au crayon PDF.
// Réglages : ceux du projet (topo/mise-en-page.js), donnés par main.js (definirMiseEnPage). Sans réglage : l'ancien habillage.
import { crayonPdf } from './crayon-pdf.js';
import { dessinerNord, dessinerBarreEchelle, dessinerCartouche, dessinerTexteCartouche, dessinerTitrePage, adresseLogo } from '../plans-chantier/feuille.js';
import { persoPourChamps, champsDuCartouche } from '../topo/mise-en-page.js';

let fournisseur = null;
/** main.js donne la fonction qui lit les réglages du projet ouvert (ou null pour l'ancien habillage). */
export function definirMiseEnPage(fonction) {
  fournisseur = fonction;
}
/** Réglages de la mise en page commune, ou null. */
export function miseCommune() {
  try {
    return fournisseur?.() ?? null;
  } catch {
    return null;
  }
}

// Les dessins de Plans de chantier sont faits pour une toile (traits d'au moins 1 pixel) : on dessine à S pixels par mm, puis
// le crayon réduit tout de 1 / S ; un trait de 1 pixel fait alors 0,25 mm.
const S = 4;
function crayon(doc) {
  const ctx = crayonPdf(doc);
  ctx.scale(1 / S, 1 / S);
  return ctx;
}

/** Fonction « texte » attendue par les dessins de Plans de chantier (x, y en mm), écrite dans le PDF (texte net, centré en hauteur). */
function ecrivain(ctx) {
  return (t, x, y, taille, { gras = false, couleur = '#1b2b36', align = 'left' } = {}) => {
    ctx.fillStyle = couleur;
    ctx.font = `${gras ? 700 : 400} ${(taille * 0.3528 * S).toFixed(3)}px Helvetica`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x * S, y * S);
  };
}

/** Logos du cartouche pour le PDF : { src, width, height } (les data:image png / jpeg ; un logo illisible est sauté). */
export function logosPdf(doc, r) {
  const liste = [];
  for (const l of r.logos ?? []) {
    const src = adresseLogo(l);
    if (!src || !/^data:image\/(png|jpe?g)/i.test(src)) continue;
    try {
      const p = doc.getImageProperties(src);
      liste.push({ src, width: p.width, height: p.height });
    } catch {
      // logo illisible : sauté
    }
  }
  return liste;
}

/** Flèche du Nord centrée en (x, y) mm. */
export function nordCommun(doc, x, y, k, r) {
  if (!r.nord) return;
  dessinerNord(crayon(doc), { x, y, t: 12 * k * (r.nordTaille / 100) }, S, 0, r.nordStyle, r.nordCouleur);
}

/** Barre d'échelle : (x, y) = début de la barre (mm), max = longueur maxi (mm). */
export function barreCommune(doc, x, y, max, k, r, echelle) {
  if (!r.barre || !echelle) return;
  const ctx = crayon(doc);
  dessinerBarreEchelle(ctx, S, { x, y, max }, k, r, echelle, ecrivain(ctx));
}

/** Cartouche K { x, y, l, h } (et texte au-dessus dans T, ou null). champs : voir champsDuCartouche. */
export function cartoucheCommun(doc, K, T, k, r, champs) {
  if (!r.cartoucheActif) return;
  const ctx = crayon(doc);
  const texte = ecrivain(ctx);
  dessinerCartouche(ctx, S, K, k, { ...r, cartouchePerso: persoPourChamps(r.cartouchePerso, champs) }, champs, logosPdf(doc, r), texte);
  if (T) dessinerTexteCartouche(ctx, S, T, k, r.texteCartouche, texte);
  doc.setFont('helvetica', 'normal');
}

/** Bandeau du titre B { x, y, l, h }. */
export function titreCommun(doc, B, k, r, champs) {
  if (!B) return;
  const ctx = crayon(doc);
  dessinerTitrePage(ctx, S, B, k, r.titrePage, champs, ecrivain(ctx));
  doc.setFont('helvetica', 'normal');
}

/**
 * Cartouche commun en bas à droite d'une page sans colonne (liste de points, mesure rapide) : page { largeur, hauteur } (mm),
 * yLibre = bas de ce qui est déjà écrit. S'il n'y a pas la place, une page est ajoutée (même format). Sans mise en page
 * commune ou cartouche décoché : rien. cartouche : celui de l'export ({ affaire, lieu, date, titre… }).
 */
/** 0.535.0 (n° 201) : hauteur (mm) que prend le cartouche en bas de page (avec son texte et 2 mm d'écart), 0 sans cartouche. */
export function hauteurCartouchePied(page, marge = 10) {
  const r = miseCommune();
  if (!r?.cartoucheActif) return 0;
  const k = Math.max(page.largeur, page.hauteur) / 420;
  const ex = r.texteCartouche.texte.trim() ? (r.texteCartouche.texte.split('\n').length * r.texteCartouche.taille * k * 0.3528 * 1.4 + 3 * k) : 0;
  return 36 * k + ex + 2;
}

export function cartouchePiedDePage(doc, page, yLibre, cartouche, { format = 'a4', sens = 'paysage', marge = 10 } = {}) {
  const r = miseCommune();
  if (!r?.cartoucheActif) return;
  const k = Math.max(page.largeur, page.hauteur) / 420;
  const l = Math.min(page.largeur - 2 * marge, 135 * k);
  const h = 36 * k;
  const ex = r.texteCartouche.texte.trim() ? (r.texteCartouche.texte.split('\n').length * r.texteCartouche.taille * k * 0.3528 * 1.4 + 3 * k) : 0;
  if (yLibre > page.hauteur - marge - h - ex - 2) doc.addPage(format, sens === 'portrait' ? 'portrait' : 'landscape');
  const K = { x: page.largeur - marge - l, y: page.hauteur - marge - h, l, h };
  const T = ex ? { x: K.x, y: K.y - ex, l, h: ex } : null;
  cartoucheCommun(doc, K, T, k, r, champsDuCartouche(cartouche, r, `${format.toUpperCase()} ${sens}`));
}
