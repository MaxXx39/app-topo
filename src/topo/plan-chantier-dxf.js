// Plans de chantier, étape 4 (0.289.0) : export DXF (format AutoCAD R12, lu par AutoCAD et Mensura), en MN95.
// Calques « PC_<phase>_<genre> » (ex. PC_PHASE_1_CLOTURE) ; zones = contours fermés (+ surface écrite si affichée) ;
// lignes = polylignes (les textes des motifs ELEC, EAU… écrits le long) ; pistes et flèches = polylignes épaisses ;
// textes ; symboles = BLOCS (un bloc par symbole utilisé, point de base = centre) insérés avec leur rotation ;
// grues = bloc (grue + châssis) et rayon d'action sur un calque à part (PC_GRUES_RAYON) ; base-vie à étage = bloc par
// pose, ses deux textes (« 1er », « Rez ») écrits à part (modifiables).
import { bornesDesPaires, variablesEtendue, tableVueR12 } from '../export/entete-dxf.js';
import {
  styleLigne, categorieZone, couleurObjet, dimensionsFleche, pointeDeFleche, centreZone, texteSurface, positionsLeLong,
  metresParMm, estPose, texteSymbolesM, texteDuBlocM,
  geometrieCotation, lignesDuTexte, hachureZone, hachureDeLaZone, decalerPolyligne,
} from './plan-chantier.js';
import { couleurAci } from './dxf-plan.js';
import { grueDeLObjet, symboleDeLObjetPose } from './grue-mobile.js';
import { primitivesEtage, echelleDeLObjet, coteChassis } from './symboles.js';
import { chassisDeLaGrue } from './pied-grue-2d.js';
import { fondationGenerique } from './grue-fiche.js';
import { nomDeCalque, texteAscii } from '../export/dxf.js';
import { profilVoie } from './voie-ferree.js';

const f3 = (v) => (Math.abs(v) < 0.0005 ? '0.000' : v.toFixed(3));

let tableAci = null;
/** Numéro de couleur AutoCAD le plus proche d'une couleur '#rrggbb' (les 255 couleurs ACI, 7 = noir / blanc exclu). */
export function aciProche(hex) {
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return 7;
  tableAci ??= Array.from({ length: 255 }, (_, i) => i + 1).filter((n) => n !== 7).map((n) => [n, [1, 3, 5].map((k) => parseInt(couleurAci(n).slice(k, k + 2), 16))]);
  const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  if (c[0] + c[1] + c[2] < 90) return 250; // presque noir : gris très foncé
  let meilleur = 7;
  let dMin = Infinity;
  for (const [n, r] of tableAci) {
    const d = (r[0] - c[0]) ** 2 * 0.3 + (r[1] - c[1]) ** 2 * 0.59 + (r[2] - c[2]) ** 2 * 0.11;
    if (d < dMin) [dMin, meilleur] = [d, n];
  }
  return meilleur;
}

/**
 * Triangles d'un polygone simple (oreilles successives) : liste plate [x, y…] → [[ax, ay, bx, by, cx, cy]…].
 * Polygone tordu (oreille introuvable) : on s'arrête avec ce qui est fait.
 */
export function trianguler(plat) {
  let pts = [];
  for (let i = 0; i + 1 < plat.length; i += 2) pts.push([plat[i], plat[i + 1]]);
  if (pts.length > 2 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-9) pts.pop();
  let aire = 0;
  for (let i = 0; i < pts.length; i++) aire += pts[i][0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * pts[i][1];
  if (aire < 0) pts = pts.reverse();
  const croix = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const dedans = (p, a, b, c) => croix(a, b, p) >= 0 && croix(b, c, p) >= 0 && croix(c, a, p) >= 0;
  const res = [];
  let garde = 0;
  while (pts.length > 3 && garde < 10000) {
    garde += 1;
    let coupe = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length];
      const b = pts[i];
      const c = pts[(i + 1) % pts.length];
      if (croix(a, b, c) <= 1e-12) continue;
      if (pts.some((p) => p !== a && p !== b && p !== c && dedans(p, a, b, c))) continue;
      res.push([...a, ...b, ...c]);
      pts.splice(i, 1);
      coupe = true;
      break;
    }
    if (!coupe) break;
  }
  if (pts.length === 3) res.push([...pts[0], ...pts[1], ...pts[2]]);
  return res;
}

// ------------------------------------------------------------------ Entités R12

const couleurCode = (aci) => (aci == null ? [] : ['62', String(aci)]);
function polyligne(points, calque, { ferme = false, aci = null, largeur = null } = {}) {
  return [
    '0', 'POLYLINE', '8', calque, ...couleurCode(aci), '66', '1', '10', '0', '20', '0', '30', '0', '70', ferme ? '1' : '0',
    ...(largeur ? ['40', f3(largeur), '41', f3(largeur)] : []),
    ...points.flatMap(([x, y]) => ['0', 'VERTEX', '8', calque, '10', f3(x), '20', f3(y), '30', '0']),
    '0', 'SEQEND', '8', calque,
  ];
}
const texte = (x, y, h, angle, t, calque, aci = null) => ['0', 'TEXT', '8', calque, ...couleurCode(aci), '10', f3(x), '20', f3(y), '30', '0', '40', f3(h), '1', texteAscii(t), '50', angle.toFixed(2), '72', '1', '73', '2', '11', f3(x), '21', f3(y), '31', '0'];
const solide = ([ax, ay, bx, by, cx, cy], calque, aci) => ['0', 'SOLID', '8', calque, ...couleurCode(aci), '10', f3(ax), '20', f3(ay), '30', '0', '11', f3(bx), '21', f3(by), '31', '0', '12', f3(cx), '22', f3(cy), '32', '0', '13', f3(cx), '23', f3(cy), '33', '0'];

/** Entités d'une liste de primitives de symbole (repère du bloc), sur le calque 0 (elles prennent celui de l'insertion). */
function entitesPrimitives(prims) {
  const res = [];
  for (const p of prims) {
    const aci = aciProche(p.k);
    if (p.g === 'h') {
      // Remplissage : en triangles pleins s'il n'a qu'un contour (pas de trou) et pas de motif ; sinon ses contours.
      if (p.p.length === 1 && !p.m) for (const t of trianguler(p.p[0])) res.push(...solide(t, '0', aci));
      else for (const c of p.p) res.push(...polyligne(paires(c), '0', { ferme: true, aci }));
    } else if (p.g === 'l') res.push(...polyligne(paires(p.p), '0', { ferme: p.f, aci }));
    else if (p.g === 'c') res.push('0', 'CIRCLE', '8', '0', ...couleurCode(aci), '10', f3(p.x), '20', f3(p.y), '30', '0', '40', f3(p.r));
    else if (p.g === 't') res.push(...texte(p.x, p.y, p.h, p.a ?? 0, p.t, '0', aci));
  }
  return res;
}
function paires(plat) {
  const r = [];
  for (let i = 0; i + 1 < plat.length; i += 2) r.push([plat[i], plat[i + 1]]);
  return r;
}

/** Nom de bloc accepté par AutoCAD (majuscules sans accent, 31 caractères au plus). */
export function nomDeBloc(texteNom, suffixe = '') {
  const base = nomDeCalque(`PC_${texteNom}`);
  return suffixe ? `${base.slice(0, 31 - suffixe.length)}${suffixe}` : base;
}

/**
 * Texte du fichier DXF d'un plan de chantier. objets : ceux à écrire (par défaut : les phases visibles) ; bib :
 * bibliothèque des symboles. Renvoie le texte (CRLF).
 */
export function dxfPlanChantier(plan, bib, objets = null) {
  const texteM = texteSymbolesM(plan);
  const visibles = new Set(plan.phases.filter((p) => p.visible !== false).map((p) => p.id));
  const liste = (objets ?? plan.objets.filter((o) => visibles.has(o.phase))).filter((o) => o.type !== 'construction'); // construction : jamais exportée
  const nomPhase = (id) => plan.phases.find((p) => p.id === id)?.nom ?? 'PHASE';
  const calques = new Map(); // nom → ACI
  const calque = (o, genre, aci) => {
    const nom = nomDeCalque(`PC_${nomPhase(o.phase)}_${genre}`);
    if (!calques.has(nom)) calques.set(nom, aci);
    return nom;
  };
  const blocs = new Map(); // nom → entités
  const entites = [];
  const mParMm = metresParMm(plan);
  for (const o of liste) {
    const aci = aciProche(couleurObjet(plan, o));
    if (o.type === 'zone') {
      const c = calque(o, `ZONE_${categorieZone(o.categorie).nom}`, aci);
      // 0.301.0 : un rond sort en vrai cercle
      if (o.cercle) entites.push('0', 'CIRCLE', '8', c, '10', f3(o.cercle.centre[0]), '20', f3(o.cercle.centre[1]), '30', '0', '40', f3(o.cercle.rayon));
      else entites.push(...polyligne(o.points, c, { ferme: true }));
      // 0.299.0 : hachures = traits (LINE) et petits cercles (points) sur un calque « …_HACHURES ».
      const reglage = hachureDeLaZone(plan, o);
      if (reglage) {
        const h = hachureZone(o.points, reglage);
        const ch = calque(o, `ZONE_${categorieZone(o.categorie).nom}_HACHURES`, o.hachure.couleur ? aciProche(o.hachure.couleur) : aci);
        for (const [x1, y1, x2, y2] of h.segments) entites.push('0', 'LINE', '8', ch, '10', f3(x1), '20', f3(y1), '30', '0', '11', f3(x2), '21', f3(y2), '31', '0');
        for (const [x, y] of h.points) entites.push('0', 'CIRCLE', '8', ch, '10', f3(x), '20', f3(y), '30', '0', '40', f3(0.25 * mParMm));
      }
      const etiq = [o.etiquette, o.afficherSurface ? texteSurface(o.points) : null].filter(Boolean).join(' · ');
      if (etiq) {
        const [x, y] = centreZone(o.points);
        entites.push(...texte(x, y, 3 * mParMm, 0, etiq, c));
      }
    } else if (o.type === 'ligne') {
      const st = styleLigne(o.style);
      const c = calque(o, st.nom.replace(/\s+[<>].*$/, ''), aci);
      if (st.motif?.type === 'rail') {
        // 0.442.0 (n° 118) : voie ferrée = axe, les deux rails (milieu du champignon), crête et pied du ballast (mesures v30)
        const pv = profilVoie();
        entites.push(...polyligne(o.points, c));
        for (const d of [pv.rail, pv.crete, pv.pied]) for (const s of [1, -1]) entites.push(...polyligne(decalerPolyligne(o.points, s * d), c));
      } else entites.push(...polyligne(o.points, c, st.motif?.largeurM ? { largeur: (o.largeurM ?? st.motif.largeurM) * (o.echelleMotif ?? 1) } : {}));
      if (st.motif?.type === 'texte') {
        for (const r of positionsLeLong(o.points, st.motif.pasMm * mParMm * (o.echelleMotif ?? 1))) {
          const a = (r.angle * 180) / Math.PI;
          const lisible = a > 90 || a < -90 ? a + 180 : a;
          entites.push(...texte(r.x, r.y, st.motif.tailleMm * mParMm * (o.echelleMotif ?? 1), lisible, st.motif.texte, c));
        }
      }
    } else if (o.type === 'piste') {
      entites.push(...polyligne(o.points, calque(o, 'PISTE', aci), { largeur: o.largeur ?? 4 }));
    } else if (o.type === 'fleche' && o.points.length >= 2) {
      const c = calque(o, 'CIRCULATION', aci);
      const dim = dimensionsFleche(o);
      const tete = pointeDeFleche(o.points.at(-2), o.points.at(-1), dim.longueurPointe, dim.largeurPointe);
      const base = [(tete[1][0] + tete[2][0]) / 2, (tete[1][1] + tete[2][1]) / 2];
      entites.push(...polyligne([...o.points.slice(0, -1), base], c, { largeur: dim.largeur }));
      entites.push(...solide([...tete[0], ...tete[1], ...tete[2]], c, null));
    } else if (o.type === 'cotation') {
      const g = geometrieCotation(o);
      if (!g) continue;
      const c = calque(o, 'COTATIONS', aci);
      for (const [a, b] of g.lignes) entites.push(...polyligne([a, b], c));
      if (g.arc) entites.push(...polyligne(g.arc, c));
      const L = 2.6 * mParMm;
      for (const f of g.fleches) {
        const n = [-f.dir[1], f.dir[0]];
        const b1 = [f.p[0] + f.dir[0] * L + n[0] * L * 0.22, f.p[1] + f.dir[1] * L + n[1] * L * 0.22];
        const b2 = [f.p[0] + f.dir[0] * L - n[0] * L * 0.22, f.p[1] + f.dir[1] * L - n[1] * L * 0.22];
        entites.push(...solide([...f.p, ...b1, ...b2], c, null));
      }
      entites.push(...texte(g.texte.p[0], g.texte.p[1], texteM, g.texte.angle, g.texte.t, c));
    } else if (o.type === 'texte') {
      const c = calque(o, 'TEXTES', o.couleur ? aci : 7);
      lignesDuTexte(o.texte).forEach((l, i, a) => entites.push(...texte(o.point[0], o.point[1] - (i - (a.length - 1) / 2) * (o.taille ?? 1) * 1.25, o.taille ?? 1, 0, l, c)));
      if (o.repere) entites.push('0', 'LINE', '8', c, '10', f3(o.point[0]), '20', f3(o.point[1]), '30', '0', '11', f3(o.repere[0]), '21', f3(o.repere[1]), '31', '0');
    } else if (estPose(o)) {
      const k = echelleDeLObjet(o);
      const pose = blocDuPose(o, bib, texteDuBlocM(plan, o) / k);
      if (!pose) continue;
      if (!blocs.has(pose.nom)) blocs.set(pose.nom, entitesPrimitives(pose.primitives));
      const c = calque(o, o.type === 'grue' ? 'GRUES' : 'SYMBOLES', 7);
      entites.push('0', 'INSERT', '8', c, '2', pose.nom, '10', f3(o.point[0]), '20', f3(o.point[1]), '30', '0', ...(k !== 1 ? ['41', f3(k), '42', f3(k), '43', f3(k)] : []), '50', (o.rotation ?? 0).toFixed(2));
      if (o.etiquette) entites.push(...texte(o.point[0], o.point[1], texteDuBlocM(plan, o), o.rotation ?? 0, o.etiquette, c));
      if (o.type === 'grue' && o.rayon !== false) {
        const r = nomDeCalque('PC_GRUES_RAYON');
        calques.set(r, 30);
        entites.push('0', 'CIRCLE', '8', r, '10', f3(o.point[0]), '20', f3(o.point[1]), '30', '0', '40', f3(pose.fleche));
      }
      if (o.etage) {
        const a = ((o.rotation ?? 0) * Math.PI) / 180;
        (o.etage.textes ?? ['1er', 'Rez']).forEach((t, i) => {
          const dy = (i ? -0.55 : 0.55) + 0.12;
          entites.push(...texte(o.point[0] - Math.sin(a) * dy, o.point[1] + Math.cos(a) * dy, 0.55, o.rotation ?? 0, t, c));
        });
      }
    }
  }
  return ecrire(calques, blocs, entites);
}

/** Bloc d'un élément posé : { nom, primitives, fleche } (grue = châssis + grue ; à étage = escalier + 2 conteneurs). */
export function blocDuPose(o, bib, texteU = null) {
  let pose = blocDuPoseBrut(o, bib);
  if (pose && o.sansTexte && pose.primitives.some((p) => p.g === 't' && !p.brut)) {
    pose = { ...pose, nom: nomDeBloc(pose.base ?? pose.nom, '_SANSTXT'), primitives: pose.primitives.filter((p) => !(p.g === 't' && !p.brut)) };
  }
  if (!pose || !texteU || !pose.primitives.some((p) => p.g === 't' && !p.brut)) return pose;
  // Texte de la même taille partout (0.292.0) : sa hauteur est écrite dans le bloc ; le nom du bloc la rappelle.
  return { ...pose, nom: nomDeBloc(pose.base ?? pose.nom, `_T${Math.round(texteU * 100)}`), primitives: pose.primitives.map((p) => (p.g === 't' && !p.brut ? { ...p, h: texteU } : p)) };
}

function blocDuPoseBrut(o, bib) {
  if (o.type === 'grue') {
    const g = grueDeLObjet(bib, o);
    if (!g) return null;
    const ch = chassisDeLaGrue(bib, o); // 0.431.0 : ou le pied tiré de la 3D (nouveau2D)
    const orient = o.modele === 'mobile' ? `_${g.tonnes}T_T${Math.round(Number(o.tourelle) || 0)}${o.stabilisateurs === false ? '_SANS' : ''}${o.repliee ? '_REPLIEE' : ''}` : Number(o.rotationFleche) ? `_R${Math.round(o.rotationFleche)}` : '';
    const base = g.nomBloc ?? `GRUE_${o.modele === 'auto' ? 'AUTO' : o.modele === 'mobile' ? 'MOBILE' : 'TOUR'}_${g.fleche}M${ch ? `_${ch.cote.toFixed(2)}` : ''}${orient}`;
    const generique = o.modele === 'tour' || o.modele === 'auto' || !o.modele;
    const fond = generique ? fondationGenerique(o, coteChassis(o.chassis) ?? (o.modele === 'auto' ? 4.2 : 4.5)) : []; // 0.374.0
    const suffixe = fond.length ? (o.radier ? `_RADIER_${Number(o.radierL) || 5}X${Number(o.radierB) || 5}` : `_MASSIFS_${Number(o.massifL) || 2}`) : '';
    const texteLibre = generique && String(o.texteFleche ?? '').trim() ? `_TX${[...String(o.texteFleche).trim()].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36)}` : ''; // un bloc par texte
    return { base: base + suffixe + texteLibre, nom: nomDeBloc(base + suffixe + texteLibre), primitives: [...fond, ...(ch?.primitives ?? []), ...g.primitives], fleche: g.fleche };
  }
  if (o.etage) {
    const et = primitivesEtage(bib, o.etage.pose ?? 0);
    return et ? { base: `BASE_VIE_ETAGE_P${(o.etage.pose ?? 0) + 1}`, nom: nomDeBloc(`BASE_VIE_ETAGE_P${(o.etage.pose ?? 0) + 1}`), primitives: [...et.dessous, ...et.rez, ...et.etage] } : null;
  }
  const s = symboleDeLObjetPose(bib, o);
  const t = s?.pivote && Number(o.tourelle) ? `_T${Math.round(o.tourelle)}` : '';
  return s ? { base: s.nom + t, nom: nomDeBloc(s.nom + t), primitives: s.primitives } : null;
}

function ecrire(calques, blocs, entites) {
  // 0.395.0 : étendue et vue de départ centrée sur le dessin (sinon AutoCAD ouvre sur 0 / 0).
  const bornes = bornesDesPaires(entites);
  const lignes = [
    '0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '6', ...variablesEtendue(bornes), '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', ...tableVueR12(bornes), '0', 'TABLE', '2', 'LAYER', '70', String(calques.size + 1),
    '0', 'LAYER', '2', '0', '70', '0', '62', '7', '6', 'CONTINUOUS',
    ...[...calques].flatMap(([nom, aci]) => ['0', 'LAYER', '2', nom, '70', '0', '62', String(aci ?? 7), '6', 'CONTINUOUS']),
    '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'BLOCKS',
    ...[...blocs].flatMap(([nom, ents]) => ['0', 'BLOCK', '8', '0', '2', nom, '70', '0', '10', '0', '20', '0', '30', '0', '3', nom, ...ents, '0', 'ENDBLK', '8', '0']),
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ...entites, '0', 'ENDSEC', '0', 'EOF',
  ];
  return `${lignes.join('\r\n')}\r\n`;
}
