// Planches de validation des modèles « réalistes » (outil de développement, demande du 03.12) : une planche par bloc, avec
// le 2D de la bibliothèque (« ton 2D »), le nouveau 2D en traits (tiré du modèle 3D), le nouveau 2D en image (le modèle vu
// de dessus) et le modèle 3D sous 3 angles (trois-quarts avant, de côté, trois-quarts arrière).
// ?cles=cle1,cle2 : seulement ces blocs. ?n=3 : seulement le 3e de la liste.
import { dessinerPrimitives } from '../../src/plans-chantier/dessin.js';
import { entreesBibliotheque } from '../../src/plans-chantier/bibliotheque.js';
import { MODELES_REALISTES as BLOCS_REALISTES } from '../../src/vue3d/realiste/index.js';
import { HORS_BIBLIOTHEQUE } from '../../src/vue3d/realiste/hors-bibliotheque.js';
import { dessinerLigne } from '../../src/plans-chantier/dessin.js';
import { styleLigne } from '../../src/topo/plan-chantier.js';
// zones, tas et lignes (demande du 04.12) : à la suite des blocs, numérotés à partir de 301
import { POSES_PLANCHES } from '../../src/vue3d/realiste/poses-planches.js';
import { symboleDeLObjetPose } from '../../src/topo/grue-mobile.js';
const MODELES_REALISTES = [...BLOCS_REALISTES, ...HORS_BIBLIOTHEQUE, ...POSES_PLANCHES];
import { primitivesDuModele, boitePrimitives } from '../../src/vue3d/realiste/plan-2d.js';
import { rendreVue, rendreDessus, boiteModele, VUES, choisirStyle, adoucir } from './studio.js';
import { definirEntreprise, COULEURS_PERRIN } from '../../src/topo/entreprise.js';
import base from '../../src/plans-chantier/symboles-base.json';

const params = new URLSearchParams(location.search);
const cles = params.get('cles')?.split(',') ?? null, seul = params.get('n') ? Number(params.get('n')) : null;
const entrees = entreesBibliotheque(base.symboles);
const zone = document.getElementById('planches');
window.infos = [];

function preparer(canvas) {
  canvas.width = Math.round(canvas.clientWidth * 2);
  canvas.height = Math.round(canvas.clientHeight * 2);
  return canvas.getContext('2d');
}
/** Dessine des primitives centrées sur (cx, cy) à l'échelle e (px par m). */
function dessiner2D(canvas, prims, e, cx, cy) {
  const ctx = preparer(canvas);
  ctx.save(); ctx.translate(canvas.width / 2, canvas.height / 2); ctx.scale(e, -e); ctx.translate(-cx, -cy);
  dessinerPrimitives(ctx, prims, e, e * 0.2);
  ctx.restore();
}

// ?fichier=pelle-20t : un modèle pas encore inscrit dans index.js (fichier de src/vue3d/realiste/modeles)
const fichier = params.get('fichier');
const liste = fichier ? [{ m: (await import(`../../src/vue3d/realiste/modeles/${fichier}.js`)).default, n: 0 }]
  : MODELES_REALISTES.map((m, i) => ({ m, n: i + 1 })).filter((x) => (!cles || cles.includes(x.m.cle)) && (!seul || x.n === seul));
// numéros des planches du 01.12 (déjà connus de l'utilisateur) : la planche d'un bloc garde son numéro
const NUMEROS = { 'base:Compact pneu': 201, 'base:Pelle Chenille 20T': 18, 'base:Pelle Chenille 5t': 19, 'base:Chargeuse': 2, 'base:Dumper Vide': 10, 'base:Compact Tandem': 5, 'base:Manuscop (télescopique rotatif)': 14, 'base:Camion Benne Vide': 27, 'base:Camion Toupie': 32, 'base:Fourgon benne': 34, 'base:Voiture Grise': 37, 'grue:fiche:liebherr-172-ecb': 44, 'base:Benne à béton (grue)': 40, 'base:Base Vie Bureau': 48, 'base:WC homme / femme': 75, 'base:Benne à déchets': 61, 'base:Silo à ciment': 81, 'base:Mât d\'éclairage': 79, 'base:Palette de parpaings': 85, 'base:Bobine de câble': 84, 'base:Cône': 95, 'base:Barrière suisse 2 lattes rouge et blanc': 114, 'base:Feu de chantier': 115, 'dyn:arbre:feuillu:vert': 143 };
// les autres blocs : même numéro que sur les planches du 01.12 (blocs triés par catégorie puis par nom, lignes ensuite)
{
  const ordreCat = ['Engins', 'Véhicules', 'Grues', 'Base-vie', 'Installations', 'Stockage', 'Sécurité', 'Signalisation', 'Arbres'];
  const tri = entrees.filter((e) => e.symbole && e.cle !== 'base:Compacteur monocylindre (terrassement)')
    .sort((a, b) => (ordreCat.indexOf(a.categorie) - ordreCat.indexOf(b.categorie)) || a.nom.localeCompare(b.nom, 'fr'));
  tri.forEach((e, i) => { NUMEROS[e.cle] ??= i + 1; });
  NUMEROS['base:Compacteur monocylindre (terrassement)'] ??= 164;
}
HORS_BIBLIOTHEQUE.forEach((m, i) => { NUMEROS[m.cle] = 301 + i; });
POSES_PLANCHES.forEach((m, i) => { NUMEROS[m.cle] = 401 + i; }); // poses : benne levée, bras déplié, tourelle
window.liste = MODELES_REALISTES.map((m) => ({ cle: m.cle, numero: NUMEROS[m.cle] ?? 0, nom: m.nom ?? entrees.find((e) => e.cle === m.cle)?.nom ?? m.cle }));
if (params.get('liste')) liste.length = 0; // ?liste=1 : seulement la liste (pour capturer.cjs)
/** Pose d'un bloc ; ?etage=3 : une autre pose de l'escalier de la base vie à étage (0 à 7). */
/** ?opt={"benneLevee":true} : réglages 3D en plus (benne levée, bras déplié, tourelle…), pour essayer une pose. */
const OPT = JSON.parse(params.get('opt') || '{}');
const poseDe = (p) => (params.get('etage') && p?.etage ? { ...p, etage: { ...p.etage, pose: Number(params.get('etage')) } } : p);
// ?style=doux : essai d'un style plus doux (04.12) ; ?perrin=1 : couleurs du fichier Perrin (sinon engins gris)
const DOUX = params.get('style') === 'doux';
// ?style=cartoon : essai de modèles redessinés en plus simple (cartoon/index.js), pour les blocs qui en ont un
const CARTOON = params.get('style') === 'cartoon';
const CARTOONS = CARTOON ? (await import('./cartoon/index.js')).CARTOONS : {};
if (DOUX || CARTOON) choisirStyle('doux');
if (params.get('perrin')) definirEntreprise({ nom: 'Perrin', couleurs: { ...COULEURS_PERRIN } });
const gros = params.get('gros'); // ?gros=avant : une seule grande vue (pour regarder les détails)
for (const { m, n } of liste) {
  if (gros) {
    const cv = document.createElement('canvas'); cv.className = 'planche'; cv.style.cssText = 'width:1800px;height:1150px;padding:0;display:block';
    zone.append(cv); cv.width = 1800; cv.height = 1150;
    const o = CARTOONS[m.cle] ? CARTOONS[m.cle]() : m.creer({ pose: poseDe(entreesBibliotheque(base.symboles).find((e) => e.cle === (m.bloc ?? m.cle))?.pose), ...OPT });
    if (DOUX) adoucir(o);
    if (params.get('dir')) VUES.libre = { dir: params.get('dir').split(',').map(Number) };
    rendreVue(cv, o, params.get('dir') ? 'libre' : gros, { zoom: Number(params.get('zoom') || 1), vise: params.get('vise')?.split(',').map(Number) });
    continue;
  }
  const entree = entrees.find((e) => e.cle === (m.bloc ?? m.cle));
  // une pose : le 2D du bloc, avec sa tourelle tournée comme le fait le plan
  const sym = m.bloc && m.options?.tourelle && entree?.symbole ? symboleDeLObjetPose(entrees.map((e) => ({ ...e.symbole, cle: e.cle })), { ...entree.pose, cle: m.bloc, tourelle: m.options.tourelle }) : entree?.symbole;
  const objet = CARTOONS[m.cle] ? CARTOONS[m.cle]() : m.creer({ pose: poseDe(entree?.pose), ...OPT });
  const vue = m.vue2D ?? 'dessus';
  const t0 = performance.now();
  const prims = primitivesDuModele(objet, { vue });
  const dt = Math.round(performance.now() - t0);
  const ptsA = m.contour ?? m.points ?? null;
  const bA = sym ? boitePrimitives(sym.primitives) : ptsA ? [Math.min(...ptsA.map((q) => q[0])) - 0.6, Math.min(...ptsA.map((q) => q[1])) - 0.6, Math.max(...ptsA.map((q) => q[0])) + 0.6, Math.max(...ptsA.map((q) => q[1])) + 0.6] : [-1, -1, 1, 1], bN = boitePrimitives(prims);
  if (DOUX) adoucir(objet);
  const b3 = boiteModele(objet);
  const tris = (() => { let t = 0; objet.traverse((o) => { if (o.isMesh) t += ((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); }); return Math.round(t); })();
  const bx = bA;
  const lB = bx[2] - bx[0], hB = bx[3] - bx[1], empile = lB > hB * 1.15;
  const pl = document.createElement('section'); pl.className = 'planche';
  const dim = (b) => `${(b[2] - b[0]).toFixed(2)} × ${(b[3] - b[1]).toFixed(2)} m`;
  pl.innerHTML = `<header><b>${NUMEROS[m.cle] ?? n}</b><h1>${m.nom ?? entree?.nom ?? m.cle}${DOUX ? ' · essai de style doux' : CARTOON ? ' · essai de style cartoon' : ''}</h1><span>${m.machine ?? ''}</span><small>${m.categorie ?? entree?.categorie ?? ''} · hauteur ${(b3.max.y).toFixed(2)} m</small></header>
  <div class="corps"><div class="deuxd" style="${DOUX || CARTOON ? 'grid-template-rows:1fr 1fr' : ''}">
    <div class="case"><canvas data-v="ancien"></canvas><label>Ton 2D <i>(bibliothèque actuelle, gardé)</i></label><span class="dim">${dim(bA)}</span></div>
    ${DOUX || CARTOON ? `<div class="case"><canvas data-v="doux"></canvas><label>2D ${CARTOON ? 'cartoon' : 'doux'} <i>(essai : le modèle vu de dessus)</i></label></div>` : ''}
  </div><div class="troisd">
    <div class="case"><canvas data-v="avant"></canvas><label>3D · trois-quarts avant</label></div>
    <div class="bas"><div class="case"><canvas data-v="cote"></canvas><label>3D · de côté</label></div><div class="case"><canvas data-v="arriere"></canvas><label>3D · trois-quarts arrière</label></div></div>
  </div></div>`;
  zone.append(pl);
  const c = (v) => pl.querySelector(`[data-v="${v}"]`);
  // le 2D de la bibliothèque (demande du 03.12 : plus de nouveau 2D vu de dessus sur les planches)
  const ca = c('ancien'), e = Math.min((ca.clientWidth * 2 * 0.86) / lB, (ca.clientHeight * 2 * 0.84) / hB, 260);
  const cx = (bx[0] + bx[2]) / 2, cy = (bx[1] + bx[3]) / 2;
  if (sym) dessiner2D(ca, sym.primitives, e, cx, cy);
  else if (m.contour) { // zone ou tas : le contour rempli, comme sur le plan
    const ctx = preparer(ca); ctx.translate(ca.width / 2, ca.height / 2); ctx.scale(e, -e); ctx.translate(-cx, -cy);
    ctx.beginPath(); m.contour.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
    ctx.fillStyle = m.couleur; ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = m.couleur; ctx.lineWidth = 3 / e; ctx.stroke();
  } else if (m.ligne) { // ligne : dessinée par l'appli (même fonction que le plan)
    const ctx = preparer(ca), st = styleLigne(m.ligne);
    dessinerLigne(ctx, m.points.map(([x, y]) => [ca.width / 2 + (x - cx) * e, ca.height / 2 - (y - cy) * e]), st, st.couleur, e / 5, {}, e);
  } else preparer(ca);
  if (DOUX || CARTOON) { preparer(c('doux')); rendreDessus(c('doux'), objet, e, cx, cy); }
  for (const v of ['avant', 'cote', 'arriere']) { preparer(c(v)); rendreVue(c(v), objet, v); }
  window.infos.push(`${m.cle} : ${prims.length} primitives 2D (${dt} ms), ${tris} triangles, 3D ${(b3.max.x - b3.min.x).toFixed(2)} × ${(b3.max.z - b3.min.z).toFixed(2)} × ${b3.max.y.toFixed(2)} m, bloc ${dim(bA)}, nouveau 2D ${dim(bN)}`);
}
window.pret = true;
