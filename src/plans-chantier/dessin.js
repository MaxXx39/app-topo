// Plans de chantier (0.289.0) : dessin des éléments sur un canvas, le même pour l'écran, l'aperçu de la feuille et le
// PDF (la feuille est dessinée comme l'écran, à l'échelle choisie). Zones, lignes à motifs, pistes, flèches, textes,
// symboles (blocs modernisés : matériaux, lustre, ombres), grues (flèche, châssis, rayon d'action) et base-vie à étage.
//
// d (contexte de dessin) : { ctx, vue (voir plan/vue.js), pc (plan de chantier), bib (bibliothèque de symboles),
//   mm : pixels pour 1 mm de papier }. Le ctx est déjà réglé en pixels CSS (densité comprise).
import { versEcran } from '../plan/vue.js';
import {
  couleurObjet, styleLigne, pointeDeFleche, positionsLeLong, placeTexteFleche, morceauxAvecTrous, contourZoneMm, opaciteZone,
  geometrieCotation, lignesDuTexte, dimensionsFleche, centreZone, texteSurface, texteSymbolesM, texteDuBlocM, anneauxDuTas, volumeDuTas, TAS_HAUTEUR, TAS_TALUS,
  hachureZone, hachureDeLaZone, tiretsContour, ancreEtiquette,
} from '../topo/plan-chantier.js';
import { textureMateriau } from './textures.js';
import { grueDeLObjet, symboleDeLObjetPose } from '../topo/grue-mobile.js';
import { nuance, primitivesEtage, boiteSymbole, echelleDeLObjet, coteChassis } from '../topo/symboles.js';
import { chassisDeLaGrue } from '../topo/pied-grue-2d.js';
import { fondationGenerique } from '../topo/grue-fiche.js';
import { secteursInterdits, azimutDe, centreDansDisque } from '../topo/survol-grue.js';
import { primitivesRecolorees } from '../topo/couleur-bloc.js';
import { VOIE_NORMALE, profilVoie } from '../topo/voie-ferree.js';

const ecranDe = (d) => ([e, n]) => versEcran(e, n, d.vue);

// 0.299.0 : hachures des zones, gardées tant que la zone et ses réglages ne changent pas (le plan se redessine souvent).
const memoHachures = new WeakMap();
function hachuresMemo(pc, o) {
  const r = hachureDeLaZone(pc, o);
  if (!r) return null;
  const cle = JSON.stringify([o.points, r]);
  const m = memoHachures.get(o);
  if (m?.cle === cle) return m.h;
  const h = hachureZone(o.points, r);
  memoHachures.set(o, { cle, h });
  return h;
}

/** Dessine les hachures d'une zone (traits ou points), de la couleur choisie (sinon celle de la zone). */
function dessinerHachures(d, o, couleur) {
  const h = hachuresMemo(d.pc, o);
  if (!h) return;
  const { ctx } = d;
  const ecran = ecranDe(d);
  ctx.save();
  ctx.setLineDash([]);
  ctx.strokeStyle = o.hachure.couleur || couleur;
  ctx.fillStyle = o.hachure.couleur || couleur;
  ctx.lineWidth = Math.max(0.6, 0.18 * d.mm);
  ctx.lineCap = 'butt';
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of h.segments) {
    const a = ecran([x1, y1]);
    const b = ecran([x2, y2]);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  if (h.points.length) {
    const r = Math.max(0.8, 0.25 * d.mm);
    ctx.beginPath();
    for (const p of h.points) {
      const q = ecran(p);
      ctx.moveTo(q.x + r, q.y);
      ctx.arc(q.x, q.y, r, 0, 2 * Math.PI);
    }
    ctx.fill();
  }
  ctx.restore();
}

function chemin(d, pts, ferme) {
  const ecran = ecranDe(d);
  d.ctx.beginPath();
  pts.forEach((p, i) => {
    const q = ecran(p);
    if (i) d.ctx.lineTo(q.x, q.y);
    else d.ctx.moveTo(q.x, q.y);
  });
  if (ferme) d.ctx.closePath();
}

/** Arrondi des coins d'une plaque (0.320.2) : 'normal' (avant), 'peu' (départ), 'carre'. Rayon = fraction de la hauteur. */
export function rayonArrondi(a) {
  return a === 'normal' ? 0.35 : a === 'carre' ? 0 : 0.12;
}

/**
 * Plaque à plusieurs lignes (0.295.1) : styles[i] = { g (gras), s (souligné) } pour la ligne i. Renvoie { w, h } (px).
 */
export function plaqueMulti(ctx, lignes, x, y, h, couleurTexte, styles = [], nu = false, arrondi = 'peu', sansBord = false) {
  const interligne = h * 1.25;
  const police = (i) => `${styles[i]?.g ? 800 : 500} ${h}px system-ui, sans-serif`;
  let largeur = 0;
  lignes.forEach((l, i) => {
    ctx.font = police(i);
    largeur = Math.max(largeur, ctx.measureText(l).width);
  });
  const w = largeur + h * 0.7;
  const H = lignes.length * interligne + h * 0.4;
  if (!nu) { // 0.318.0 : « sans cadre ni fond » = le texte nu
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = 'rgba(43,52,64,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - H / 2, w, H, h * rayonArrondi(arrondi));
    ctx.fill();
    if (!sansBord) ctx.stroke();
  }
  ctx.fillStyle = couleurTexte;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lignes.forEach((l, i) => {
    const yy = y - H / 2 + h * 0.2 + interligne * (i + 0.5);
    ctx.font = police(i);
    ctx.fillText(l, x, yy);
    if (styles[i]?.s) {
      const lw = ctx.measureText(l).width;
      ctx.strokeStyle = couleurTexte;
      ctx.lineWidth = Math.max(1, h * 0.07);
      ctx.beginPath();
      ctx.moveTo(x - lw / 2, yy + h * 0.48);
      ctx.lineTo(x + lw / 2, yy + h * 0.48);
      ctx.stroke();
    }
  });
  return { w, h: H };
}

/** Plaque blanche arrondie avec un texte centré en (x, y) (texte de plan, surface d'une zone). */
export function plaque(ctx, texte, x, y, h, poids = 600, couleurTexte = '#1b2b36', nu = false, arrondi = 'peu', sansBord = false) {
  ctx.font = `${poids} ${h}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(texte).width + h * 0.7;
  if (!nu) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = 'rgba(43,52,64,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h * 0.68, w, h * 1.36, h * rayonArrondi(arrondi));
    ctx.fill();
    if (!sansBord) ctx.stroke();
  }
  ctx.fillStyle = couleurTexte;
  ctx.fillText(texte, x, y + h * 0.04);
  return { w, h: h * 1.36 };
}

/**
 * Tas de stock (0.292.0) : le contour décalé vers l'intérieur de largeur = hauteur × talus (6 anneaux, de plus en plus
 * clairs vers le sommet), un éclairage du nord-ouest (clair en haut à gauche, sombre en bas à droite) et des hachures de
 * talus (traits du pied vers le sommet, un long, un court).
 */
function dessinerTas(d, o, couleur) {
  const { ctx, vue } = d;
  const { anneaux, largeur, sens } = anneauxDuTas(o.points, o.tasH, o.tasTalus ?? TAS_TALUS);
  const ecran = ecranDe(d);
  ctx.save();
  chemin(d, o.points, true);
  ctx.clip();
  // 0.296.2 : chaque anneau est un voile clair transparent (la texture et la couleur du matériau restent visibles) et
  // il n'y a plus de contours d'anneaux (les « courbes de niveau » sont supprimées) : seules les hachures de talus restent.
  anneaux.forEach((a, i) => {
    chemin(d, a, true);
    ctx.fillStyle = `rgba(255,255,255,${(0.03 + 0.1 * ((i + 1) / anneaux.length)).toFixed(3)})`;
    ctx.fill();
  });
  // Éclairage : voile clair en haut à gauche, sombre en bas à droite.
  const xs = o.points.map((p) => ecran(p).x);
  const ys = o.points.map((p) => ecran(p).y);
  const g = ctx.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
  g.addColorStop(0, 'rgba(255,255,255,0.28)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(15,23,42,0.34)');
  chemin(d, o.points, true);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  // Hachures de talus (0.297.1) : la ligne de crête est le dernier anneau (contour décalé avec ses coins droits, donc sans
  // croisement) ; les barbules partent de la crête vers le pied, une longue, une courte, sans s'approcher des coins.
  ctx.strokeStyle = nuance(couleur, -0.45);
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  const crete = anneaux.at(-1);
  if (crete?.length >= 3) {
    const pas = Math.max(1.2, 6 / vue.echelle);
    let k = 0;
    crete.forEach(([x1, y1], i) => {
      const [x2, y2] = crete[(i + 1) % crete.length];
      const c1 = ecran([x1, y1]);
      const c2 = ecran([x2, y2]);
      if (i === 0) ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      const l = Math.hypot(x2 - x1, y2 - y1);
      if (l < 1e-6) return;
      const [ux, uy] = [(x2 - x1) / l, (y2 - y1) / l];
      const [nx, ny] = [-uy * sens, ux * sens]; // vers l'intérieur : les barbules vont à l'opposé
      const marge = 0.6 * largeur;
      for (let t = marge; t < l - marge; t += pas) {
        const long = (k++ % 2 === 0 ? 0.55 : 0.3) * largeur;
        const a = ecran([x1 + ux * t, y1 + uy * t]);
        const b = ecran([x1 + ux * t - nx * long, y1 + uy * t - ny * long]);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.moveTo(c2.x, c2.y);
    });
  }
  ctx.stroke();
}

/** Dessine un élément du plan de chantier. */
/**
 * Dessine des objets dans l'ordre. Ceux qui ont un rendu de phase (estompé, assombri, couleur unique : `o.rendu`) sont
 * dessinés d'abord, par groupes de même rendu, sur une toile à part posée ensuite avec la transparence ou le gris voulu :
 * l'effet vaut pour tout le groupe (pas de double teinte aux croisements).
 */
export function dessinerObjets(d, objets) {
  const groupes = new Map();
  const normaux = [];
  // 0.378.0 : une zone « Survol interdit (grue) » se dessine par grue, dans son disque d'action (dessinerSurvolsGrues) ;
  // sans grue sur le plan, elle se dessine comme avant.
  const zonesParGrue = objets.some((o) => o.type === 'grue' && o.point && (Number(grueDeLObjet(d.bib, o)?.fleche) || 0) > 0);
  for (const o of objets) {
    if (zonesParGrue && o.type === 'zone' && o.categorie === 'survol') continue;
    if (!o.rendu) normaux.push(o);
    else {
      const cle = `${o.rendu.mode}|${o.rendu.opacite}|${o.rendu.couleur}|${o.rendu.estompe ? 1 : 0}`;
      if (!groupes.has(cle)) groupes.set(cle, []);
      groupes.get(cle).push(o);
    }
  }
  for (const liste of groupes.values()) {
    const { mode, opacite, estompe } = liste[0].rendu;
    const alphaGroupe = mode === 'estompe' || (mode === 'couleur' && estompe) ? opacite : mode === 'assombri' ? 0.8 : 1;
    if (d.ctx.estCrayon) {
      // 0.468.0 (n° 139) : PDF en traits : pas de toile à part, les objets sont dessinés transparents (et gris si assombris).
      d.ctx.save();
      d.ctx.alphaGroupe = alphaGroupe;
      if (mode === 'assombri') d.ctx.filter = 'grayscale(1) brightness(0.7)';
      for (const o of liste) dessinerObjet(d, o);
      d.ctx.alphaGroupe = 1;
      d.ctx.restore();
      continue;
    }
    const toile = document.createElement('canvas');
    toile.width = d.ctx.canvas.width;
    toile.height = d.ctx.canvas.height;
    const tctx = toile.getContext('2d');
    tctx.setTransform(d.ctx.getTransform());
    for (const o of liste) dessinerObjet({ ...d, ctx: tctx }, o);
    d.ctx.save();
    d.ctx.setTransform(1, 0, 0, 1, 0, 0);
    d.ctx.globalAlpha = alphaGroupe; // « couleur estompée » (phases précédentes, 0.353.0)
    if (mode === 'assombri') d.ctx.filter = 'grayscale(1) brightness(0.7)';
    d.ctx.drawImage(toile, 0, 0);
    d.ctx.restore();
    toile.width = 0;
  }
  for (const o of normaux) dessinerObjet(d, o);
  dessinerSurvolsGrues(d, objets);
}

/**
 * 0.376.0 : zones « Survol interdit (grue) » : « SURVOL INTERDIT » écrit dans la zone ; pour chaque grue dont la flèche
 * passerait au-dessus (ou à moins de la marge), son rayon est repassé en rouge sur le secteur interdit et les limites
 * du secteur autorisé sont tracées, avec leurs azimuts (degrés depuis le Nord).
 */
function dessinerSurvolsGrues(d, objets) {
  const zones = objets.filter((o) => o.type === 'zone' && o.categorie === 'survol' && (o.points?.length ?? 0) >= 3 && !o.rendu);
  if (!zones.length) return;
  const { ctx, vue } = d;
  const ecran = ([e, n]) => versEcran(e, n, vue);
  ctx.save();
  ctx.setLineDash([]);
  // 0.378.0 (demande du 01.12) : pour chaque grue, la zone est dessinée dans son disque d'action seulement (disque entier
  // du rayon de la flèche, contour en tirets), avec le style de la zone (couleur, opacité, hachures, contour) et son texte
  // (« Zone de non survol grue » si rien n'est tapé).
  for (const o of objets) {
    if (o.type !== 'grue' || o.rendu || !o.point) continue;
    const R = Number(grueDeLObjet(d.bib, o)?.fleche) || 0;
    if (!(R > 0)) continue;
    const c = ecran(o.point);
    const rEcran = R * vue.echelle;
    for (const z of zones) {
      const couleurZone = couleurObjet(d.pc, z);
      ctx.save();
      ctx.beginPath();
      ctx.arc(c.x, c.y, rEcran, 0, Math.PI * 2);
      ctx.clip();
      dessinerObjet(d, { ...z, etiquette: '', afficherSurface: false });
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = couleurZone;
      ctx.lineWidth = Math.max(1, 0.3 * d.mm);
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(c.x, c.y, rEcran, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      const milieu = centreDansDisque(z.points, o.point, R);
      if (!milieu) continue;
      const q = ecran(milieu);
      const texte = (z.etiquette ?? '').trim() || 'Zone de non survol grue';
      plaque(ctx, `${texte}${Number(z.marge) > 0 ? ` (marge ${Number(z.marge).toFixed(2)} m)` : ''}`, q.x, q.y, Math.max(9, 2.5 * d.mm * (d.facteurTexte ?? 1)), 800, couleurZone);
    }
  }
  const donnees = zones.map((z) => ({ points: z.points, marge: Number(z.marge) || 0 }));
  for (const o of objets) {
    if (o.type !== 'grue' || o.rendu || !o.point) continue;
    const g = grueDeLObjet(d.bib, o);
    const R = Number(g?.fleche) || 0;
    const secteurs = secteursInterdits(o.point, R, donnees);
    if (!secteurs.length) continue;
    const centre = ecran(o.point);
    const surCercle = (a) => ecran([o.point[0] + R * Math.cos((a * Math.PI) / 180), o.point[1] + R * Math.sin((a * Math.PI) / 180)]);
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = Math.max(3, 0.8 * d.mm);
    ctx.lineCap = 'round';
    for (const s of secteurs) {
      ctx.beginPath();
      for (let a = s.debut; a <= s.fin + 1e-9; a += 1) {
        const p = surCercle(a);
        if (a === s.debut) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    }
    if (secteurs.length === 1 && secteurs[0].fin - secteurs[0].debut >= 360) continue; // tout est interdit : pas de limites
    ctx.lineWidth = Math.max(1.5, 0.35 * d.mm);
    ctx.setLineDash([6, 4]);
    for (const s of secteurs) {
      for (const a of [s.debut, s.fin]) {
        const p = surCercle(a);
        ctx.beginPath();
        ctx.moveTo(centre.x, centre.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        // 0.384.0 : angles écrits seulement si la case « Angles du survol interdit » de la grue est cochée (décochée au départ)
        if (o.anglesSurvol) plaque(ctx, `${azimutDe(a).toFixed(0)}°`, p.x, p.y, Math.max(8, 2 * d.mm * (d.facteurTexte ?? 1)), 700, '#b91c1c');
      }
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

export function dessinerObjet(d, o) {
  const { ctx, vue, pc } = d;
  const couleur = couleurObjet(pc, o);
  const e = vue.echelle;
  const mm = d.mm;
  const ecran = ecranDe(d);
  ctx.setLineDash([]);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (o.type === 'symbole' || o.type === 'grue') return dessinerSymbolePose(d, o);
  if (o.type === 'zone') {
    chemin(d, o.points, true);
    ctx.globalAlpha = o.tasH > 0 ? Math.max(0.7, opaciteZone(o)) : opaciteZone(o);
    ctx.fillStyle = couleur;
    ctx.fill();
    ctx.globalAlpha = 1;
    // 0.294.1 : texture du matériau (grains, cailloux, blocs…) par-dessus la couleur du stock
    const motif = o.materiau ? textureMateriau(ctx, o.materiau) : null;
    if (motif) {
      ctx.save();
      chemin(d, o.points, true);
      ctx.clip();
      ctx.fillStyle = motif;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(0, 0, vue.largeur, vue.hauteur);
      ctx.restore();
    }
    if (o.tasH > 0) dessinerTas(d, o, couleur);
    dessinerHachures(d, o, couleur); // 0.299.0 : hachures en plus du remplissage
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(0.8, contourZoneMm(o) * mm);
    // 0.299.0 : type de trait du contour (tirets en mm de papier)
    const tirets = tiretsContour(o);
    if (tirets.length) {
      ctx.setLineDash(tirets.map((t) => Math.max(1, t * mm)));
      if (o.traitContour === 'points') ctx.lineCap = 'round';
    }
    chemin(d, o.points, true);
    ctx.stroke();
    ctx.setLineDash([]);
    // Étiquette au centre : surface et / ou hauteur du tas.
    const parties = [];
    if (o.etiquette) parties.push(o.etiquette); // 0.293.0 : texte libre de la zone ou du tas
    if (o.afficherSurface) parties.push(texteSurface(o.points));
    if (o.tasH > 0 && o.afficherHauteur) parties.push(`H ${Number(o.tasH).toFixed(1)} m`);
    if (o.tasH > 0 && o.afficherVolume) parties.push(`V ${Math.round(volumeDuTas(o.points, o.tasH, o.tasTalus ?? TAS_TALUS).volume).toLocaleString('fr-CH')} m³`);
    if (parties.length) {
      const c = ecran(ancreEtiquette(o)); // 0.320.5 : texte déplaçable par sa poignée
      plaque(ctx, parties.join(' · '), c.x, c.y, Math.min(22 * (d.facteurTexte ?? 1), Math.max(10, 3 * mm * (d.facteurTexte ?? 1))));
    }
  } else if (o.type === 'ligne') {
    dessinerLigne(ctx, o.points.map((p) => { const q = ecran(p); return [q.x, q.y]; }), styleLigne(o.style), couleur, mm, o, e);
  } else if (o.type === 'construction') {
    // Ligne de construction (0.293.0, jamais imprimée) : trait cyan en tirets, droite infinie prolongée hors de l'écran.
    const a = ecran(o.points[0]);
    const b = ecran(o.points[1]);
    const suite = o.points.length > 2 && !o.infinie ? o.points.map(ecran) : null; // 0.320.3 : polyligne de construction
    let [x1, y1, x2, y2] = [a.x, a.y, b.x, b.y];
    if (o.infinie) {
      const l = Math.hypot(x2 - x1, y2 - y1) || 1;
      const [ux, uy] = [(x2 - x1) / l, (y2 - y1) / l];
      const L = (vue.largeur + vue.hauteur) * 3;
      [x1, y1, x2, y2] = [x1 - ux * L, y1 - uy * L, x2 + ux * L, y2 + uy * L];
    }
    ctx.strokeStyle = o.coupe ? '#dc2626' : couleur; // 0.312.0 : ligne de coupe (vue de côté) en rouge, trait-point, avec A et B
    ctx.lineWidth = o.coupe ? 2 : 1;
    ctx.setLineDash(o.coupe ? [14, 4, 2, 4] : ({ continu: [], points: [1.5, 5], mixte: [14, 4, 2, 4] }[o.trait] ?? [9, 5]));
    ctx.beginPath();
    if (suite) suite.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    else {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = o.coupe ? '#dc2626' : couleur;
    if (o.coupe) {
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('A', a.x - 11, a.y - 8);
      ctx.fillText('B', b.x + 11, b.y - 8);
      ctx.textAlign = 'start';
    }
    for (const q of suite ?? [a, b]) {
      ctx.beginPath();
      ctx.moveTo(q.x - 4, q.y);
      ctx.lineTo(q.x + 4, q.y);
      ctx.moveTo(q.x, q.y - 4);
      ctx.lineTo(q.x, q.y + 4);
      ctx.stroke();
    }
  } else if (o.type === 'piste') {
    chemin(d, o.points, false);
    ctx.strokeStyle = couleur;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = Math.max(3, (o.largeur ?? 4) * e);
    ctx.lineCap = 'butt';
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.lineCap = 'round';
    chemin(d, o.points, false);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([Math.max(3, 1.5 * e), Math.max(3, 1.5 * e)]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (o.type === 'fleche') {
    const pts = o.points;
    if (pts.length < 2) return;
    const dim = dimensionsFleche(o);
    const pointe = Math.max(9 / e, dim.longueurPointe);
    const tete = pointeDeFleche(pts[pts.length - 2], pts[pts.length - 1], pointe, Math.max(dim.largeurPointe, 7 / e));
    const base = [(tete[1][0] + tete[2][0]) / 2, (tete[1][1] + tete[2][1]) / 2];
    chemin(d, [...pts.slice(0, -1), base], false);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(1.5, dim.largeur * e);
    ctx.lineCap = 'butt';
    ctx.stroke();
    ctx.lineCap = 'round';
    chemin(d, tete, true);
    ctx.fillStyle = couleur;
    ctx.fill();
    if (o.texteFleche) texteDeFleche(ctx, [...pts.slice(0, -1), base].map((q) => { const v = ecran(q); return [v.x, v.y]; }), o, couleur, Math.max(1.5, dim.largeur * e), mm);
  } else if (o.type === 'cotation') {
    const g = geometrieCotation(o);
    if (!g) return;
    ctx.strokeStyle = couleur;
    ctx.fillStyle = couleur;
    ctx.lineWidth = Math.max(0.8, 0.25 * mm);
    ctx.beginPath();
    for (const [a, b] of g.lignes) {
      const A = ecran(a);
      const B = ecran(b);
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
    }
    if (g.arc) g.arc.forEach((pt, i) => { const q = ecran(pt); if (i) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); });
    ctx.stroke();
    // Flèches aux deux bouts de la ligne de cote (taille réglable, 2,6 mm sur le papier au départ).
    const L = Math.max(5, (o.tailleFlecheMm ?? 2.6) * mm);
    const h = Math.max(9, (pc ? texteSymbolesM(pc) : 1) * e);
    const style = o.styleCote ?? 'dessus';
    const forme = o.fleche ?? 'fleche';
    // 0.317.0 : cote COURTE (la valeur ne tient pas entre les flèches) : flèches à l'extérieur, qui pointent vers les
    // traits de rappel, et valeur écrite au-delà du bout (comme dans AutoCAD) au lieu de tout recouvrir.
    // 0.320.2 : `o.coteTexte` = 'debut' écrit la valeur au-delà du premier bout ; texte « dessus » = au-dessus de la ligne.
    let courte = false;
    const rotVue = ((vue.rotation ?? 0) * Math.PI) / 180;
    let ux = 1;
    let uy = 0;
    let lc = 0;
    if (g.lignes.length === 3 && g.fleches.length === 2) {
      ctx.font = `600 ${h}px system-ui, sans-serif`;
      const largeurTexte = ctx.measureText(g.texte.t).width + h * 0.7;
      const P1 = ecran(g.fleches[0].p);
      const P2 = ecran(g.fleches[1].p);
      lc = Math.hypot(P2.x - P1.x, P2.y - P1.y);
      courte = lc > 1e-6 && largeurTexte + 2 * L + 6 > lc;
      if (courte) {
        ux = (P2.x - P1.x) / lc;
        uy = (P2.y - P1.y) / lc;
      }
    }
    for (const f of g.fleches) {
      const q = ecran(f.p);
      // 0.396.0 : direction du terrain → direction à l'écran, feuille tournée comprise (avant : les flèches ne tournaient pas avec la feuille)
      let a = Math.atan2(-f.dir[1], f.dir[0]) - rotVue;
      if (forme === 'point') {
        ctx.beginPath();
        ctx.arc(q.x, q.y, L * 0.28, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      if (forme === 'tiret') {
        const b = a + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(q.x - (L / 2) * Math.cos(b), q.y - (L / 2) * Math.sin(b));
        ctx.lineTo(q.x + (L / 2) * Math.cos(b), q.y + (L / 2) * Math.sin(b));
        ctx.lineWidth = Math.max(1.2, 0.5 * mm);
        ctx.stroke();
        ctx.lineWidth = Math.max(0.8, 0.25 * mm);
        continue;
      }
      if (courte) {
        a += Math.PI; // le corps de la flèche est dehors, la pointe touche le trait de rappel
        ctx.beginPath();
        ctx.moveTo(q.x, q.y);
        ctx.lineTo(q.x + 2.2 * L * Math.cos(a), q.y + 2.2 * L * Math.sin(a)); // petit trait qui porte la flèche
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(q.x, q.y);
      ctx.lineTo(q.x + L * Math.cos(a - 0.22), q.y + L * Math.sin(a - 0.22));
      ctx.lineTo(q.x + L * Math.cos(a + 0.22), q.y + L * Math.sin(a + 0.22));
      ctx.closePath();
      ctx.fill();
    }
    // Valeur de la même taille que le texte des symboles, le long de la ligne de cote.
    let t = ecran(g.texte.p);
    if (courte) {
      ctx.font = `600 ${h}px system-ui, sans-serif`;
      const demi = (ctx.measureText(g.texte.t).width + h * 0.7) / 2;
      const debut = o.coteTexte === 'debut';
      const bout = ecran(g.fleches[debut ? 0 : 1].p);
      const recul = (forme === 'fleche' ? 2.2 * L : L * 0.6) + demi + 4;
      const sens = debut ? -1 : 1;
      t = { x: bout.x + sens * ux * recul, y: bout.y + sens * uy * recul };
    }
    ctx.save();
    ctx.translate(t.x, t.y);
    // 0.396.0 : la valeur tourne avec la feuille (angle à l'écran), et reste jamais à l'envers
    let angTexte = g.texte.angle + (vue.rotation ?? 0);
    angTexte = ((((angTexte + 90) % 180) + 180) % 180) - 90;
    if (o.genre === 'angle') angTexte = 0; // valeur d'un angle : toujours droite
    ctx.rotate((-angTexte * Math.PI) / 180);
    // 'dessus' : posé au-dessus de la ligne (pas dessus) ; 'sur' : sur la ligne avec cadre ; 'coupee' : la ligne est cachée sous le texte.
    const dessus = style === 'dessus' || style === 'dessus-cadre';
    // 0.363.0 : valeur collée à la ligne (presque sans vide), dessus ou dessous (`o.cotePos`) ; avec cadre, un peu plus loin pour ne pas la recouvrir
    const ecart = style === 'dessus-cadre' ? h * 0.78 + 0.5 * mm : h * 0.5 + 0.25 * mm;
    const decalage = dessus && !courte && o.genre !== 'angle' ? (o.cotePos === 'dessous' ? 1 : -1) * ecart : 0;
    plaque(ctx, g.texte.t, 0, decalage, h, 600, '#1b2b36', style === 'dessus' ? true : style === 'dessus-cadre' ? false : style === 'coupee' ? false : Boolean(o.nu), o.arrondi ?? 'peu', style === 'coupee');
    ctx.restore();
  } else if (o.type === 'texte') {
    const q = ecran(o.point);
    const h = Math.max(9, (o.taille ?? 1) * e * (d.facteurTexte ?? 1)); // 0.409.0 (n° 58) : textes agrandis dans un détail
    const { w, h: hauteur, bas, ep } = plaqueTexte(ctx, o, q.x, q.y, h, couleur, e, mm);
    if (o.repere) dessinerRepere(d, o, q, w, hauteur, bas, ep);
  }
}

/** Cadres d'un texte libre (0.320.3). */
export const CADRES_TEXTE = [['arrondi', 'Arrondi'], ['carre', 'Carré'], ['rond', 'Rond (pilule)'], ['double', 'Double trait'], ['bas', 'Trait du bas seulement'], ['aucun', 'Sans cadre']];
export const ALIGNEMENTS_TEXTE = [['g', 'À gauche'], ['c', 'Centré'], ['d', 'À droite']];
/** Cadre réel d'un texte : `o.cadre`, sinon l'ancien réglage (`nu` = sans cadre, `arrondi` = coins). */
export const cadreDuTexte = (o) => o.cadre ?? (o.nu ? 'aucun' : 'arrondi');

/**
 * Texte libre complet (0.320.3) : plusieurs lignes, chacune avec son alignement (`styles[i].a` g / c / d), sa hauteur
 * (`.h`, m), sa couleur (`.k`), gras (`.g`) et souligné (`.s`) ; cadre `o.cadre`, épaisseur `o.epaisseurCadreMm` (aussi celle
 * du repère), fond blanc ou `o.fond === 'transparent'`. Renvoie { w, h, bas } (px ; bas = trait du bas, pour le repère).
 */
export function plaqueTexte(ctx, o, x, y, h, couleur, e, mm) {
  const lignes = lignesDuTexte(o.texte);
  const st = (i) => o.styles?.[i] ?? {};
  const hl = (i) => (st(i).h ? Math.max(7, st(i).h * e) : h);
  const police = (i) => `${st(i).g ? 800 : 500} ${hl(i)}px system-ui, sans-serif`;
  let largeur = 0;
  lignes.forEach((l, i) => {
    ctx.font = police(i);
    largeur = Math.max(largeur, ctx.measureText(l).width);
  });
  const hauteurs = lignes.map((l, i) => hl(i) * 1.25);
  const w = largeur + h * 0.7;
  const H = hauteurs.reduce((a, b) => a + b, 0) + h * 0.4;
  const cadre = cadreDuTexte(o);
  const ep = Math.max(0.8, (o.epaisseurCadreMm ?? 0.3) * mm);
  const x0 = x - w / 2;
  const y0 = y - H / 2;
  if (cadre !== 'aucun') {
    const rayon = cadre === 'carre' ? 0 : cadre === 'rond' ? H / 2 : h * rayonArrondi(o.arrondi);
    if (o.fond !== 'transparent' && cadre !== 'bas') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.roundRect(x0, y0, w, H, rayon);
      ctx.fill();
    }
    ctx.strokeStyle = couleur;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = ep;
    ctx.setLineDash([]);
    if (cadre === 'bas') {
      ctx.beginPath();
      ctx.moveTo(x0, y0 + H);
      ctx.lineTo(x0 + w, y0 + H);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.roundRect(x0, y0, w, H, rayon);
      ctx.stroke();
      if (cadre === 'double') {
        const g = Math.max(2.5, ep * 2.5);
        ctx.beginPath();
        ctx.roundRect(x0 + g, y0 + g, w - 2 * g, H - 2 * g, Math.max(0, rayon - g));
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.textBaseline = 'middle';
  let yy = y0 + h * 0.2;
  lignes.forEach((l, i) => {
    const a = st(i).a ?? 'c';
    const px = a === 'g' ? x0 + h * 0.35 : a === 'd' ? x0 + w - h * 0.35 : x;
    ctx.font = police(i);
    ctx.textAlign = a === 'g' ? 'left' : a === 'd' ? 'right' : 'center';
    ctx.fillStyle = st(i).k ?? couleur;
    const cy = yy + hauteurs[i] / 2;
    ctx.fillText(l, px, cy);
    if (st(i).s) {
      const lw = ctx.measureText(l).width;
      const gauche = a === 'g' ? px : a === 'd' ? px - lw : px - lw / 2;
      ctx.strokeStyle = st(i).k ?? couleur;
      ctx.lineWidth = Math.max(1, hl(i) * 0.07);
      ctx.beginPath();
      ctx.moveTo(gauche, cy + hl(i) * 0.48);
      ctx.lineTo(gauche + lw, cy + hl(i) * 0.48);
      ctx.stroke();
    }
    yy += hauteurs[i];
  });
  ctx.textAlign = 'center';
  return { w, h: H, bas: cadre === 'bas' ? { gauche: x0, droite: x0 + w, y: y0 + H } : null, ep };
}

/** Ligne de repère d'un texte : du bord de la plaque au point visé, avec une flèche ou un point au bout. */
function dessinerRepere(d, o, q, w, h, bas = null, ep = 1.2) {
  const { ctx } = d;
  const couleur = couleurObjet(d.pc ?? { couleurs: 'objets', phases: [] }, o);
  const t = ecranDe(d)(o.repere);
  const dx = t.x - q.x;
  const dy = t.y - q.y;
  const k = Math.min((w / 2) / (Math.abs(dx) || 1e-9), (h / 2) / (Math.abs(dy) || 1e-9));
  if (k >= 1) return; // le point visé est sous la plaque
  // Cadre « trait du bas » : le repère part du bout du trait du bas, du côté du point visé.
  const dep = bas ? { x: dx < 0 ? bas.gauche : bas.droite, y: bas.y } : { x: q.x + dx * k, y: q.y + dy * k };
  const echelle = o.echelleBout ?? 1;
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = ep;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(dep.x, dep.y);
  ctx.lineTo(t.x, t.y);
  ctx.stroke();
  const bout = o.repereBout ?? 'fleche';
  if (bout === 'point') {
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3 * echelle, 0, 2 * Math.PI);
    ctx.fill();
  } else if (bout === 'fleche') {
    const a = Math.atan2(t.y - dep.y, t.x - dep.x);
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.lineTo(t.x - 10 * echelle * Math.cos(a - 0.35), t.y - 10 * echelle * Math.sin(a - 0.35));
    ctx.lineTo(t.x - 10 * echelle * Math.cos(a + 0.35), t.y - 10 * echelle * Math.sin(a + 0.35));
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Ligne à l'écran (points en px) avec son style : tirets, épaisseur et motif en mm de papier (× l'échelle du motif de la
 * ligne) ; la ligne s'interrompt autour de chaque motif. pxMm = pixels pour 1 mm de papier.
 */
export function dessinerLigne(ctx, pts, style, couleur, pxMm, o = {}, pxM = null) {
  dessinerLigneBase(ctx, pts, style, couleur, pxMm, o, pxM);
  textesLeLong(ctx, pts, style, couleur, pxMm, o, pxM);
}

/**
 * Texte d'une flèche (0.400.0, demande du 02.12) : `o.texteFleche`, au milieu, `o.texteFlechePos` 'dessus' (défaut) / 'dessous'
 * / 'sur' (sur le trait, avec un liseré blanc, comme le texte d'une ligne) ; hauteur `o.texteFlecheMm` (mm sur le papier, 2,5).
 * pts = corps de la flèche à l'écran (pixels) ; epaisseur = épaisseur du trait (pixels).
 */
function texteDeFleche(ctx, pts, o, couleur, epaisseur, pxMm) {
  const taille = Math.max(7, (o.texteFlecheMm ?? 2.5) * pxMm);
  const place = placeTexteFleche(pts, epaisseur, taille, o.texteFlechePos ?? 'dessus');
  if (!place) return;
  ctx.save();
  ctx.translate(place.x, place.y);
  ctx.rotate(place.angle);
  ctx.font = `700 ${taille}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = Math.max(2, taille * 0.28);
  ctx.strokeText(o.texteFleche, 0, taille * 0.04);
  ctx.fillStyle = o.texteFlechePos === 'sur' ? '#1b2b36' : couleur;
  ctx.fillText(o.texteFleche, 0, taille * 0.04);
  ctx.restore();
}

/**
 * Texte répété le long d'une ligne (0.320.3), pour toutes les lignes : `o.texteLigne` (sinon `style.texteDefaut`, '' = aucun),
 * `o.texteTousM` (m entre deux textes, 15 au départ), `o.texteLigneMm` (hauteur sur le papier, 2,5 mm). Jamais à l'envers.
 */
function textesLeLong(ctx, pts, style, couleur, pxMm, o, pxM) {
  const texte = o.texteLigne ?? style.texteDefaut ?? '';
  if (!texte || !pxM) return;
  const tous = Math.max(1, Number(o.texteTousM ?? style.texteTousM ?? 15));
  const taille = Math.max(7, (o.texteLigneMm ?? 2.5) * pxMm);
  ctx.save();
  ctx.font = `700 ${taille}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const largeur = texte.trim() === '⚡' ? taille * 1.5 : ctx.measureText(texte).width;
  for (const r of positionsLeLong(pts, Math.max(tous * pxM, largeur * 1.3))) {
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(r.angle > Math.PI / 2 || r.angle < -Math.PI / 2 ? r.angle + Math.PI : r.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = Math.max(2, taille * 0.28);
    ctx.fillStyle = couleur;
    if (texte.trim() === '⚡') {
      // 0.320.10 : « ⚡ » = un éclair dessiné (pas l'émoji jaune), dans la couleur de la ligne
      const u = (taille * 1.5) / 12;
      ctx.beginPath();
      ctx.moveTo(1.5 * u, -6 * u);
      ctx.lineTo(-3 * u, 1 * u);
      ctx.lineTo(0.5 * u, 1 * u);
      ctx.lineTo(-1.5 * u, 7 * u);
      ctx.lineTo(4.5 * u, -1 * u);
      ctx.lineTo(1 * u, -1 * u);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
    } else {
      ctx.strokeText(texte, 0, taille * 0.04);
      ctx.fillText(texte, 0, taille * 0.04);
    }
    ctx.restore();
  }
  ctx.restore();
}

function dessinerLigneBase(ctx, pts, style, couleur, pxMm, o = {}, pxM = null) {
  // 0.320.9 : EAU, EC, EU, GAZ, ELEC, SWISSCOM = trait simple + texte le long de la ligne (même réglage que les autres lignes)
  const m = style.motif?.type === 'texte' ? null : style.motif;
  const ech = o.echelleMotif ?? 1;
  const epaisseur = Math.max(0.8, (o.epaisseurMm ?? style.epaisseurMm) * pxMm);
  if (m?.largeurM) return dessinerBande(ctx, pts, m, couleur, epaisseur, ech, pxM ?? pxMm * 5, o);
  const trace = (morceaux) => {
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur;
    ctx.setLineDash(style.tirets.map((t) => Math.max(1.5, t * pxMm)));
    for (const mo of morceaux) {
      ctx.beginPath();
      mo.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  };
  if (!m) return trace([pts]);
  const taille = Math.max(6, m.tailleMm * pxMm * ech);
  if (m.type === 'poteau') {
    trace([pts]);
    const pas = Math.max(m.pasMm * pxMm * ech, taille * 1.6);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(1, epaisseur * 0.8);
    for (const q of positionsLeLong(pts, pas, 0)) {
      ctx.save();
      ctx.translate(q.x, q.y);
      ctx.rotate(q.angle);
      ctx.fillRect(-taille * 0.2, -taille / 2, taille * 0.4, taille);
      ctx.strokeRect(-taille * 0.2, -taille / 2, taille * 0.4, taille);
      ctx.restore();
    }
    return;
  }
  ctx.font = `600 ${taille}px system-ui, sans-serif`;
  const larg = m.type === 'texte' ? ctx.measureText(m.texte).width + (m.eclair ? taille : 0) : m.type === 'double' ? taille * 2 : taille;
  const pas = Math.max(m.pasMm * pxMm * ech, larg + taille * 1.5);
  const reperes = positionsLeLong(pts, pas);
  trace(morceauxAvecTrous(pts, reperes.map((r) => r.s), larg / 2 + taille * 0.5));
  ctx.fillStyle = couleur;
  ctx.strokeStyle = couleur;
  ctx.lineWidth = Math.max(1.2, epaisseur * 0.9);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const inverse = o.sens === 'inverse';
  for (const r of reperes) {
    ctx.save();
    ctx.translate(r.x, r.y);
    const a = r.angle > Math.PI / 2 || r.angle < -Math.PI / 2 ? r.angle + Math.PI : r.angle;
    ctx.rotate(m.type === 'texte' ? a : r.angle);
    if (m.type === 'texte') {
      if (m.eclair) {
        const u = taille / 12;
        const x0 = -larg / 2;
        ctx.beginPath();
        ctx.moveTo(x0 + 6 * u, -6 * u);
        ctx.lineTo(x0 + 1.5 * u, 1 * u);
        ctx.lineTo(x0 + 5 * u, 1 * u);
        ctx.lineTo(x0 + 3 * u, 7 * u);
        ctx.lineTo(x0 + 9 * u, -1 * u);
        ctx.lineTo(x0 + 5.5 * u, -1 * u);
        ctx.closePath();
        ctx.fill();
        ctx.fillText(m.texte, taille * 0.5, taille * 0.04);
      } else ctx.fillText(m.texte, 0, taille * 0.04);
    } else {
      const demi = taille / 2;
      const chevron = (dx, sens) => {
        ctx.beginPath();
        ctx.moveTo(dx - demi * 0.55 * sens, -demi);
        ctx.lineTo(dx + demi * 0.55 * sens, 0);
        ctx.lineTo(dx - demi * 0.55 * sens, demi);
        ctx.stroke();
      };
      if (m.type === 'chevron') chevron(0, inverse ? -1 : 1);
      else {
        chevron(-demi * 0.7, -1);
        chevron(demi * 0.7, 1);
      }
    }
    ctx.restore();
  }
}

/**
 * Lignes « en bande » (0.292.0) : largeur réelle en m (largeurM × échelle du motif), qui suit l'échelle du plan :
 * glissière béton GBA (éléments de 4 m), échafaudage (travées de 2,5 m avec croisillons), filet de protection (bande
 * hachurée), barrière Heras (panneaux de 3,5 m sur pieds). pxM = pixels pour 1 m sur le terrain.
 */
/** Bords gauche et droit d'une polyligne décalée de `demi` (px), avec coins en biseau (mitre limitée). */
function bordsBande(pts, demi) {
  const L = [];
  const R = [];
  const normale = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  };
  pts.forEach((p, i) => {
    const n1 = i > 0 ? normale(pts[i - 1], p) : normale(p, pts[i + 1]);
    const n2 = i + 1 < pts.length ? normale(p, pts[i + 1]) : n1;
    let mx = n1[0] + n2[0];
    let my = n1[1] + n2[1];
    const lm = Math.hypot(mx, my);
    if (lm < 1e-6) { mx = n2[0]; my = n2[1]; } else { mx /= lm; my /= lm; }
    const k = Math.min(3, 1 / Math.max(0.2, mx * n2[0] + my * n2[1])) * demi;
    L.push([p[0] + mx * k, p[1] + my * k]);
    R.push([p[0] - mx * k, p[1] - my * k]);
  });
  return { L, R };
}

function dessinerBande(ctx, pts, m, couleur, epaisseur, ech, pxM, o) {
  const w = Math.max(3, (o?.largeurM ?? m.largeurM) * pxM * ech); // 0.294.1 : largeur réglable par élément
  const tube = (largeur, style) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = style;
    ctx.lineWidth = largeur;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.lineCap = 'round';
  };
  const reperes = positionsLeLong(pts, Math.max(4, m.elementM * pxM * ech), 0);
  const trans = (r, demi, k = 1) => {
    const [nx, ny] = [-Math.sin(r.angle), Math.cos(r.angle)];
    ctx.moveTo(r.x - nx * demi * k, r.y - ny * demi * k);
    ctx.lineTo(r.x + nx * demi * k, r.y + ny * demi * k);
  };
  ctx.setLineDash([]);
  if (m.type === 'gba') {
    tube(w + 1.6, '#334155');
    tube(w, '#c4cad0');
    tube(Math.max(1, w * 0.3), '#9aa3ab');
    ctx.beginPath();
    for (const r of reperes) trans(r, w / 2);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = Math.max(0.8, w * 0.07);
    ctx.stroke();
  } else if (m.type === 'echafaudage') {
    // 0.320.3 : bande à coins propres (biseaux aux angles), travées régulières sur chaque tronçon, un croisillon en X par
    // travée ; la couleur de la ligne s'applique au contour, aux montants et aux croisillons.
    const { L, R } = bordsBande(pts, w / 2);
    ctx.beginPath();
    L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    [...R].reverse().forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = couleur;
    ctx.fill();
    ctx.restore();
    const pas = Math.max(4, m.elementM * pxM * ech);
    const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    ctx.beginPath();
    for (let i = 0; i + 1 < pts.length; i++) {
      const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      const n = Math.max(1, Math.round(l / pas));
      for (let k = 0; k <= n; k++) {
        const a = mid(L[i], L[i + 1], k / n);
        const b = mid(R[i], R[i + 1], k / n);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        if (k < n) {
          const a2 = mid(L[i], L[i + 1], (k + 1) / n);
          const b2 = mid(R[i], R[i + 1], (k + 1) / n);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b2[0], b2[1]);
          ctx.moveTo(b[0], b[1]);
          ctx.lineTo(a2[0], a2[1]);
        }
      }
    }
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(0.7, w * 0.05);
    ctx.stroke();
    ctx.beginPath();
    L.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.moveTo(R[0][0], R[0][1]);
    R.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineWidth = Math.max(1, w * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    ctx.lineTo(R[0][0], R[0][1]);
    ctx.moveTo(L.at(-1)[0], L.at(-1)[1]);
    ctx.lineTo(R.at(-1)[0], R.at(-1)[1]);
    ctx.stroke();
  } else if (m.type === 'filet') {
    tube(w, 'rgba(47,158,85,0.28)');
    tube(Math.max(1, epaisseur), couleur);
    ctx.beginPath();
    for (const r of positionsLeLong(pts, Math.max(3, 0.4 * pxM * ech), 0)) {
      const [nx, ny] = [-Math.sin(r.angle), Math.cos(r.angle)];
      const [ux, uy] = [Math.cos(r.angle), Math.sin(r.angle)];
      ctx.moveTo(r.x - nx * (w / 2) - ux * (w / 4), r.y - ny * (w / 2) - uy * (w / 4));
      ctx.lineTo(r.x + nx * (w / 2) + ux * (w / 4), r.y + ny * (w / 2) + uy * (w / 4));
    }
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(0.6, epaisseur * 0.5);
    ctx.stroke();
  } else if (m.type === 'cloture') {
    // Clôture « comme le portail » : bande orange à croisillons (tous les 0,5 m), poteaux sombres tous les 3,5 m.
    tube(w + 1.4, '#7a4b00');
    tube(w, '#f2a20c');
    ctx.beginPath();
    for (const r of positionsLeLong(pts, Math.max(3, 0.5 * pxM * ech), 0)) {
      const [ux, uy] = [Math.cos(r.angle), Math.sin(r.angle)];
      const [nx, ny] = [-uy, ux];
      const h = w * 0.42;
      const l = Math.max(1.5, 0.25 * pxM * ech);
      ctx.moveTo(r.x - ux * l - nx * h, r.y - uy * l - ny * h);
      ctx.lineTo(r.x + ux * l + nx * h, r.y + uy * l + ny * h);
      ctx.moveTo(r.x - ux * l + nx * h, r.y - uy * l + ny * h);
      ctx.lineTo(r.x + ux * l - nx * h, r.y + uy * l - ny * h);
    }
    ctx.strokeStyle = '#7a4b00';
    ctx.lineWidth = Math.max(0.5, w * 0.12);
    ctx.stroke();
    // Plots en béton de chaque panneau, en travers de la clôture (comme la barrière Heras).
    for (const r of reperes) {
      const lg = Math.max(7, 0.9 * pxM * ech);
      const ep = Math.max(2.5, 0.22 * pxM * ech);
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      ctx.fillStyle = '#c3c9cf';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(0.6, ep * 0.12);
      ctx.beginPath();
      ctx.roundRect(-ep / 2, -lg / 2, ep, lg, ep * 0.25);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    for (const r of reperes) {
      const t = Math.max(3.5, 0.3 * pxM * ech);
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      ctx.fillStyle = '#3a3f45';
      ctx.fillRect(-t / 2, -t / 2, t, t);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.8, t * 0.18), 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }
  } else if (m.type === 'lattes') {
    // 2 lattes rouges et blanches côte à côte (bandes de 0,5 m en alternance), sur des pieds.
    const dec = w * 0.27;
    const lat = (d, sens) => {
      const dp = pts.map((q, i) => {
        const r = pts[Math.min(i + 1, pts.length - 1)];
        const t = pts[Math.max(i - 1, 0)];
        const a = Math.atan2(r[1] - t[1], r[0] - t[0]);
        return [q[0] - Math.sin(a) * d * sens, q[1] + Math.cos(a) * d * sens];
      });
      ctx.beginPath();
      dp.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineCap = 'butt';
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = w * 0.4;
      ctx.setLineDash([]);
      ctx.stroke();
      ctx.strokeStyle = '#d63a3a';
      const pas = Math.max(3, 0.5 * pxM * ech);
      ctx.setLineDash([pas, pas]);
      ctx.stroke();
      ctx.setLineDash([]);
      // 0.320.4 : plus de trait noir au milieu des lattes (demande du 25.11)
      ctx.lineCap = 'round';
    };
    for (const r of reperes) {
      const [nx, ny] = [-Math.sin(r.angle), Math.cos(r.angle)];
      ctx.beginPath();
      ctx.moveTo(r.x - nx * w * 0.55, r.y - ny * w * 0.55);
      ctx.lineTo(r.x + nx * w * 0.55, r.y + ny * w * 0.55);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = Math.max(1.2, w * 0.12);
      ctx.stroke();
    }
    lat(dec, 1);
    lat(dec, -1);
  } else if (m.type === 'pieton') {
    // Cheminement piéton : bande verte claire, bords pleins, petites flèches dans le sens du tracé.
    tube(w, 'rgba(34,197,94,0.28)');
    for (const sens of [1, -1]) {
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        const r = pts[Math.min(i + 1, pts.length - 1)];
        const t = pts[Math.max(i - 1, 0)];
        const an = Math.atan2(r[1] - t[1], r[0] - t[0]);
        const q = [x - Math.sin(an) * (w / 2) * sens, y + Math.cos(an) * (w / 2) * sens];
        if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
      });
      ctx.strokeStyle = couleur;
      ctx.lineWidth = Math.max(1, epaisseur);
      ctx.stroke();
    }
    // Un piéton qui marche (pictogramme, vu de côté) tous les 2,5 m, tourné dans le sens du tracé.
    for (const r of reperes) {
      const h = Math.max(5, w * 0.62);
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      ctx.strokeStyle = couleur;
      ctx.fillStyle = couleur;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1, h * 0.12);
      // repère : x = sens de marche, y vers le côté ; la tête est à gauche du sens de marche (y négatif à l'écran)
      ctx.beginPath();
      ctx.arc(0, -h * 0.42, h * 0.11, 0, 2 * Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.28);
      ctx.lineTo(0, h * 0.05); // tronc
      ctx.moveTo(0, -h * 0.22);
      ctx.lineTo(h * 0.2, -h * 0.02); // bras avant
      ctx.moveTo(0, -h * 0.22);
      ctx.lineTo(-h * 0.18, -h * 0.02); // bras arrière
      ctx.moveTo(0, h * 0.05);
      ctx.lineTo(h * 0.2, h * 0.4); // jambe avant
      ctx.moveTo(0, h * 0.05);
      ctx.lineTo(-h * 0.17, h * 0.4); // jambe arrière
      ctx.stroke();
      ctx.restore();
    }
  } else if (m.type === 'palplanches') {
    // Profil en créneaux le long de la ligne : haut plat, pente, bas plat, pente (un profil = elementM).
    const e = Math.max(4, m.elementM * pxM * ech);
    const fins = positionsLeLong(pts, Math.max(0.5, e / 12), 0);
    const onde = (s) => {
      const u = ((s / (2 * e)) % 1 + 1) % 1; // 0..1 sur deux profils
      if (u < 0.3) return 0.5;
      if (u < 0.5) return 0.5 - (u - 0.3) / 0.2;
      if (u < 0.8) return -0.5;
      return -0.5 + (u - 0.8) / 0.2;
    };
    ctx.beginPath();
    fins.forEach((r, i) => {
      const [nx, ny] = [-Math.sin(r.angle), Math.cos(r.angle)];
      const d = onde(r.s) * w;
      if (i) ctx.lineTo(r.x + nx * d, r.y + ny * d);
      else ctx.moveTo(r.x + nx * d, r.y + ny * d);
    });
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(1.2, epaisseur * 1.6);
    ctx.lineJoin = 'miter';
    ctx.stroke();
    ctx.lineJoin = 'round';
  } else if (m.type === 'berlinoise') {
    // Bois (blindage) entre les poteaux, puis un poteau en H (2 ailes parallèles à la ligne + l'âme) à chaque entraxe.
    tube(Math.max(1.5, w * 0.35), '#a16207');
    const h = w;
    for (const r of positionsLeLong(pts, Math.max(4, m.elementM * pxM * ech), 0)) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      ctx.fillStyle = couleur;
      const ep = Math.max(1, h * 0.12);
      ctx.fillRect(-h / 2, -h / 2, h, ep);
      ctx.fillRect(-h / 2, h / 2 - ep, h, ep);
      ctx.fillRect(-ep / 2, -h / 2, ep, h);
      ctx.restore();
    }
  } else if (m.type === 'pieux') {
    // Pieux sécants : ronds qui se recoupent ; un sur deux plus foncé (primaires / secondaires).
    const rayon = w / 2;
    positionsLeLong(pts, Math.max(3, m.elementM * pxM * ech), 0).forEach((r, i) => {
      ctx.beginPath();
      ctx.arc(r.x, r.y, rayon, 0, 2 * Math.PI);
      ctx.fillStyle = i % 2 ? 'rgba(148, 163, 184, 0.55)' : 'rgba(71, 85, 105, 0.55)';
      ctx.fill();
      ctx.strokeStyle = couleur;
      ctx.lineWidth = Math.max(0.8, epaisseur);
      ctx.stroke();
    });
  } else if (m.type === 'haie') {
    // 0.378.0 : haie = touffes rondes qui se recouvrent le long de la ligne (3 verts en alternance), petit contour sombre.
    const rayon = w / 2;
    const verts = ['#4d8f3a', '#6fae4f', '#3a7a2e'];
    const touffes = positionsLeLong(pts, Math.max(2.5, m.elementM * pxM * ech * Math.max(0.5, w / (m.largeurM * pxM * ech))), 0);
    touffes.forEach((r, i) => {
      const k = [1, 0.85, 0.95][i % 3];
      ctx.beginPath();
      ctx.arc(r.x + Math.cos(r.angle + Math.PI / 2) * rayon * 0.12 * (i % 2 ? 1 : -1), r.y + Math.sin(r.angle + Math.PI / 2) * rayon * 0.12 * (i % 2 ? 1 : -1), rayon * k, 0, 2 * Math.PI);
      ctx.fillStyle = verts[i % 3];
      ctx.fill();
      ctx.strokeStyle = '#2f5e22';
      ctx.lineWidth = Math.max(0.6, epaisseur * 0.5);
      ctx.stroke();
    });
  } else if (m.type === 'rail') {
    // 0.442.0 (n° 118) : voie ferrée vue de dessus (mesures v30, topo/voie-ferree.js) : ballast (pied puis crête),
    // traverses béton tous les 0,60 m, deux rails. u = pixels pour 1 m (la largeur de l'élément peut être changée).
    const pv = profilVoie();
    const u = w / (2 * pv.pied);
    tube(w, '#9c9488');
    tube(Math.max(2, 2 * pv.crete * u), '#bdb5a8');
    const demiT = pv.traverse * u;
    const largT = Math.max(0.8, VOIE_NORMALE.traverseLargeur * u);
    for (const r of positionsLeLong(pts, Math.max(2, VOIE_NORMALE.traverseEntraxe * u), VOIE_NORMALE.traverseEntraxe * u / 2)) {
      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.rotate(r.angle);
      ctx.fillStyle = '#8b8f93';
      ctx.fillRect(-largT / 2, -demiT, largT, 2 * demiT);
      ctx.restore();
    }
    const bords = bordsBande(pts, pv.rail * u);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(1, VOIE_NORMALE.railChampignon * u * 1.4);
    ctx.lineJoin = 'round';
    for (const cote of [bords.L, bords.R]) {
      ctx.beginPath();
      cote.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  } else if (m.type === 'heras') {
    // Treillis : trait double fin ; pieds en béton perpendiculaires à chaque joint de panneau ; croisillon par panneau.
    tube(Math.max(2, w * 0.1), '#94a3b8');
    tube(Math.max(1, epaisseur), couleur);
    for (const r of reperes) {
      const [nx, ny] = [-Math.sin(r.angle), Math.cos(r.angle)];
      ctx.beginPath();
      ctx.moveTo(r.x - nx * (w / 2), r.y - ny * (w / 2));
      ctx.lineTo(r.x + nx * (w / 2), r.y + ny * (w / 2));
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(1.4, w * 0.16);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1.5, w * 0.1), 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  void o;
}

// ------------------------------------------------------------------ Symboles

/** Chemin d'un remplissage (contours plats) dans le repère courant. */
function cheminContours(ctx, contours) {
  ctx.beginPath();
  for (const c of contours) {
    for (let i = 0; i + 1 < c.length; i += 2) (i ? ctx.lineTo(c[i], c[i + 1]) : ctx.moveTo(c[i], c[i + 1]));
    ctx.closePath();
  }
}

/** Remplissage d'une pièce selon son matériau : lustre (dégradé clair → foncé du haut gauche au bas droit). */
function styleRemplissage(ctx, p) {
  const b = p.b;
  const k = p.k;
  if (!b || ['caoutchouc', 'blanc', 'feu', 'trait'].includes(p.mat)) return k;
  if (p.mat === 'phare') {
    const cx = (b[0] + b[2]) / 2;
    const cy = (b[1] + b[3]) / 2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(b[2] - b[0], b[3] - b[1]) / 1.4 || 0.1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, k);
    return g;
  }
  const g = ctx.createLinearGradient(b[0], b[3], b[2], b[1]);
  const [clair, fonce] = { vitre: [0.6, -0.12], peinture: [0.3, -0.16], conteneur: [0.22, -0.2], metal: [0.32, -0.22], gravats: [0.15, -0.15] }[p.mat] ?? [0.15, -0.1];
  g.addColorStop(0, nuance(k, clair));
  g.addColorStop(p.mat === 'vitre' ? 0.35 : 0.45, k);
  g.addColorStop(1, nuance(k, fonce));
  return g;
}

/**
 * Dessine des primitives dans le repère du symbole (m, y vers le haut) : ctx déjà transformé (translate, rotate, scale).
 * e = pixels par m ; mm = pixels par mm de papier ; options : { ombre (px), ombreForte, couleurUnique }.
 */
export function dessinerPrimitives(ctx, prims, e, mm, options = {}) {
  const trait = Math.max(0.35, 0.09 * mm) / e; // traits fins (0,09 mm de papier)
  // Ombre douce de toute la pièce, en bas à droite (aplat flou de la silhouette).
  if (options.ombre !== false && !options.plat) {
    const flou = Math.max(1, (options.ombreForte ? 0.45 : 0.25) * e);
    const decal = (options.ombreForte ? 0.45 : 0.22);
    ctx.save();
    ctx.filter = `blur(${Math.min(14, flou).toFixed(1)}px)`;
    ctx.fillStyle = options.ombreForte ? 'rgba(15,23,42,0.42)' : 'rgba(15,23,42,0.26)';
    ctx.translate(decal, -decal);
    ctx.beginPath();
    for (const p of prims) {
      if (p.g === 'h' && !p.m && p.mat !== 'phare') for (const c of p.p) {
        for (let i = 0; i + 1 < c.length; i += 2) (i ? ctx.lineTo(c[i], c[i + 1]) : ctx.moveTo(c[i], c[i + 1]));
        ctx.closePath();
      }
    }
    ctx.fill('nonzero');
    ctx.restore();
  }
  let premier = true;
  for (const p of prims) {
    if (p.g === 'h') {
      cheminContours(ctx, p.p);
      // Ombre entre pièces : la pièce posée sur une autre lui fait une petite ombre (ombrePart).
      if (!premier && !p.m && options.ombre !== false && !options.plat && !['phare', 'feu'].includes(p.mat)) {
        ctx.save();
        ctx.translate(0.05, -0.05);
        ctx.fillStyle = 'rgba(15,23,42,0.16)';
        ctx.fill('evenodd');
        ctx.restore();
      }
      ctx.fillStyle = options.couleurUnique ?? (options.plat ? p.k : styleRemplissage(ctx, p)); // « plat » : couleur unie, ni dégradé ni ombre
      ctx.globalAlpha = p.m ? 0.4 : 1;
      ctx.fill('evenodd');
      ctx.globalAlpha = 1;
      premier = false;
    } else if (p.g === 'l') {
      ctx.beginPath();
      for (let i = 0; i + 1 < p.p.length; i += 2) (i ? ctx.lineTo(p.p[i], p.p[i + 1]) : ctx.moveTo(p.p[i], p.p[i + 1]));
      if (p.f) ctx.closePath();
      ctx.strokeStyle = options.couleurUnique ?? p.k;
      ctx.lineWidth = trait;
      ctx.stroke();
    } else if (p.g === 'c') {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
      ctx.strokeStyle = options.couleurUnique ?? p.k;
      ctx.lineWidth = trait;
      ctx.stroke();
    } else if (p.g === 't') {
      // 0.292.0 : tous les textes ont la même taille (options.texteU, en unités du symbole) et une plaque blanche.
      if (p.brut) texteBrut(ctx, p, e, options.angle ?? 0);
      else if (options.sansTexte) continue; // 0.320.3 : texte propre du bloc caché
      else texteDansSymbole(ctx, options.texteU ? { ...p, h: options.texteU } : p, e, options.angle ?? 0);
    }
  }
}

/**
 * Texte d'un symbole (repère du symbole, y vers le haut) : jamais à l'envers (angleSymbole = rotation du symbole posé, °).
 */
/** Texte d'un panneau (0.293.0) : noir, gras, taille propre, sans plaque ; jamais à l'envers. */
function texteBrut(ctx, p, e, angleSymbole) {
  if (p.h * e < 3) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  let a = p.a ?? 0;
  const total = (((a + angleSymbole) % 360) + 360) % 360;
  if (total > 90 && total < 270) a += 180;
  ctx.rotate((a * Math.PI) / 180);
  ctx.scale(1 / e, -1 / e);
  ctx.font = `700 ${(p.h * e).toFixed(2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = p.k;
  ctx.fillText(p.t, 0, 0);
  ctx.restore();
}

function texteDansSymbole(ctx, p, e, angleSymbole) {
  if (p.h * e < 3) return; // trop petit pour être lu
  ctx.save();
  ctx.translate(p.x, p.y);
  let a = p.a ?? 0;
  const total = (((a + angleSymbole) % 360) + 360) % 360;
  if (total > 90 && total < 270) a += 180;
  ctx.rotate((a * Math.PI) / 180);
  ctx.scale(1 / e, -1 / e); // en pixels : les toutes petites polices se dessinent mal
  ctx.font = `500 ${(p.h * e).toFixed(2)}px system-ui, sans-serif`;
  // Un texte retourné (lisibilité) change de côté : on le centre alors sur son point.
  const retourne = a !== (p.a ?? 0);
  ctx.textAlign = retourne ? 'center' : ['left', 'center', 'right'][p.ah ?? 0];
  ctx.textBaseline = ['alphabetic', 'bottom', 'middle', 'top'][p.av ?? 0];
  {
    // 0.292.0 : tout texte de symbole est sur une plaque blanche arrondie, légèrement transparente.
    const h = p.h * e;
    const w = ctx.measureText(p.t).width;
    const x0 = { left: 0, center: -w / 2, right: -w }[ctx.textAlign];
    const y0 = { alphabetic: -0.78 * h, bottom: -h, middle: -h / 2, top: 0 }[ctx.textBaseline];
    const m = h * 0.28;
    ctx.beginPath();
    ctx.roundRect(x0 - m, y0 - m * 0.7, w + 2 * m, h + m * 1.4, h * 0.35);
    ctx.fillStyle = 'rgba(255,255,255,0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,52,64,0.45)';
    ctx.lineWidth = Math.max(0.6, h * 0.06);
    ctx.stroke();
  }
  ctx.fillStyle = p.k;
  ctx.fillText(p.t, 0, 0);
  ctx.restore();
}

/** Pictogramme de niveau (2 conteneurs empilés, le niveau en foncé) centré en (x, y), taille t (repère y vers le haut). */
function pictoNiveau(ctx, x, y, t, etage) {
  const w = t * 1.3;
  const h = t * 0.42;
  const boite = (yy, fonce) => {
    ctx.fillStyle = fonce ? '#1e293b' : '#ffffff';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = t * 0.08;
    ctx.fillRect(x - w / 2, yy, w, h);
    ctx.strokeRect(x - w / 2, yy, w, h);
  };
  boite(y + t * 0.04, etage);
  boite(y - h - t * 0.04, !etage);
}

/** Dessine un symbole (ou une grue) posé sur le plan. */
export function dessinerSymbolePose(d, o) {
  const { ctx, vue, bib } = d;
  const k = echelleDeLObjet(o); // 0.292.0 : échelle d'un bloc (×1 = taille réelle)
  const e = vue.echelle * k; // pixels par unité du symbole
  const q = versEcran(o.point[0], o.point[1], vue);
  const rot = o.rotation ?? 0;
  const debut = () => {
    ctx.save();
    ctx.translate(q.x, q.y);
    // 0.396.0 : rotation du bloc (sens inverse des aiguilles) + celle de la feuille (versEcran tourne le terrain de +rotation) ;
    // avant « − » : sur une feuille tournée, les blocs tournaient à l'envers du plan
    ctx.rotate((-(rot + (vue.rotation ?? 0)) * Math.PI) / 180);
    ctx.scale(e, -e);
  };
  const unique = o.rendu?.mode === 'couleur' ? o.rendu.couleur : d.pc?.couleurs === 'phases' ? d.pc.phases.find((p) => p.id === o.phase)?.couleur : null;
  // 0.292.0 : texte de la même taille partout (mm sur le papier × échelle du plan), indépendante de l'échelle du bloc.
  // 0.396.0 : angle VU sur la feuille (feuille tournée comprise) pour garder les textes du bloc jamais à l'envers
  const rotEcran = rot + (vue.rotation ?? 0);
  const opts = { angle: rotEcran, plat: d.pc?.rendu3d === false, couleurUnique: unique ?? undefined, texteU: d.pc ? texteDuBlocM(d.pc, o) / k : undefined, sansTexte: Boolean(o.sansTexte) };
  if (o.type === 'grue') {
    const g = grueDeLObjet(bib, o);
    if (!g) return manquant(d, o, q);
    debut();
    const ch = chassisDeLaGrue(bib, o); // 0.290.0 : côté libre, coté — 0.431.0 : ou le pied tiré de la 3D (nouveau2D)
    // 0.374.0 : massifs ou radier sous une grue générique (comme les grues d'après fiche)
    if (o.modele === 'tour' || o.modele === 'auto' || !o.modele) {
      const fond = fondationGenerique(o, coteChassis(o.chassis) ?? (o.modele === 'auto' ? 4.2 : 4.5));
      if (fond.length) dessinerPrimitives(ctx, fond, e, d.mm, opts);
    }
    if (ch) dessinerPrimitives(ctx, ch.primitives, e, d.mm, opts);
    if (o.rayon !== false && g.rayon?.length) dessinerRayon(ctx, g, e, d.mm, rotEcran, opts.texteU, 'cercles');
    dessinerPrimitives(ctx, g.primitives, e, d.mm, { ...opts, ombreForte: true });
    // 0.294.1 : les cotes des cercles sont écrites PAR-DESSUS la grue (elles étaient cachées dessous)
    if (o.rayon !== false && g.rayon?.length) dessinerRayon(ctx, g, e, d.mm, rotEcran, opts.texteU, 'textes');
    ctx.restore();
    return;
  }
  const s = symboleDeLObjetPose(bib, o);
  if (o.etage) {
    const et = primitivesEtage(bib, o.etage.pose ?? 0);
    if (!et) return manquant(d, o, q);
    debut();
    dessinerPrimitives(ctx, et.dessous, e, d.mm, opts);
    dessinerPrimitives(ctx, et.rez, e, d.mm, opts);
    dessinerPrimitives(ctx, et.etage, e, d.mm, { ...opts, ombreForte: true });
    // Deux textes modifiables (« 1er » / « Rez » au départ) avec le pictogramme du niveau.
    const textes = o.etage.textes ?? ['1er', 'Rez'];
    const t = 0.55;
    textes.forEach((texte, i) => {
      const y = (i ? -0.55 : 0.55) + 0.12;
      const tot = (((rot % 360) + 360) % 360);
      pictoNiveau(ctx, -1.0 - t * 0.3, y, t, (tot > 90 && tot < 270) ? i !== 0 : i === 0); // le pictogramme reste lisible quand le bloc est retourné
      texteDansSymbole(ctx, { x: -0.55, y, h: opts.texteU ?? t, a: 0, t: texte, ah: 0, av: 2, k: '#0f172a' }, e, rotEcran);
    });
    ctx.restore();
    return;
  }
  if (!s) return manquant(d, o, q);
  debut();
  dessinerPrimitives(ctx, o.couleurBase ? primitivesRecolorees(s.primitives, o.couleurBase, s.cle) : s.primitives, e, d.mm, opts); // 0.380.0 : couleur de base du bloc
  // 0.294.1 : texte libre au centre d'un bloc (ex. « Bureaux » sur un conteneur), même taille que les autres textes de symboles
  // 0.320.5 : le texte se décale par sa poignée (o.decalEtiq, repère du bloc)
  const [ex, ey] = o.decalEtiq ?? [0, 0];
  if (o.etiquette) texteDansSymbole(ctx, { x: ex, y: ey, h: opts.texteU ?? 0.5, a: 0, t: o.etiquette, ah: 1, av: 2, k: '#0f172a' }, e, rotEcran);
  // 0.320.6 : texte centré sous le portail (sous le bas de sa boîte, vers le bas)
  if (o.texteSous && s.boite) texteDansSymbole(ctx, { x: (s.boite[0] + s.boite[2]) / 2, y: s.boite[1] - 0.15, h: opts.texteU ?? 0.5, a: 0, t: o.texteSous, ah: 1, av: 3, k: '#0f172a' }, e, rotEcran);
  ctx.restore();
}

/** Rayon d'action d'une grue : cercles de sa bibliothèque, en tirets ambre, et un voile très léger. */
function dessinerRayon(ctx, g, e, mm, rot, texteU, partie = 'tout') {
  const lw = Math.max(0.8, 0.25 * mm) / e;
  for (const p of g.rayon) {
    if ((p.g === 't') !== (partie === 'textes') && partie !== 'tout') continue;
    if (p.g === 'c') {
      const principal = Math.abs(p.r - g.fleche) < 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 2 * Math.PI);
      if (principal) {
        ctx.fillStyle = 'rgba(217,119,6,0.06)';
        ctx.fill();
      }
      ctx.setLineDash(principal ? [8 / e, 5 / e] : [3 / e, 4 / e]);
      ctx.strokeStyle = principal ? 'rgba(180,83,9,0.9)' : 'rgba(100,116,139,0.6)';
      ctx.lineWidth = principal ? lw * 1.4 : lw;
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (p.g === 't') { if (p.brut) texteBrut(ctx, p, e, rot); else texteDansSymbole(ctx, { ...p, k: p.perso ? p.k : '#92400e', ...(texteU ? { h: texteU } : {}) }, e, rot); }
  }
}

/** Symbole introuvable (bibliothèque pas encore chargée, ou bloc retiré) : un carré gris barré. */
function manquant(d, o, q) {
  const { ctx } = d;
  const t = Math.max(8, 2 * d.vue.echelle);
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.strokeRect(q.x - t / 2, q.y - t / 2, t, t);
  ctx.beginPath();
  ctx.moveTo(q.x - t / 2, q.y - t / 2);
  ctx.lineTo(q.x + t / 2, q.y + t / 2);
  ctx.stroke();
}

/** Symbole de la bibliothèque qui donne la boîte d'un objet posé (la grue : sa flèche ; à étage : le conteneur). */
export function symboleDeLObjet(bib, o) {
  if (o.type === 'grue') return grueDeLObjet(bib, o);
  return symboleDeLObjetPose(bib, o);
}

/** Vignette d'un symbole dans un petit canvas (bibliothèque) : cadré, sans rotation. */
export function dessinerVignette(canvas, symbole, bib = []) {
  const densite = window.devicePixelRatio || 1;
  const w = canvas.clientWidth || 72;
  const h = canvas.clientHeight || 56;
  canvas.width = Math.round(w * densite);
  canvas.height = Math.round(h * densite);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(densite, 0, 0, densite, 0, 0);
  ctx.clearRect(0, 0, w, h);
  let prims = symbole.primitives;
  let b = boiteSymbole(symbole);
  if (symbole.etageDemo) {
    const et = primitivesEtage(bib, symbole.poseDemo ?? 0);
    if (et) {
      prims = [...et.dessous, ...et.rez, ...et.etage];
      b = [b[0] - 1.6, b[1] - 1.6, b[2] + 1.6, b[3] + 1.6];
    }
  }
  const e = Math.min((w - 8) / (b[2] - b[0] || 1), (h - 8) / (b[3] - b[1] || 1));
  ctx.save();
  ctx.translate(w / 2 - ((b[0] + b[2]) / 2) * e, h / 2 + ((b[1] + b[3]) / 2) * e);
  ctx.scale(e, -e);
  dessinerPrimitives(ctx, prims, e, Math.max(1, e * 0.2), { ombre: true });
  ctx.restore();
}
