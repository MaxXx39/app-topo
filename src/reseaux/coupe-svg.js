// Coupes des réseaux, dessinées en SVG (texte) : en travers (le tuyau est un cercle, avec sa tranchée) et dans l'axe
// (le tuyau est une bande qui suit la pente). Rien ici ne touche l'écran : tout est testé.
// Unités : m. Dans la coupe en travers, x = distance depuis le bord gauche de la coupe ; dans l'axe, d = distance depuis
// le début du réseau. Les altitudes sont des z.
import { couleurDuReseau, formeTranchee, pentesDesSegments, longueurReseau, HAUTEUR_SANS_SURFACE, diametreDuSegment, diametreAuSommet } from '../topo/reseau.js';
import { echapper } from '../outils/echapper.js';
import { svgObjetsIfc } from '../plan/coupe-ifc.js';

const f = (v) => v.toFixed(1);
const nombre3 = (v) => v.toFixed(3);

/** Échelle et décalage pour faire tenir x ∈ [x0, x1] et z ∈ [z0, z1] dans largeur × hauteur (marges comprises). */
function cadre({ x0, x1, z0, z1, largeur, hauteur, marge = 12, exageration = 1 }) {
  const sx = (largeur - 2 * marge) / Math.max(x1 - x0, 1e-6);
  const sz = Math.min(sx * exageration, (hauteur - 2 * marge) / Math.max(z1 - z0, 1e-6));
  // Si la hauteur limite, x est réduit aussi pour que l'exagération demandée soit gardée.
  const sxFinal = exageration >= 1 ? Math.min(sx, sz / exageration) : sx;
  return {
    X: (x) => marge + (x - x0) * sxFinal + (largeur - 2 * marge - (x1 - x0) * sxFinal) / 2,
    Z: (z) => hauteur - marge - (z - z0) * sz,
    sx: sxFinal,
    sz,
  };
}

/**
 * Coupe en travers. coupe : résultat de coupeEnTravers ; terrain : [{ x, z }] (profil de la surface le long de la coupe,
 * peut être vide) ; terrainEn(x) : altitude du terrain ou null ; ifc : objets des maquettes IFC coupés (0.262.0, points
 * { x, z }) ; options : { largeur, hauteur }.
 * Renvoie le SVG (texte).
 */
export function svgCoupeEnTravers({ coupe, terrain = [], terrainEn = null, ifc = [], commune = null, largeur = 720, hauteur = 320 }) {
  if (!coupe) return '';
  const largeurCoupe = 2 * coupe.demiLargeur;
  // 0.427.0 (n° 76) : commune = { forme [{ x, z }], ids (réseaux de la tranchée commune) } : leurs tranchées seules ne sont pas dessinées.
  const dansCommune = (t) => Boolean(commune?.forme) && commune.ids.includes(t.reseau.id);
  const formes = coupe.tuyaux.filter((t) => t.reseau.tranchee && !dansCommune(t)).map((t) => ({ t, forme: formeTranchee(t.x, t.fe, t.reseau.tranchee, terrainEn) }));
  const formeCommune = commune?.forme ?? [];
  const zs = [
    ...coupe.tuyaux.flatMap((t) => [t.fe, t.fe + (t.diametre ?? t.reseau.diametre)]),
    ...formes.flatMap(({ forme }) => forme.map((p) => p.z)),
    ...formeCommune.map((p) => p.z),
    ...terrain.map((p) => p.z),
  ];
  const xs = [0, largeurCoupe, ...formes.flatMap(({ forme }) => forme.map((p) => p.x)), ...formeCommune.map((p) => p.x)];
  const z0 = Math.min(...zs, ...formes.map(({ t }) => t.fe - t.reseau.tranchee.hauteur)) - 0.3;
  const z1 = Math.max(...zs) + 0.3;
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const c = cadre({ x0, x1, z0, z1, largeur, hauteur });
  const pts = (liste) => liste.map((p) => `${f(c.X(p.x))},${f(c.Z(p.z))}`).join(' ');
  let s = `<svg class="svg-coupe-reseau" viewBox="0 0 ${largeur} ${hauteur}" width="100%" role="img" aria-label="Coupe en travers">`;
  // Maquettes IFC (0.262.0) : sous tout le reste (le cadre est fait pour les tuyaux : ce qui dépasse est coupé).
  s += svgObjetsIfc(ifc, c.X, c.Z);
  // Tranchées d'abord (sous les tuyaux).
  for (const { t, forme } of formes) {
    s += `<polygon class="tranchee-coupe" points="${pts(forme)}" data-reseau="${echapper(t.reseau.id)}" />`;
  }
  if (formeCommune.length > 2) {
    s += `<polygon class="tranchee-coupe tranchee-commune-coupe" points="${pts(formeCommune)}" />`;
    s += `<polyline class="fond-tranchee-coupe fond-commune-coupe" points="${pts(formeCommune.slice(1, -1))}" />`;
  }
  if (terrain.length > 1) s += `<polyline class="terrain-coupe" points="${pts(terrain)}" />`;
  // La ligne de la canne : au milieu, celle du réseau choisi.
  for (const t of coupe.tuyaux) {
    const r = t.reseau;
    const couleur = couleurDuReseau(r);
    const dm = t.diametre ?? r.diametre;
    const rayon = Math.max(3, (dm / 2) * c.sx);
    const cx = c.X(t.x);
    const cy = c.Z(t.fe + dm / 2);
    s += `<circle class="tuyau-coupe" cx="${f(cx)}" cy="${f(cy)}" r="${f(rayon)}" style="stroke:${couleur};fill:${couleur}33" data-reseau="${echapper(r.id)}" />`;
    s += `<circle class="fe-coupe" cx="${f(cx)}" cy="${f(c.Z(t.fe))}" r="3" />`;
    s += `<text class="texte-coupe" x="${f(cx + rayon + 4)}" y="${f(cy - rayon - 2)}" style="fill:${couleur}">${echapper(r.nom)} · Ø${Math.round(dm * 1000)} · FE ${nombre3(t.fe)}</text>`;
  }
  s += '</svg>';
  return s;
}

/** Facteur d'exagération des hauteurs pour la coupe dans l'axe (1, 2, 3, 5, 10, 20) : le plus grand qui tient. */
export function exagerationAuto(longueur, zmin, zmax, largeur = 720, hauteur = 300) {
  const sx = (largeur - 24) / Math.max(longueur, 1e-6);
  const span = Math.max(zmax - zmin, 1e-6);
  let choisi = 1;
  for (const e of [1, 2, 3, 5, 10, 20]) if (span * sx * e <= hauteur - 24) choisi = e;
  return choisi;
}

/**
 * Coupe dans l'axe d'un réseau. terrain : liste de morceaux [[{ d, z }]] (profil de la surface le long du réseau) ;
 * ifc : objets des maquettes IFC coupés le long du réseau (0.262.0, points { x = distance, z }) ;
 * croisements : [{ reseau, d, fe }] ; position : { d, fe } de la canne ou null (fe = altitude de la canne) ;
 * fenetre : { d0, d1 } pour ne montrer qu'une partie du réseau (profil en long autour de la canne) ;
 * exageration : facteur des hauteurs imposé (sinon choisi tout seul), la hauteur du dessin grandit alors s'il le faut.
 * Renvoie { svg, exageration }.
 */
export function svgCoupeAxe({ reseau, terrain = [], croisements = [], ifc = [], position = null, fenetre = null, largeur = 720, hauteur: hauteurVoulue = 300, exageration: exagerationVoulue = null }) {
  const L = longueurReseau(reseau);
  const t = reseau.tranchee;
  const sommetsD = [];
  let cumul = 0;
  reseau.sommets.forEach((s, i) => {
    if (i > 0) cumul += Math.hypot(s.est - reseau.sommets[i - 1].est, s.nord - reseau.sommets[i - 1].nord);
    sommetsD.push({ d: cumul, fe: s.fe, interpole: Boolean(s.interpole) });
  });
  const zs = [
    ...sommetsD.flatMap((s, k) => [s.fe, s.fe + diametreAuSommet(reseau, k), ...(t ? [s.fe - t.hauteur] : []), ...(t && terrain.length === 0 ? [s.fe + HAUTEUR_SANS_SURFACE] : [])]),
    ...terrain.flat().map((p) => p.z),
  ];
  const zmin = Math.min(...zs) - 0.2;
  const zmax = Math.max(...zs) + 0.2;
  const [d0, d1] = fenetre ? [fenetre.d0, fenetre.d1] : [0, L];
  // 0.527.0 (n° 193) : exagération choisie (profil en grand) : le dessin grandit en hauteur pour la garder (6000 au plus).
  const hauteur = exagerationVoulue
    ? Math.max(hauteurVoulue, Math.min(6000, Math.ceil((zmax - zmin) * ((largeur - 24) / Math.max(d1 - d0, 1e-6)) * exagerationVoulue) + 24))
    : hauteurVoulue;
  const exageration = exagerationVoulue ?? exagerationAuto(d1 - d0, zmin, zmax, largeur, hauteur);
  const c = cadre({ x0: d0, x1: d1, z0: zmin, z1: zmax, largeur, hauteur, exageration });
  const P = (d, z) => `${f(c.X(d))},${f(c.Z(z))}`;
  const couleur = couleurDuReseau(reseau);
  let s = `<svg class="svg-coupe-reseau" viewBox="0 0 ${largeur} ${hauteur}" width="100%" role="img" aria-label="Coupe dans l'axe">`;
  // Maquettes IFC (0.262.0, x = distance le long de la ligne) : sous tout le reste.
  s += svgObjetsIfc(ifc, c.X, c.Z);
  // Tranchée : entre le fond et le terrain (ou FE + 1,5 m sans surface).
  if (t) {
    const haut = terrain.length > 0 ? terrain.flat() : sommetsD.map((p) => ({ d: p.d, z: p.fe + HAUTEUR_SANS_SURFACE }));
    const fond = sommetsD.map((p) => ({ d: p.d, z: p.fe - t.hauteur }));
    s += `<polygon class="tranchee-coupe" points="${[...haut.map((p) => P(p.d, p.z)), ...[...fond].reverse().map((p) => P(p.d, p.z))].join(' ')}" />`;
    s += `<polyline class="fond-tranchee-coupe" points="${fond.map((p) => P(p.d, p.z)).join(' ')}" />`;
  }
  for (const morceau of terrain) s += `<polyline class="terrain-coupe" points="${morceau.map((p) => P(p.d, p.z)).join(' ')}" />`;
  // Tuyau : la bande entre le FE et le FE + diamètre.
  // 0.414.0 (n° 66) : un morceau par tronçon (le diamètre peut changer d'un tronçon à l'autre).
  for (let i = 0; i + 1 < sommetsD.length; i++) {
    const [a, b] = [sommetsD[i], sommetsD[i + 1]];
    const dm = diametreDuSegment(reseau, i);
    s += `<polygon class="tuyau-coupe" points="${[P(a.d, a.fe), P(b.d, b.fe), P(b.d, b.fe + dm), P(a.d, a.fe + dm)].join(' ')}" style="stroke:${couleur};fill:${couleur}33" />`;
  }
  // Réseaux qui croisent : un petit rectangle de la largeur du tuyau.
  for (const x of croisements) {
    const dm = Math.max(0.1, x.diametre ?? x.reseau.diametre);
    const col = couleurDuReseau(x.reseau);
    s += `<rect class="tuyau-coupe" x="${f(c.X(x.d) - 6)}" y="${f(c.Z(x.fe + dm))}" width="12" height="${f(Math.max(3, dm * c.sz))}" style="stroke:${col};fill:${col}55" />`;
    s += `<text class="texte-coupe" x="${f(c.X(x.d) + 9)}" y="${f(c.Z(x.fe + dm) - 3)}" style="fill:${col}">${echapper(x.reseau.nom)}</text>`;
  }
  // Sommets : un point de FE avec sa valeur.
  sommetsD.forEach((p, i) => {
    s += `<circle class="fe-coupe" cx="${f(c.X(p.d))}" cy="${f(c.Z(p.fe))}" r="4" />`;
    const bord = i === sommetsD.length - 1 ? -1 : 1;
    // 0.266.0 : FE interpolé (pas tapé) : gris italique, « interpolé ».
    s += p.interpole
      ? `<text class="texte-coupe fe-interpole-coupe" x="${f(c.X(p.d) + 5 * bord)}" y="${f(c.Z(p.fe) + 16)}" text-anchor="${bord < 0 ? 'end' : 'start'}">${nombre3(p.fe)} interpolé</text>`
      : `<text class="texte-coupe" x="${f(c.X(p.d) + 5 * bord)}" y="${f(c.Z(p.fe) + 16)}" text-anchor="${bord < 0 ? 'end' : 'start'}" style="fill:${couleur}">${nombre3(p.fe)}</text>`;
  });
  // Pente de chaque segment, au milieu.
  pentesDesSegments(reseau).forEach((pente, i) => {
    if (pente == null) return;
    const dm = (sommetsD[i].d + sommetsD[i + 1].d) / 2;
    const zm = (sommetsD[i].fe + sommetsD[i + 1].fe) / 2 - diametreDuSegment(reseau, i);
    s += `<text class="pente-coupe" x="${f(c.X(dm))}" y="${f(c.Z(zm) + 14)}" text-anchor="middle">${pente >= 0 ? '↗ +' : '↘ −'}${Math.abs(pente).toFixed(2)} %</text>`;
  });
  if (position) s += `<circle class="canne-coupe" cx="${f(c.X(position.d))}" cy="${f(c.Z(position.fe))}" r="7" />`;
  s += '</svg>';
  return { svg: s, exageration };
}
