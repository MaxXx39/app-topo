// Plans de chantier, étape 4 (0.289.0) : dessin de la feuille (aperçu à l'écran et PDF). Le plan est dessiné comme à
// l'écran (dessin.js), à l'échelle de la feuille : fond swisstopo pâli, plans du projet, surfaces, points, éléments ;
// puis cadre, nord, barre d'échelle, légende et cartouche avec logo. Dans le PDF (jsPDF), l'image de la feuille est
// posée en entier et les textes de la légende et du cartouche sont écrits en vrai texte (nets à l'impression).
import { crayonPdf } from '../export/crayon-pdf.js';
import { cartoucheActif } from '../topo/affaires.js';
import { dessinerPlansDxf, tracerPlansDxf } from '../plan/dxf-canvas.js';
import { versEcran, versTerrain } from '../plan/vue.js';
import { dessinerObjets, dessinerLigne, dessinerPrimitives, symboleDeLObjet } from './dessin.js';
import { dessinerFondSwisstopo, attendreTuiles } from './tuiles.js';
import { repereDuDetail } from '../topo/details-feuille.js';
import { preparerDessinCoupe } from '../coupes/dessin.js';
import { dessinerCoupeCanvas } from '../coupes/canvas.js';
import { ganttPhases, datesDePhase, metresParMm, styleLigne, couleurObjet, opaciteZone, bordsDesTriangles, contourZoneMm, TAILLE_TEXTE_MM } from '../topo/plan-chantier.js';
import {
  miseEnPageFeuille, optionsMiseEnPage, cadreSituation, etendueDuCadre, echelleDeSituation, pagesDeLaFeuille, objetsDeLaPage, elementsLegende, vueDuCadre, barreDeLaFeuille, textesCartouche,
  reglagesFeuille, FORMATS_FEUILLE, nomChantierCartouche, hauteurTexteCartouche, texteTitrePage, zonesTitrePage, taillePourTitre,
} from '../topo/feuille-chantier.js';
import { boiteSymbole, primitivesEtage } from '../topo/symboles.js';
import { texteWinAnsi } from '../topo/comparaison-pdf.js';
import { entreprise, imageLogo } from '../topo/entreprise.js';

const DPI_PDF = { a4: 220, a3: 200, a2: 160, a1: 130 };

/** Image d'un logo (adresse ou data:…), chargée une fois. */
const images = new Map();
export function chargerImage(adresse) {
  if (!adresse) return Promise.resolve(null);
  if (!images.has(adresse)) {
    images.set(adresse, new Promise((ok) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => ok(null);
      i.src = adresse;
    }));
  }
  return images.get(adresse);
}
/** Logos du fichier entreprise (0.406.0, demande n° 42 : avant, Perrin, Natalini et Ronchi livrés) : { id: nom }. */
export const logosEntreprise = () => Object.fromEntries(entreprise().logos.map((l) => [l.id, l.nom]));
/** Vrai si le logo est une image choisie à la main (data:…) et non un logo de l'entreprise. */
export const estImageChoisie = (l) => /^data:/.test(String(l));
/** Images de tous les logos du cartouche (0.362.0 : plusieurs logos), dans l'ordre ; une image illisible est ignorée. */
export async function chargerLogos(r) {
  const images = await Promise.all(r.logos.map((l) => chargerImage(adresseLogo(l))));
  return images.filter(Boolean);
}
// Logo d'un réglage : 'aucun' = rien ; vide = le logo par défaut de l'entreprise ; un id = ce logo de l'entreprise (null s'il n'y
// est pas : appli neutre) ; sinon une image choisie (data:…).
export const adresseLogo = (logo) => (logo === 'aucun' ? null : !logo || logo === 'defaut' ? imageLogo('defaut') : estImageChoisie(logo) ? logo : imageLogo(logo));

/**
 * Prépare une page : mise en page, vue du cadre, légende. donnees : { plan, plans, points, surfaces, bib, projet, auteur }.
 * page : élément de pagesDeLaFeuille ; pxParMm : définition.
 */
export function preparerPage(donnees, page, pxParMm) {
  const { plan, bib } = donnees;
  const r = reglagesFeuille(plan);
  const objets = objetsDeLaPage(plan, page);
  // 0.379.1 : un bloc réglable (arbre, portail…) prend le nom de son dessin (« Arbre à protéger 8.0 m »), pas « arbre ».
  const nomSymbole = (cle, o) => (String(cle).startsWith('dyn:') && o ? symboleDeLObjet(bib, o)?.nom : null) ?? bib.find((s) => s.cle === cle)?.nom ?? String(cle).replace(/^[a-z]+:/, '');
  const legende = r.legende ? elementsLegende(objets, nomSymbole) : [];
  const mise = miseEnPageFeuille(r.format, r.orientation, legende.length, optionsMiseEnPage(r));
  const centre = r.centre ?? donnees.centre ?? [2500000, 1118000];
  const vue = vueDuCadre(plan, mise.cadre, pxParMm, centre, r.rotation);
  const format = FORMATS_FEUILLE.find(([c]) => c === r.format)?.[1] ?? 'A3';
  const champs = {
    affaire: nomChantierCartouche(donnees.projet ? cartoucheActif(donnees.projet) : undefined, donnees.projet?.nom, r.chantier), // « affaire - désignation », modifiable (0.329.0)
    projet: '',
    titre: r.titre || plan.nom,
    phase: page.titre ? `Phase : ${page.titre}${datesDePhase(plan.phases.find((p) => p.id === page.phase)) ? ` (${datesDePhase(plan.phases.find((p) => p.id === page.phase))})` : ''}` : '',
    echelle: plan.echelle ?? 200,
    format: `${format} ${r.orientation}`,
    date: r.date || new Date().toLocaleDateString('fr-CH'),
    indice: r.indice,
    auteur: r.auteur || donnees.auteur || '',
  };
  // 0.296.1 : plans montrés dessous = ceux de la phase de la page (page par phase), sinon le choix général
  const plansPage = page.phase && donnees.plansPar ? donnees.plansPar(page.phase) : donnees.plans;
  return { r, objets, legende, mise, vue, champs, textes: [], plans: plansPage };
}

/**
 * Fond swisstopo, plans du projet, surfaces et points levés d'une vue (le cadre du plan, ou un cadre de détail), dans ctx déjà
 * placé à l'angle du cadre. fond : { ortho, carte, cadastre, paleur } ; plansPage : plans à montrer.
 */
/**
 * 0.468.0 (n° 139) : dans le PDF (crayon, traits), ce qui est déjà une image (fond swisstopo, plans DXF / PDF importés)
 * est dessiné sur une toile de la taille de la vue, posée en une seule image sous les traits. Sur une toile : direct.
 */
function enImage(ctx, largeur, hauteur, dessiner) {
  if (!ctx.estCrayon) return dessiner(ctx);
  const toile = document.createElement('canvas');
  toile.width = Math.max(1, Math.round(largeur));
  toile.height = Math.max(1, Math.round(hauteur));
  const t = toile.getContext('2d');
  t.fillStyle = '#ffffff'; // JPEG : pas de transparence, le fond de la feuille est blanc
  t.fillRect(0, 0, toile.width, toile.height);
  const res = dessiner(t);
  ctx.drawImage(toile, 0, 0, largeur, hauteur);
  toile.width = 0;
  return res;
}

function dessinerContenuDuPlan(ctx, vue, plan, donnees, plansPage, s, fond, quandTuile) {
  // 0.486.0 (n° 139, essai pas OK) : dans le PDF, les plans DXF sont en vrais traits ; seuls le fond swisstopo et les plans
  // scannés (image) restent une image dessous.
  const enTraits = ctx.estCrayon ? plansPage.filter((p) => !p.contenu?.image) : [];
  const enImages = plansPage.filter((p) => !enTraits.includes(p));
  const fonds = (c) => {
    dessinerFondSwisstopo(c, vue, fond, 1, quandTuile);
    if (enImages.length) {
      const toile = document.createElement('canvas');
      dessinerPlansDxf(toile, enImages, vue, 1);
      c.drawImage(toile, 0, 0);
      toile.width = 0;
    }
  };
  if (!ctx.estCrayon || fond?.carte || fond?.ortho || fond?.cadastre || enImages.length) enImage(ctx, vue.largeur, vue.hauteur, fonds);
  if (enTraits.length) {
    ctx.save();
    tracerPlansDxf(ctx, enTraits, vue, 1);
    ctx.restore();
  }
  if (plan.fond?.surfaces !== false) {
    ctx.strokeStyle = 'rgba(71,85,105,0.7)';
    ctx.lineWidth = Math.max(1, 0.18 * s);
    ctx.setLineDash([1.2 * s, 0.9 * s]);
    ctx.beginPath();
    for (const su of donnees.surfaces) {
      for (const [a, b] of bordsDesTriangles(su.triangles)) {
        const p = versEcran(a[0], a[1], vue);
        const q = versEcran(b[0], b[1], vue);
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
      }
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (plan.fond?.points !== false) {
    ctx.fillStyle = '#475569';
    const noms = [];
    for (const p of donnees.points) {
      const q = versEcran(p.est, p.nord, vue);
      if (q.x < -5 || q.y < -5 || q.x > vue.largeur + 5 || q.y > vue.hauteur + 5) continue;
      ctx.beginPath();
      ctx.arc(q.x, q.y, Math.max(1.5, 0.5 * s), 0, 2 * Math.PI);
      ctx.fill();
      if (plan.fond.nomsPoints && p.nom) noms.push([q, p.nom]);
    }
    // 0.299.0 : noms des points, 1,8 mm sur le papier
    if (noms.length) {
      ctx.save();
      ctx.font = `${Math.max(6, 1.8 * s)}px Helvetica, Arial, sans-serif`;
      ctx.textBaseline = 'bottom';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.5, 0.5 * s);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      for (const [q, nom] of noms) {
        ctx.strokeText(String(nom), q.x + 0.8 * s, q.y - 0.4 * s);
        ctx.fillText(String(nom), q.x + 0.8 * s, q.y - 0.4 * s);
      }
      ctx.restore();
    }
  }
}

/**
 * Dessine une page dans ctx (pixels, 1 mm = pxParMm px). avecTextes : écrire aussi les textes (aperçu) ; sinon ils sont
 * seulement rangés dans prep.textes (le PDF les écrit en vrai texte). logos : images chargées (0.362.0 : plusieurs).
 */
export function dessinerPage(ctx, donnees, prep, pxParMm, { avecTextes = true, logos = [], quandTuile = null } = {}) {
  const { plan, bib } = donnees;
  const { mise, vue, legende } = prep;
  const s = pxParMm;
  const mm = (v) => v * s;
  prep.textes = [];
  const texte = (t, x, y, taille, { gras = false, couleur = '#1b2b36', align = 'left' } = {}) => {
    prep.textes.push({ texte: t, x, y, taille, gras, couleur, align });
    if (!avecTextes) return;
    ctx.fillStyle = couleur;
    ctx.font = `${gras ? 700 : 400} ${(taille * 0.3528 * s).toFixed(2)}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(t, mm(x), mm(y));
  };
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, mm(mise.page.largeur), mm(mise.page.hauteur));

  // --- Le plan, dans son cadre.
  const c = mise.cadre;
  ctx.save();
  ctx.beginPath();
  ctx.rect(mm(c.x), mm(c.y), mm(c.l), mm(c.h));
  ctx.clip();
  ctx.translate(mm(c.x), mm(c.y));
  dessinerContenuDuPlan(ctx, vue, plan, donnees, prep.plans ?? donnees.plans, s, plan.fond, quandTuile);
  const d = { ctx, vue, pc: plan, bib, mm: s };
  dessinerObjets(d, prep.objets);
  // 0.333.0 : repère (rectangle ou cercle + lettre) de chaque cadre de détail sur le plan principal
  for (const det of prep.r.details) {
    const B = mise.boites[`det:${det.id}`];
    if (!B || !det.repere) continue;
    if (det.sorte === 'coupe') { // 0.370.0 : repère d'une coupe du projet = son trait A – A' sur le plan
      const cp = coupeDuProjet(donnees, det);
      if (cp) dessinerRepereCoupe(ctx, cp, vue, s, mise.k, det.bord.couleur);
      continue;
    }
    const rep = repereDuDetail(det, B, prep.r.rotation);
    if (rep) dessinerRepereDetail(ctx, rep, vue, s, mise.k, det.bord.couleur);
  }
  ctx.restore();

  // --- Cadres de détail (par-dessus le plan, sous le cartouche).
  for (const det of prep.r.details) {
    const B = mise.boites[`det:${det.id}`];
    if (B && det.sorte === 'coupe') dessinerCoupeDuProjet(ctx, donnees, prep, s, det, B, texte);
    else if (B && det.centre) dessinerDetail(ctx, donnees, prep, s, det, B, texte, quandTuile);
  }

  // --- Cadre, nord, barre d'échelle.
  ctx.strokeStyle = '#1b2b36';
  ctx.lineWidth = Math.max(1, 0.5 * s);
  ctx.strokeRect(mm(c.x), mm(c.y), mm(c.l), mm(c.h));
  if (prep.r.nord) dessinerNord(ctx, mise.nord, s, prep.r.rotation, prep.r.nordStyle, prep.r.nordCouleur); // le nord tourne avec le plan (0.332.0) ; style et couleur au choix (0.337.0)
  if (prep.r.situation.actif) dessinerSituation(ctx, d, prep, s, quandTuile, texte);
  if (prep.r.barre) dessinerBarreEchelle(ctx, s, mise.barre, mise.k, prep.r, plan.echelle ?? 200, texte);

  // --- Planning des phases (diagramme de Gantt) à gauche du cartouche.
  if (prep.r.planning && mise.planning.l > 40 * mise.k) {
    const g = ganttPhases(plan.phases);
    if (g) {
      const B = mise.planning;
      boite(ctx, B, s);
      texte('Planning', B.x + 3 * mise.k, B.y + 4.5 * mise.k, 7 * mise.k, { gras: true });
      const n = g.lignes.length;
      const ligne = Math.min(6 * mise.k, (B.h - 9 * mise.k) / n);
      const xm = B.x + 28 * mise.k;
      const lg = B.l - 32 * mise.k;
      g.lignes.forEach((l, i) => {
        const y = B.y + 8 * mise.k + i * ligne;
        texte(l.nom, B.x + 3 * mise.k, y + ligne / 2, Math.min(6 * mise.k, ligne * 2.2), {});
        ctx.fillStyle = l.couleur;
        ctx.fillRect(mm(xm + l.x0 * lg), mm(y + ligne * 0.18), mm(Math.max(1, (l.x1 - l.x0) * lg)), mm(ligne * 0.64));
      });
      texte(`${datesDePhase({ debut: g.lignes[0].debut })} → ${new Date(g.fin).toLocaleDateString('fr-CH')}`, B.x + B.l - 3 * mise.k, B.y + 4.5 * mise.k, 5.5 * mise.k, { align: 'right' });
    }
  }

  // --- Légende.
  if (legende.length) {
    const L = mise.legende;
    boite(ctx, L, s);
    texte('Légende', L.x + 3 * mise.k, L.y + 4.5 * mise.k, 8 * mise.k * (prep.r.legendeTaille / 100), { gras: true });
    const larg = L.l / L.colonnes;
    const parColonne = Math.ceil(legende.length / L.colonnes);
    legende.forEach((el, i) => {
      const col = Math.floor(i / parColonne);
      const lig = i % parColonne;
      const x = L.x + col * larg + 3 * mise.k;
      const y = L.y + 9 * mise.k + (lig + 0.5) * L.ligne;
      dessinerEchantillon(ctx, d, el, { x: mm(x), y: mm(y), l: mm(14 * mise.k), h: mm(L.ligne * 0.75) });
      texte(el.nom, x + 17 * mise.k, y, 6.5 * mise.k * (prep.r.legendeTaille / 100));
    });
  }

  // --- Titre de la présentation (0.363.0) : bande au-dessus du cadre du plan.
  if (mise.titrePage) dessinerTitrePage(ctx, s, mise.titrePage, mise.k, prep.r.titrePage, prep.champs, texte);

  // --- Cartouche : logo à gauche, textes à droite (0.337.0 : facultatif).
  const K = mise.cartouche;
  if (!prep.r.cartoucheActif) { ctx.restore(); return prep; }
  dessinerCartouche(ctx, s, K, mise.kc ?? mise.k, prep.r, prep.champs, logos, texte);
  if (mise.texteCartouche) dessinerTexteCartouche(ctx, s, mise.texteCartouche, mise.kc ?? mise.k, prep.r.texteCartouche, texte);
  ctx.restore();
  return prep;
}

/** Repère d'un détail sur le plan principal : contour en tirets + lettre. ctx est placé à l'angle du cadre du plan. */
function dessinerRepereDetail(ctx, rep, vue, s, k, couleur) {
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.fillStyle = couleur;
  ctx.lineWidth = Math.max(1, 0.35 * s);
  ctx.setLineDash([2 * s, 1.2 * s]);
  let ancre;
  ctx.beginPath();
  if (rep.forme === 'rond') {
    const c = versEcran(rep.centre[0], rep.centre[1], vue);
    const r = rep.rayon * vue.echelle;
    ctx.arc(c.x, c.y, r, 0, 2 * Math.PI);
    ancre = { x: c.x + r * 0.71, y: c.y - r * 0.71 };
  } else {
    const q = rep.coins.map(([e, n]) => versEcran(e, n, vue));
    q.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ancre = q[1];
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const t = 7 * k * s;
  ctx.beginPath();
  ctx.arc(ancre.x, ancre.y, t * 0.62, 0, 2 * Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = couleur;
  ctx.font = `700 ${(t * 0.8).toFixed(1)}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(rep.lettre, ancre.x, ancre.y + t * 0.04);
  ctx.restore();
}

/** Coupe du projet montrée par un cadre (0.370.0) : { ...coupe, profils, optionsDessin } (donnees.coupesProjet) ou null. */
function coupeDuProjet(donnees, det) {
  return (donnees.coupesProjet?.() ?? []).find((c) => c.id === det.coupeId) ?? null;
}

/** Trait de la coupe sur le plan principal (tirets), avec ses noms A et A' aux bouts. */
function dessinerRepereCoupe(ctx, cp, vue, s, k, couleur) {
  const a = versEcran(cp.debut.est, cp.debut.nord, vue);
  const b = versEcran(cp.fin.est, cp.fin.nord, vue);
  ctx.save();
  ctx.strokeStyle = couleur;
  ctx.lineWidth = Math.max(1, 0.45 * s);
  ctx.setLineDash([3 * s, 1.4 * s]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [ux, uy] = [(b.x - a.x) / l, (b.y - a.y) / l];
  const t = 6 * k * s;
  ctx.font = `700 ${t.toFixed(1)}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(1, 0.8 * s);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = couleur;
  for (const [p, nom, sens] of [[a, cp.nom, -1], [b, `${cp.nom}'`, 1]]) {
    const [x, y] = [p.x + sens * ux * t * 0.9, p.y + sens * uy * t * 0.9];
    ctx.strokeText(nom, x, y);
    ctx.fillText(nom, x, y);
  }
  ctx.restore();
}

/** Un cadre « coupe du projet » : fond blanc, la coupe ajustée à la boîte B (mm), bord et titre comme un détail. */
function dessinerCoupeDuProjet(ctx, donnees, prep, s, det, B, texte) {
  const { mise } = prep;
  const mm = (v) => v * s;
  const cp = coupeDuProjet(donnees, det);
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  const haut = 7 * mise.k; // bande du titre
  const dessin = cp ? preparerDessinCoupe(cp, cp.profils ?? [], B.l, Math.max(20, B.h - haut), cp.optionsDessin ?? {}) : null;
  ctx.beginPath();
  ctx.rect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  ctx.clip();
  if (dessin) dessinerCoupeCanvas(ctx, dessin, { ox: B.x, oy: B.y + haut + Math.max(0, (B.h - haut - dessin.hauteurTotale) / 2), s, texte });
  else texte(cp ? 'Rien à dessiner dans cette coupe' : 'Coupe introuvable (supprimée dans la fenêtre Coupe ?)', B.x + B.l / 2, B.y + B.h / 2, 7 * mise.k, { align: 'center', couleur: '#dc2626' });
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = det.bord.couleur;
  ctx.lineWidth = Math.max(1, det.bord.epaisseur * s);
  if (det.bord.trait === 'tirets') ctx.setLineDash([3 * s, 1.6 * s]);
  ctx.strokeRect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  ctx.restore();
  const titre = `${det.titre}${dessin ? ` · 1:${dessin.echelle}${dessin.echelle !== dessin.echelleHauteurs ? ` (hauteurs 1:${dessin.echelleHauteurs})` : ''}` : ''}`;
  texte(titre, B.x + 2 * mise.k, B.y + 4.2 * mise.k, 6.5 * mise.k, { gras: true });
}

/** Un cadre de détail : un autre endroit du plan, à sa propre échelle, dans la boîte B (mm), avec titre et bord. */
function dessinerDetail(ctx, donnees, prep, s, det, B, texte, quandTuile) {
  const { plan, bib } = donnees;
  const { mise } = prep;
  const mm = (v) => v * s;
  const rond = det.forme === 'rond';
  const vueD = { echelle: (s * 1000) / det.echelle, estCentre: det.centre[0], nordCentre: det.centre[1], largeur: mm(B.l), hauteur: mm(B.h), rotation: prep.r.rotation };
  const trace = () => {
    ctx.beginPath();
    if (rond) ctx.arc(mm(B.x + B.l / 2), mm(B.y + B.h / 2), mm(Math.min(B.l, B.h) / 2), 0, 2 * Math.PI);
    else ctx.rect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  };
  ctx.save();
  trace();
  ctx.clip();
  if (det.fond !== 'aucun') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  }
  ctx.translate(mm(B.x), mm(B.y));
  const fond = det.fond === 'aucun' ? {} : { ortho: det.fond === 'photo', carte: det.fond === 'carte', cadastre: Boolean(plan.fond?.cadastre), paleur: plan.fond?.paleur, paleurCarte: plan.fond?.paleurCarte };
  const plansDet = det.plans ? (donnees.plansTous ?? donnees.plans).filter((x) => det.plans.includes(x.id)) : (prep.plans ?? donnees.plans);
  dessinerContenuDuPlan(ctx, vueD, plan, donnees, plansDet, s, fond, quandTuile);
  // Les éléments dessinés, à l'échelle du détail (les épaisseurs et textes en mm de papier restent ceux du papier).
  // 0.409.0 (demande n° 58, Essai 10) : multiplicateur des textes propre au détail (textes, cotes, textes des symboles).
  const f = det.facteurTexte ?? 1;
  dessinerObjets({ ctx, vue: vueD, pc: { ...plan, echelle: det.echelle, tailleTexteMm: (plan.tailleTexteMm ?? TAILLE_TEXTE_MM) * f }, bib, mm: s, facteurTexte: f }, prep.objets);
  ctx.restore();
  // Bord
  ctx.save();
  ctx.strokeStyle = det.bord.couleur;
  ctx.lineWidth = Math.max(1, det.bord.epaisseur * s);
  if (det.bord.trait === 'tirets') ctx.setLineDash([3 * s, 1.6 * s]);
  trace();
  ctx.stroke();
  ctx.restore();
  // Titre : bande blanche en haut du cadre (sous le cercle pour un rond)
  const titre = `${det.titre || det.lettre} · 1:${det.echelle}`;
  const tx = rond ? B.x + B.l / 2 : B.x + 2 * mise.k;
  const ty = rond ? B.y + B.h + 4 * mise.k : B.y + 4.2 * mise.k;
  if (!rond) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillRect(mm(B.x), mm(B.y), mm(Math.min(B.l, (titre.length * 3.1 + 6) * mise.k)), mm(6.6 * mise.k));
  }
  texte(titre, tx, ty, 6.5 * mise.k, { gras: true, align: rond ? 'center' : 'left' });
}

/** Vue de situation : carte nationale autour du plan, rectangle rouge = zone du plan, nord, échelle. */
function dessinerSituation(ctx, d, prep, s, quandTuile, texte) {
  const { mise, vue, r } = prep;
  const sit = r.situation;
  const B = cadreSituation(mise, sit);
  const mm = (v) => v * s;
  const centre = [vue.estCentre, vue.nordCentre];
  const echSit = echelleDeSituation(plan, mise, sit);
  const vueS = { echelle: (s * 1000) / echSit, estCentre: centre[0], nordCentre: centre[1], largeur: B.l * s, hauteur: B.h * s, rotation: 0 };
  prep.vueSituation = vueS;
  ctx.save();
  ctx.fillStyle = '#ffffff'; // fond blanc gardé : on ne voit jamais le plan dessous
  ctx.fillRect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  ctx.beginPath();
  ctx.rect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  ctx.clip();
  ctx.translate(mm(B.x), mm(B.y));
  enImage(ctx, vueS.largeur, vueS.hauteur, (c) => {
    c.globalAlpha = 1 - sit.transparence / 100; // 0.329.0 : transparence de la carte
    dessinerFondSwisstopo(c, vueS, { carte: true }, 1, quandTuile);
    c.globalAlpha = 1;
  });
  const e = etendueDuCadre(d.pc, mise.cadre, centre);
  const a = versEcran(e.estMin, e.nordMax, vueS);
  const b = versEcran(e.estMax, e.nordMin, vueS);
  // 0.332.0 : plan tourné : la zone vue est un rectangle penché ; on trace ses 4 coins.
  const penche = vue.rotation ? [[0, 0], [vue.largeur, 0], [vue.largeur, vue.hauteur], [0, vue.hauteur]].map(([x, y]) => { const t = versTerrain(x, y, vue); return versEcran(t.est, t.nord, vueS); }) : null;
  ctx.fillStyle = 'rgba(220,38,38,0.15)';
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = Math.max(1, sit.epaisseur * s); // 0.329.0 : épaisseur réglable
  // Rectangle rouge : jamais plus petit que 5 mm sur le papier (0.295.1), centré sur la zone du plan.
  const mini = 5 * mise.k * s;
  if (penche) {
    ctx.beginPath();
    penche.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const [rl, rh] = [Math.max(b.x - a.x, mini), Math.max(b.y - a.y, mini)];
    const [rx, ry] = [(a.x + b.x) / 2 - rl / 2, (a.y + b.y) / 2 - rh / 2];
    ctx.fillRect(rx, ry, rl, rh);
    ctx.strokeRect(rx, ry, rl, rh);
  }
  ctx.restore();
  ctx.strokeStyle = '#1b2b36';
  ctx.lineWidth = Math.max(1, 0.5 * s);
  ctx.strokeRect(mm(B.x), mm(B.y), mm(B.l), mm(B.h));
  // Titre et nord, sur une bande blanche en bas du cadre.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillRect(mm(B.x), mm(B.y + B.h - 6 * mise.k), mm(B.l), mm(6 * mise.k));
  texte(`Situation 1:${echSit}`, B.x + 2 * mise.k, B.y + B.h - 3 * mise.k, 6 * mise.k, { gras: true });
  dessinerNord(ctx, { x: B.x + B.l - 5 * mise.k, y: B.y + 6 * mise.k, t: 6 * mise.k }, s);
}

/** Cadre blanc à liseré (légende, cartouche). */
/** Titre de la présentation : style simple / bandeau plein / encadré / souligné, texte aligné à gauche, centré ou à droite. */
export function dessinerTitrePage(ctx, s, B, k, tp, champs, texte) {
  const t = texteTitrePage(tp, champs);
  ctx.save();
  if (tp.style === 'bandeau') {
    ctx.fillStyle = tp.couleurFond;
    ctx.fillRect(B.x * s, B.y * s, B.l * s, B.h * s);
  } else if (tp.style === 'encadre') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(B.x * s, B.y * s, B.l * s, B.h * s);
    ctx.strokeStyle = tp.couleur;
    ctx.lineWidth = Math.max(1, 0.35 * s);
    ctx.strokeRect(B.x * s, B.y * s, B.l * s, B.h * s);
  } else if (tp.style === 'souligne') {
    ctx.fillStyle = tp.couleurFond;
    ctx.fillRect(B.x * s, (B.y + B.h - 0.9 * k) * s, B.l * s, 0.9 * k * s);
  }
  ctx.restore();
  if (!t) return;
  // 0.364.0 : trois zones (gauche, centre, droite) ; la taille est réduite pour que tout tienne sur la ligne
  const zones = zonesTitrePage(tp, champs);
  const taille = taillePourTitre(tp, `${zones.g}  ${zones.c}  ${zones.d}`, B.l, k);
  const y = B.y + (B.h - (tp.style === 'souligne' ? 0.9 * k : 0)) / 2;
  const places = { g: [B.x + 3 * k, 'left'], c: [B.x + B.l / 2, 'center'], d: [B.x + B.l - 3 * k, 'right'] };
  for (const z of ['g', 'c', 'd']) if (zones[z]) texte(zones[z], places[z][0], y, taille, { gras: true, couleur: tp.couleur, align: places[z][1] });
}

/** Cartouche : cadre, logos à gauche (même zone, chacun centré dans sa part), textes à droite. texte : fonction d'écriture. */
export function dessinerCartouche(ctx, s, K, k, r, champs, logos, texte) {
  const mm = (v) => v * s;
  boite(ctx, K, s);
  ctx.strokeStyle = '#1b2b36';
  ctx.lineWidth = Math.max(1, 0.25 * s);
  ctx.beginPath();
  ctx.moveTo(mm(K.x + K.l * 0.4), mm(K.y));
  ctx.lineTo(mm(K.x + K.l * 0.4), mm(K.y + K.h));
  ctx.stroke();
  // 0.362.0 : plusieurs logos côte à côte ; chacun garde ses proportions dans sa part de la zone (même marge qu'avant)
  const n = logos.length;
  logos.forEach((logo, i) => {
    const part = (K.l * 0.4) / n;
    const lx = part - 6 * k;
    const ly = K.h - 6 * k;
    const q = Math.min(lx / logo.width, ly / logo.height);
    const w = logo.width * q;
    const h = logo.height * q;
    ctx.drawImage(logo, mm(K.x + i * part + (part - w) / 2), mm(K.y + (K.h - h) / 2), mm(w), mm(h));
  });
  for (const t of textesCartouche(K, k, champs, r.cartouchePerso)) texte(t.texte, t.x, t.y, t.taille, { gras: t.gras, couleur: t.couleur });
}

/** Texte posé au-dessus du cartouche (0.362.0) : fond blanc plus ou moins transparent, une ligne par ligne tapée. */
export function dessinerTexteCartouche(ctx, s, B, k, tc, texte) {
  ctx.save();
  if (tc.fond) {
    ctx.globalAlpha = tc.opaciteFond / 100;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(B.x * s, B.y * s, B.l * s, B.h * s);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  const lignes = tc.texte.split('\n');
  const hLigne = tc.taille * k * 0.3528 * 1.4;
  lignes.forEach((l, i) => { if (l.trim()) texte(l, B.x + 2 * k, B.y + 1.5 * k + hLigne * (i + 0.5), tc.taille * k, { couleur: tc.couleur }); });
}

/**
 * Aperçu en gros du cartouche (0.362.0) dans une toile : texte du dessus + cartouche, tels qu'ils seront sur la feuille.
 * dim : { l, h, k } du cartouche (mm, taille k). champs, logos : ceux de la page.
 */
export function dessinerApercuCartouche(canvas, { r, champs, logos, dim }) {
  const ex = hauteurTexteCartouche(r.texteCartouche, dim.k);
  const dpr = window.devicePixelRatio || 1;
  const largeur = canvas.clientWidth || 300;
  const s = (largeur * dpr) / dim.l;
  canvas.width = Math.round(dim.l * s);
  canvas.height = Math.round((dim.h + ex) * s);
  canvas.style.aspectRatio = `${dim.l} / ${dim.h + ex}`;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const texte = (t, x, y, taille, { gras = false, couleur = '#1b2b36' } = {}) => {
    ctx.fillStyle = couleur;
    ctx.font = `${gras ? 700 : 400} ${(taille * 0.3528 * s).toFixed(2)}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(t, x * s, y * s);
  };
  if (ex) dessinerTexteCartouche(ctx, s, { x: 0, y: 0, l: dim.l, h: ex }, dim.k, r.texteCartouche, texte);
  dessinerCartouche(ctx, s, { x: 0, y: ex, l: dim.l, h: dim.h }, dim.k, r, champs, logos, texte);
}


/**
 * Barre d'échelle (0.377.0 : sortie de dessinerPage pour la mise en page commune des PDF). barre : { x, y, max } (mm) ;
 * k : taille des éléments (A3 = 1) ; R : réglages (barreStyle, barreTaille, barreCouleur, barreFond, barreLongueur) ;
 * echelle : dénominateur ; texte(t, x, y, taille, options) écrit un texte. ctx : toile, ou crayon PDF (export/crayon-pdf.js).
 */
export function dessinerBarreEchelle(ctx, s, barre, k, R, echelle, texte) {
  const mm = (v) => v * s;
  {
    const b = barreDeLaFeuille(echelle, barre.max, R.barreLongueur);
    const x = barre.x;
    const y = barre.y;
    const f = R.barreTaille / 100;
    const h = 1.6 * k * f;
    const tt = 6 * k * f; // taille des chiffres
    const coul = R.barreCouleur;
    const largeur = R.barreStyle === 'texte' ? 40 * k * f : b.mm + 14 * k * f;
    if (R.barreFond) { // 0.339.0 : fond blanc derrière l'échelle (réglable)
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(mm(x - 2 * k), mm(y - 6 * k * f), mm(largeur), mm(9 * k * f));
    }
    ctx.strokeStyle = coul;
    ctx.lineWidth = Math.max(1, 0.2 * s);
    if (R.barreStyle === 'texte') {
      texte(`1:${echelle}`, x, y, tt * 1.4, { gras: true, couleur: coul });
    } else if (R.barreStyle === 'simple') { // ligne graduée tous les quarts
      ctx.beginPath();
      ctx.moveTo(mm(x), mm(y + h));
      ctx.lineTo(mm(x + b.mm), mm(y + h));
      for (let i = 0; i <= 4; i++) {
        ctx.moveTo(mm(x + (b.mm / 4) * i), mm(y + h));
        ctx.lineTo(mm(x + (b.mm / 4) * i), mm(y + h - (i % 2 ? 1 : 2) * k * f));
      }
      ctx.stroke();
      texte('0', x, y - 2.2 * k * f, tt, { align: 'center', couleur: coul });
      texte(`${b.metres} m`, x + b.mm, y - 2.2 * k * f, tt, { align: 'center', couleur: coul });
    } else if (R.barreStyle === 'chiffres') { // ligne + chiffres 0, ½, 1
      ctx.beginPath();
      ctx.moveTo(mm(x), mm(y + h * 0.5));
      ctx.lineTo(mm(x + b.mm), mm(y + h * 0.5));
      ctx.stroke();
      [0, 0.5, 1].forEach((u) => {
        ctx.beginPath();
        ctx.moveTo(mm(x + b.mm * u), mm(y));
        ctx.lineTo(mm(x + b.mm * u), mm(y + h));
        ctx.stroke();
        texte(u === 0 ? '0' : `${Math.round(b.metres * u * 10) / 10}${u === 1 ? ' m' : ''}`, x + b.mm * u, y - 2.2 * k * f, tt, { align: 'center', couleur: coul });
      });
    } else { // barre alternée (départ)
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : coul;
        ctx.fillRect(mm(x + (b.mm / 4) * i), mm(y), mm(b.mm / 4), mm(h));
      }
      ctx.strokeRect(mm(x), mm(y), mm(b.mm), mm(h));
      texte('0', x, y - 2.2 * k * f, tt, { align: 'center', couleur: coul });
      texte(`${b.metres} m`, x + b.mm, y - 2.2 * k * f, tt, { align: 'center', couleur: coul });
    }
  }

}

function boite(ctx, b, s) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(b.x * s, b.y * s, b.l * s, b.h * s);
  ctx.strokeStyle = '#1b2b36';
  ctx.lineWidth = Math.max(1, 0.35 * s);
  ctx.strokeRect(b.x * s, b.y * s, b.l * s, b.h * s);
}

/** Flèche du nord (le plan est toujours nord en haut). Exportée en 0.377.0 (mise en page commune des PDF). */
export function dessinerNord(ctx, n, s, rotation = 0, style = 'boussole', couleur = '#1b2b36') {
  const x = n.x * s;
  const y = n.y * s;
  const t = n.t * s;
  ctx.save();
  if (style !== 'boussole') {
    if (rotation) {
      ctx.translate(x, y);
      ctx.rotate((-rotation * Math.PI) / 180);
      ctx.translate(-x, -y);
    }
    ctx.strokeStyle = couleur;
    ctx.fillStyle = couleur;
    ctx.lineWidth = Math.max(1, 0.3 * s);
    ctx.lineJoin = 'round';
    const fleche = (large) => { // pointe vers le haut, de y + 0.55 t à y − 0.65 t
      ctx.beginPath();
      ctx.moveTo(x, y - t * 0.65);
      ctx.lineTo(x + t * large, y + t * 0.35);
      ctx.lineTo(x, y + t * 0.15);
      ctx.lineTo(x - t * large, y + t * 0.35);
      ctx.closePath();
    };
    if (style === 'simple') { // trait + pointe ouverte
      ctx.beginPath();
      ctx.moveTo(x, y + t * 0.55);
      ctx.lineTo(x, y - t * 0.6);
      ctx.moveTo(x - t * 0.2, y - t * 0.35);
      ctx.lineTo(x, y - t * 0.62);
      ctx.lineTo(x + t * 0.2, y - t * 0.35);
      ctx.stroke();
    } else if (style === 'pleine') { // grosse flèche pleine
      fleche(0.3);
      ctx.fill();
    } else if (style === 'rose') { // 4 branches : N plein, les autres en trait
      const branche = (dx, dy, plein) => {
        const px = -dy;
        const py = dx;
        ctx.beginPath();
        ctx.moveTo(x + dx * t * 0.62, y + dy * t * 0.62);
        ctx.lineTo(x + px * t * 0.12, y + py * t * 0.12);
        ctx.lineTo(x - px * t * 0.12, y - py * t * 0.12);
        ctx.closePath();
        if (plein) ctx.fill(); else ctx.stroke();
      };
      branche(0, -1, true);
      branche(1, 0, false);
      branche(0, 1, false);
      branche(-1, 0, false);
    }
    ctx.font = `700 ${(t * 0.34).toFixed(1)}px Helvetica, Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', x, y - t * (style === 'rose' ? 0.85 : 0.88));
    ctx.restore();
    return;
  }
  if (rotation) {
    // Le plan montre en haut la direction « rotation » (azimut) : le nord est alors tourné de −rotation (sens des aiguilles).
    ctx.translate(x, y);
    ctx.rotate((-rotation * Math.PI) / 180);
    ctx.translate(-x, -y);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x, y, t * 0.75, 0, 2 * Math.PI);
  ctx.fill();
  ctx.strokeStyle = '#1b2b36';
  ctx.lineWidth = Math.max(1, 0.25 * s);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - t * 0.6);
  ctx.lineTo(x + t * 0.22, y + t * 0.35);
  ctx.lineTo(x, y + t * 0.2);
  ctx.closePath();
  ctx.fillStyle = '#1b2b36';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y - t * 0.6);
  ctx.lineTo(x - t * 0.22, y + t * 0.35);
  ctx.lineTo(x, y + t * 0.2);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b2b36';
  ctx.font = `700 ${(t * 0.34).toFixed(1)}px Helvetica, Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', x, y - t * 0.95);
  ctx.restore();
}

/** Petit dessin d'un genre dans la légende, dans la boîte b (px). */
function dessinerEchantillon(ctx, d, el, b) {
  const o = el.exemple;
  const couleur = couleurObjet(d.pc, o);
  ctx.save();
  if (el.type === 'zone') {
    ctx.globalAlpha = opaciteZone(o);
    ctx.fillStyle = couleur;
    ctx.fillRect(b.x, b.y - b.h / 2, b.l, b.h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = couleur;
    ctx.lineWidth = Math.max(1, contourZoneMm(o) * d.mm);
    ctx.strokeRect(b.x, b.y - b.h / 2, b.l, b.h);
  } else if (el.type === 'ligne') {
    // Motif un peu réduit pour tenir dans la case.
    dessinerLigne(ctx, [[b.x, b.y], [b.x + b.l, b.y]], { ...styleLigne(o.style), motif: styleLigne(o.style).motif && { ...styleLigne(o.style).motif, pasMm: (b.l / d.mm) * 0.9 } }, couleur, d.mm, { ...o, echelleMotif: 0.8, largeurM: undefined }); // 0.379.1 : largeur propre de l'élément ignorée (une haie de 3 m débordait de la légende)
  } else if (el.type === 'piste') {
    ctx.fillStyle = couleur;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(b.x, b.y - b.h / 2, b.l, b.h);
    ctx.globalAlpha = 1;
  } else if (el.type === 'fleche') {
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y - b.h * 0.12);
    ctx.lineTo(b.x + b.l * 0.65, b.y - b.h * 0.12);
    ctx.lineTo(b.x + b.l * 0.65, b.y - b.h * 0.45);
    ctx.lineTo(b.x + b.l, b.y);
    ctx.lineTo(b.x + b.l * 0.65, b.y + b.h * 0.45);
    ctx.lineTo(b.x + b.l * 0.65, b.y + b.h * 0.12);
    ctx.lineTo(b.x, b.y + b.h * 0.12);
    ctx.closePath();
    ctx.fill();
  } else if (el.type === 'grue') {
    // Grue : son rayon d'action en tirets et la tour au centre.
    const r = b.h * 0.55;
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = Math.max(1, 0.25 * d.mm);
    ctx.setLineDash([2, 1.5].map((v) => v * Math.max(1, d.mm * 0.5)));
    ctx.beginPath();
    ctx.arc(b.x + b.l / 2, b.y, r, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e8b33c';
    ctx.fillRect(b.x + b.l / 2 - r * 0.15, b.y - r * 0.9, r * 0.3, r * 1.8);
    ctx.fillStyle = '#5f666d';
    ctx.fillRect(b.x + b.l / 2 - r * 0.25, b.y - r * 0.25, r * 0.5, r * 0.5);
  } else {
    // Symbole, réduit pour tenir dans la case.
    const s = symboleDeLObjet(d.bib, o);
    if (s) {
      let prims = s.primitives;
      let bx = boiteSymbole(s);
      if (o.etage) {
        const et = primitivesEtage(d.bib, o.etage.pose ?? 0);
        if (et) prims = [...et.dessous, ...et.rez, ...et.etage];
        bx = [bx[0] - 1, bx[1] - 1, bx[2] + 1, bx[3] + 1];
      }
      const e = Math.min(b.l / (bx[2] - bx[0] || 1), (b.h * 1.3) / (bx[3] - bx[1] || 1));
      ctx.translate(b.x + b.l / 2 - ((bx[0] + bx[2]) / 2) * e, b.y + ((bx[1] + bx[3]) / 2) * e);
      ctx.scale(e, -e);
      dessinerPrimitives(ctx, prims, e, d.mm, { ombre: false });
    }
  }
  ctx.restore();
}

/** Toutes les pages de la feuille (une par phase, ou une seule). */
export const pagesDuPlan = (plan) => pagesDeLaFeuille(plan);

/**
 * Fabrique le PDF (jsPDF, chargé au besoin). Renvoie un Blob. avancement(texte) : message pendant le travail.
 * Les tuiles swisstopo sont attendues (8 s au plus par page) ; une photo refusée par le navigateur est signalée.
 */
export async function creerPdfChantier(donnees, avancement = () => {}) {
  const { jsPDF } = await import('jspdf');
  const r = reglagesFeuille(donnees.plan);
  const pages = pagesDeLaFeuille(donnees.plan, r.pages);
  const dpi = DPI_PDF[r.format] ?? 200;
  const s = dpi / 25.4;
  const logos = await chargerLogos(r);
  let doc = null;
  const remarques = [];
  let derniere = null;
  for (let i = 0; i < pages.length; i++) {
    avancement(`PDF : page ${i + 1} / ${pages.length}…`);
    const prep = preparerPage(donnees, pages[i], s);
    if (donnees.plan.fond?.ortho || donnees.plan.fond?.cadastre) {
      const att = await attendreTuiles(prep.vue, donnees.plan.fond, 1);
      if (att?.manquantes) remarques.push('fond swisstopo incomplet (pas de connexion ?)');
    }
    if (prep.r.situation.actif) {
      const sit = prep.r.situation;
      const vS = { echelle: (s * 1000) / echelleDeSituation(donnees.plan, prep.mise, sit), estCentre: prep.vue.estCentre, nordCentre: prep.vue.nordCentre, largeur: cadreSituation(prep.mise, sit).l * s, hauteur: cadreSituation(prep.mise, sit).h * s, rotation: 0 };
      const att = await attendreTuiles(vS, { carte: true }, 1);
      if (att?.manquantes) remarques.push('carte de situation incomplète (pas de connexion ?)');
    }
    const { page } = prep.mise;
    derniere = prep.mise;
    const orientation = page.largeur > page.hauteur ? 'landscape' : 'portrait';
    if (!doc) doc = new jsPDF({ orientation, unit: 'mm', format: [page.largeur, page.hauteur], compress: true, floatPrecision: 3 });
    else doc.addPage([page.largeur, page.hauteur], orientation);
    // 0.468.0 (n° 139) : la page est dessinée en vrais traits (crayon PDF, nets au zoom et à l'impression) ; seuls le fond
    // swisstopo et les plans importés restent une image, posée sous les traits. Le dessin est fait en pixels (s par mm).
    const crayon = crayonPdf(doc);
    crayon.scale(1 / s, 1 / s);
    dessinerPage(crayon, donnees, prep, s, { avecTextes: false, logos });
    if (crayon.imagesRatees) remarques.push('fond swisstopo refusé par le navigateur : page faite sans lui');
    for (const t of prep.textes) {
      doc.setFont('helvetica', t.gras ? 'bold' : 'normal');
      doc.setFontSize(t.taille);
      doc.setTextColor(t.couleur);
      doc.text(texteWinAnsi(t.texte), t.x, t.y, { align: t.align, baseline: 'middle' });
    }
  }
  // 0.312.0 : page « Vue de côté » (coupe) à la fin, si demandée
  const largeurSvg = 1400;
  const cadre = derniere?.cadre;
  const coupe = cadre && donnees.coupe ? donnees.coupe(largeurSvg, Math.round((largeurSvg * (cadre.h - 16)) / cadre.l)) : null;
  if (coupe) {
    avancement('PDF : page « Vue de côté »…');
    const { page } = derniere;
    const toile = document.createElement('canvas');
    toile.width = Math.round(page.largeur * s);
    toile.height = Math.round(page.hauteur * s);
    const ctx = toile.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, toile.width, toile.height);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(1, 0.35 * s);
    ctx.strokeRect(cadre.x * s, cadre.y * s, cadre.l * s, cadre.h * s);
    const img = new Image();
    await new Promise((fin) => {
      img.onload = fin;
      img.onerror = fin;
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(coupe.svg)}`;
    });
    if (img.naturalWidth) ctx.drawImage(img, cadre.x * s, (cadre.y + 14) * s, cadre.l * s, (cadre.h - 16) * s);
    else remarques.push('vue de côté non dessinée');
    doc.addPage([page.largeur, page.hauteur], page.largeur > page.hauteur ? 'landscape' : 'portrait');
    doc.addImage(toile.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, page.largeur, page.hauteur, undefined, 'FAST');
    toile.width = 0;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor('#1e293b');
    doc.text(texteWinAnsi(`Vue de côté — ${coupe.titre} — ${donnees.plan.nom}`), cadre.x + 4, cadre.y + 8, { baseline: 'middle' });
  }
  doc.setProperties({ title: texteWinAnsi(donnees.plan.nom), creator: 'Topo' });
  return { blob: doc.output('blob'), remarques: [...new Set(remarques)] };
}

export { metresParMm };
