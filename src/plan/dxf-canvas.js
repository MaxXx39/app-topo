// Dessin des plans DXF en fond de plan, sur un « canvas » (une image que l'on dessine d'un coup).
// Avec des milliers d'objets, c'est bien plus rapide que des objets SVG (version 0.51.0 : le plan
// saccadait avec un gros DXF) :
// - les objets sont rangés une fois par couleur, avec leur rectangle englobant (préparation en cache) ;
// - à chaque dessin, on ne trace que les objets visibles à l'écran (les autres sont sautés), et pas
//   ceux qui feraient moins d'un demi-pixel ;
// - textes de moins de 3 pixels de haut : pas dessinés (illisibles).
// Pendant un geste (glisser, pincer), l'image est seulement déplacée / agrandie (voir plan.js).

import { versEcran, zoneVisible } from './vue.js';

// Couleur d'un plan au choix (liste des plans) : '' = ses couleurs d'AutoCAD, sinon une seule
// couleur pour tout le plan (pour distinguer un plan de bordures d'un plan de terrassement…).
export const COULEURS_PLANS = [
  ['', 'Couleurs DXF'],
  ['#dc2626', 'Rouge'],
  ['#2563eb', 'Bleu'],
  ['#16a34a', 'Vert'],
  ['#ea580c', 'Orange'],
  ['#7c3aed', 'Violet'],
  ['#0891b2', 'Cyan'],
  ['#a16207', 'Brun'],
  ['#6b7280', 'Gris'],
  ['#000000', 'Noir'],
];

// Taille minimale d'un objet à l'écran pour le dessiner (pixels).
const TAILLE_MINIMALE = 0.5;
// Hauteur minimale d'un texte à l'écran pour l'écrire (pixels).
const TEXTE_MINIMAL = 3;
const ALIGNEMENTS = ['left', 'center', 'right'];
const LIGNES_DE_BASE = ['alphabetic', 'bottom', 'middle', 'top'];

// Préparation de chaque plan (objets rangés par couleur), refaite seulement si le plan, ses
// calques visibles ou sa couleur changent.
const preparations = new WeakMap();

/**
 * Objets d'un plan à dessiner, rangés par couleur : { traits: Map(couleur -> [objet]), pleins,
 * cercles, textes: [objet] }. Chaque trait reçoit son rectangle englobant (m, repère du plan).
 */
function preparer(plan) {
  // revision (0.147.0) : un plan DAO change de contenu ; elle force une nouvelle préparation.
  const cle = `${plan.couleur || ''}|${plan.revision ?? 0}|${plan.calques.map((c) => `${c.visible ? 1 : 0}${c.couleur ?? ''}`).join('')}`;
  // 0.319.1 : une copie réglée (opacité de la feuille) garde la préparation du plan d'origine (pas de recalcul)
  const racine = plan.sourcePlan ?? plan;
  const enCache = preparations.get(racine);
  if (enCache?.cle === cle) return enCache;
  const visible = (objet) => plan.calques[objet.c]?.visible !== false;
  // Couleur unique du plan (choisie dans la liste des plans), sinon celle d'AutoCAD.
  const couleur = (objet) => plan.couleur || objet.k || plan.calques[objet.c]?.couleur || '#000000';
  const ranger = (liste, objet, extra) => {
    const teinte = couleur(objet);
    if (!liste.has(teinte)) liste.set(teinte, []);
    liste.get(teinte).push({ ...objet, ...extra });
  };
  const { traits = [], cercles = [], pleins = [], textes = [] } = plan.contenu ?? {};
  const preparation = { cle, traits: new Map(), pleins: new Map(), hachures: new Map(), cercles: new Map(), textes: [] };
  for (const trait of traits) if (visible(trait)) ranger(preparation.traits, trait, englobant(trait.p));
  // Hachures (0.107.3, h = points de chaque contour) : à part, en aplat transparent.
  for (const plein of pleins) if (visible(plein)) ranger(plein.h ? preparation.hachures : preparation.pleins, plein, englobant(plein.p));
  for (const cercle of cercles) {
    if (visible(cercle)) ranger(preparation.cercles, cercle, { xMin: cercle.x - cercle.r, yMin: cercle.y - cercle.r, xMax: cercle.x + cercle.r, yMax: cercle.y + cercle.r });
  }
  for (const texte of textes) if (visible(texte)) preparation.textes.push({ ...texte, teinte: couleur(texte) });
  preparations.set(racine, preparation);
  return preparation;
}

/** Rectangle englobant d'une suite de coordonnées [x, y, x, y…] (m). */
export function englobant(p) {
  let xMin = Infinity;
  let yMin = Infinity;
  let xMax = -Infinity;
  let yMax = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    if (p[i] < xMin) xMin = p[i];
    if (p[i] > xMax) xMax = p[i];
    if (p[i + 1] < yMin) yMin = p[i + 1];
    if (p[i + 1] > yMax) yMax = p[i + 1];
  }
  return { xMin, yMin, xMax, yMax };
}

/**
 * Vrai si l'objet (rectangle englobant) touche la zone visible et fait au moins un demi-pixel.
 * zone : rectangle visible dans le repère du plan (m) ; echelle : pixels par mètre.
 */
export function aDessiner(objet, zone, echelle) {
  if (objet.xMax < zone.xMin || objet.xMin > zone.xMax || objet.yMax < zone.yMin || objet.yMin > zone.yMax) return false;
  return Math.max(objet.xMax - objet.xMin, objet.yMax - objet.yMin) * echelle >= TAILLE_MINIMALE;
}

// Images des plans PDF scannés (0.130.0), rangées par contenu : décodées une seule fois.
const images = new Map();
const quandImagePrete = new Set();

/**
 * Fonction appelée quand une image de plan finit de se charger (pour redessiner le plan). 0.319.9 : plusieurs vues
 * peuvent s'abonner (plan, Caler plan, Plans de chantier) ; renvoie une fonction qui se désabonne.
 */
export function surImageChargee(fonction) {
  quandImagePrete.add(fonction);
  return () => quandImagePrete.delete(fonction);
}

/** Image prête à dessiner, ou null (elle se charge : surImageChargee sera appelée). */
function imageDuPlan(donnees) {
  let image = images.get(donnees);
  if (!image) {
    image = new Image();
    image.addEventListener('load', () => quandImagePrete.forEach((f) => f()));
    image.src = donnees;
    images.set(donnees, image);
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

/**
 * Image d'un plan PDF scanné (contenu.image : { donnees, largeur, hauteur (m), matrice }), dans le
 * repère du plan déjà posé sur le contexte (y vers le haut) : coin bas gauche en (0, 0).
 */
function dessinerImage(ctx, image) {
  if (!image?.donnees) return;
  const chargee = imageDuPlan(image.donnees);
  if (!chargee) return;
  ctx.save();
  if (image.matrice) ctx.transform(...image.matrice);
  // L'image est rangée du haut vers le bas : on la retourne pour le repère du plan.
  ctx.transform(1, 0, 0, -1, 0, image.hauteur);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(chargee, 0, 0, image.largeur, image.hauteur);
  ctx.restore();
}

/**
 * Dessine les plans DXF sur le canvas. vue : { echelle (px/m), estCentre, nordCentre, largeur,
 * hauteur, rotation } (voir vue.js) ; densite : pixels de l'écran par pixel CSS. Seuls les plans visibles
 * (plan.visible !== false) sont dessinés.
 */
export function dessinerPlansDxf(canvas, plans, vue, densite = 1) {
  const largeur = Math.round(vue.largeur * densite);
  const hauteur = Math.round(vue.hauteur * densite);
  if (canvas.width !== largeur || canvas.height !== hauteur) {
    canvas.width = largeur;
    canvas.height = hauteur;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, largeur, hauteur);
  const e = vue.echelle;
  // Plan tourné (devant du RX2 en haut, voir vue.js) : angle de la vue.
  const rotation = ((vue.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  const zoneTerrain = zoneVisible(vue);
  for (const plan of plans) {
    if (plan.visible === false || !plan.contenu) continue;
    const preparation = preparer(plan);
    // Transparence choisie pour ce plan (0.110, 0 à 100 %) : s'applique à tout le plan.
    const opacite = 1 - Math.min(100, Math.max(0, plan.transparence ?? 0)) / 100;
    if (opacite <= 0) continue;
    // Position de l'origine du plan à l'écran (px CSS), puis zone visible dans le repère du plan.
    const { x: tx, y: ty } = versEcran(plan.origine.est, plan.origine.nord, vue);
    const zone = {
      xMin: zoneTerrain.estMin - plan.origine.est,
      xMax: zoneTerrain.estMax - plan.origine.est,
      yMin: zoneTerrain.nordMin - plan.origine.nord,
      yMax: zoneTerrain.nordMax - plan.origine.nord,
    };
    // Repère du plan (m, nord vers le haut) -> pixels de l'écran (tourné comme la vue).
    ctx.setTransform(densite * e * cos, -densite * e * sin, -densite * e * sin, -densite * e * cos, densite * tx, densite * ty);
    ctx.lineWidth = 1 / e; // 1 pixel, quel que soit le zoom
    ctx.lineJoin = 'round';
    ctx.globalAlpha = opacite;
    dessinerImage(ctx, plan.contenu.image);
    // PDF « aspect du PDF » (0.145.0) : seulement l'image ; les traits restent invisibles (accroches).
    if (plan.traitsInvisibles) continue;
    for (const [teinte, liste] of preparation.pleins) {
      ctx.beginPath();
      for (const plein of liste) {
        if (!aDessiner(plein, zone, e)) continue;
        const p = plein.p;
        ctx.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        ctx.closePath();
      }
      ctx.fillStyle = teinte;
      ctx.fill();
    }
    // Hachures : aplat transparent (on voit dessous), les trous restent vides (règle pair-impair).
    ctx.globalAlpha = 0.3 * opacite;
    for (const [teinte, liste] of preparation.hachures) {
      ctx.beginPath();
      for (const hachure of liste) {
        if (!aDessiner(hachure, zone, e)) continue;
        const p = hachure.p;
        let debut = 0;
        for (const nombre of hachure.h) {
          ctx.moveTo(p[2 * debut], p[2 * debut + 1]);
          for (let j = debut + 1; j < debut + nombre; j++) ctx.lineTo(p[2 * j], p[2 * j + 1]);
          ctx.closePath();
          debut += nombre;
        }
      }
      ctx.fillStyle = teinte;
      ctx.fill('evenodd');
    }
    ctx.globalAlpha = opacite;
    for (const [teinte, liste] of preparation.traits) {
      ctx.beginPath();
      for (const trait of liste) {
        if (!aDessiner(trait, zone, e)) continue;
        const p = trait.p;
        ctx.moveTo(p[0], p[1]);
        for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
        if (trait.f) ctx.closePath();
      }
      ctx.strokeStyle = teinte;
      ctx.stroke();
    }
    for (const [teinte, liste] of preparation.cercles) {
      ctx.beginPath();
      for (const cercle of liste) {
        if (!aDessiner(cercle, zone, e)) continue;
        ctx.moveTo(cercle.x + cercle.r, cercle.y);
        ctx.arc(cercle.x, cercle.y, cercle.r, 0, 2 * Math.PI);
      }
      ctx.strokeStyle = teinte;
      ctx.stroke();
    }
    // 0.374.0 (demande du 30.11) : bâtiments swisstopo : étiquettes discrètes (voir dessinerEtiquettesBatiments).
    if (plan.batiments) {
      dessinerEtiquettesBatiments(ctx, preparation.textes, { tx, ty, e, cos, sin, densite, vue, opacite });
      continue;
    }
    // Textes : écrits droit, à leur angle, s'ils sont assez grands et à l'écran.
    for (const texte of preparation.textes) {
      const taille = texte.h * e;
      if (taille < TEXTE_MINIMAL) continue;
      const x = tx + (texte.x * cos - texte.y * sin) * e;
      const y = ty - (texte.x * sin + texte.y * cos) * e;
      if (x < -taille * 20 || x > vue.largeur + taille * 20 || y < -taille * 2 || y > vue.hauteur + taille * 2) continue;
      ctx.setTransform(densite, 0, 0, densite, densite * x, densite * y);
      // Angle du texte sur le terrain, plus la rotation de la vue (sens inverse des aiguilles).
      const angle = (texte.a ?? 0) + (vue.rotation ?? 0);
      if (angle) ctx.rotate((-angle * Math.PI) / 180);
      ctx.font = `${taille}px sans-serif`;
      ctx.textAlign = ALIGNEMENTS[texte.ah] ?? 'left';
      ctx.textBaseline = LIGNES_DE_BASE[texte.av] ?? 'alphabetic';
      ctx.fillStyle = texte.teinte;
      ctx.fillText(texte.t, 0, 0);
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
}

// Étiquettes des bâtiments swisstopo (0.374.0) : le texte du DXF (« Bat-1 · bas 369.7 · haut 377.8 · H 8.1 m », 1,5 m de
// haut) se superposait partout. À l'écran : le nom et la hauteur seulement, sur 2 lignes, en petit (11 px) gris foncé
// sur liseré blanc ; rien sous 1,5 pixel par mètre (vue trop éloignée) ; une étiquette qui en chevauche une autre
// n'est pas écrite. Le DXF exporté garde le texte entier.
const BATIMENT_ECHELLE_MINI = 1.5; // pixels par mètre
export function lignesEtiquetteBatiment(texte) {
  const morceaux = String(texte ?? '').split('·').map((m) => m.trim()).filter(Boolean);
  const hauteur = morceaux.find((m) => /^H\s/.test(m));
  return [morceaux[0] ?? '', hauteur ?? ''].filter(Boolean);
}

function dessinerEtiquettesBatiments(ctx, textes, { tx, ty, e, cos, sin, densite, vue, opacite }) {
  if (e < BATIMENT_ECHELLE_MINI) return;
  const prises = [];
  const taille = 11;
  ctx.setTransform(densite, 0, 0, densite, 0, 0);
  ctx.font = `600 ${taille}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = opacite * 0.9;
  for (const texte of textes) {
    const x = tx + (texte.x * cos - texte.y * sin) * e;
    const y = ty - (texte.x * sin + texte.y * cos) * e;
    if (x < -60 || x > vue.largeur + 60 || y < -30 || y > vue.hauteur + 30) continue;
    const lignes = lignesEtiquetteBatiment(texte.t);
    const largeur = Math.max(...lignes.map((l) => ctx.measureText(l).width)) + 4;
    const haut = lignes.length * (taille + 1);
    const boite = { x1: x - largeur / 2, x2: x + largeur / 2, y1: y - haut / 2, y2: y + haut / 2 };
    if (prises.some((b) => b.x1 < boite.x2 && boite.x1 < b.x2 && b.y1 < boite.y2 && boite.y1 < b.y2)) continue;
    prises.push(boite);
    lignes.forEach((l, i) => {
      const ly = y + (i - (lignes.length - 1) / 2) * (taille + 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(l, x, ly);
      ctx.fillStyle = '#374151';
      ctx.fillText(l, x, ly);
    });
  }
}
