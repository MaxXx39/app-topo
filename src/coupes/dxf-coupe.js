// Export DXF des coupes (0.370.0, Exporter de la fenêtre Coupe) : chaque coupe dessinée « à plat » (X = distance depuis
// le début, m ; Y = altitude, m, hauteurs multipliées par l'exagération de la coupe à partir du point le plus bas), les
// coupes l'une sous l'autre (15 m entre deux). Calques : COUPE_<nom>_CADRE, _SURF_<surface>, _POINTS, _OBJETS, _RESEAUX,
// _CADASTRE, _PROFONDEUR, _MESURES. Les textes donnent les vraies altitudes.
import { ecrireDxf, polyligne3D, texteCentre, nomDeCalque, texteAscii } from '../export/dxf.js';
import { longueurCoupe, cotesLongueur, cotesAltitude, mesureDansCoupe } from '../topo/coupe.js';
import { formaterNombre } from '../topo/format.js';

const ECART_ENTRE_COUPES = 15; // m (dans le dessin) entre deux coupes
const COULEURS = { CADRE: 8, POINTS: 7, OBJETS: 9, RESEAUX: 6, CADASTRE: 3, PROFONDEUR: 254, MESURES: 2 };

/** Cercle DXF (centre { est, nord }, rayon m). */
function cercle(centre, rayon, calque) {
  return ['0', 'CIRCLE', '8', calque, '10', centre.est.toFixed(4), '20', centre.nord.toFixed(4), '30', '0', '40', rayon.toFixed(4)];
}

/**
 * Texte DXF de toutes les coupes.
 * liste : [{ coupe: { nom, debut, fin, exageration }, profils: [{ nom, lignes: [[{ distance, altitude }]] }],
 *   options: { points, objets, tuyaux, limites, arrieres, mesures } } ] (mêmes données que preparerDessinCoupe, en m).
 */
export function genererDxfCoupes(liste) {
  const calques = new Map();
  const entites = [];
  let base = null; // Y du point le plus bas de la coupe en cours (dans le dessin)
  for (const { coupe, profils = [], options = {} } of liste) {
    if (!coupe.debut || !coupe.fin) continue;
    const longueur = longueurCoupe(coupe.debut, coupe.fin);
    const e = coupe.exageration || 1;
    const { points = [], objets = [], tuyaux = [], limites = [], arrieres = [], mesures = [] } = options;
    const altitudes = [
      ...profils.flatMap((p) => p.lignes.flat().map((q) => q.altitude)),
      ...arrieres.flatMap((p) => p.lignes.flat().map((q) => q.altitude)),
      ...points.map((p) => p.altitude),
      ...objets.flatMap((o) => o.points.map((p) => p.z)),
      ...tuyaux.flatMap((t) => [t.fe, t.fe + (t.diametre ?? 0)]),
      ...limites.map((l) => l.altitude),
    ].filter(Number.isFinite);
    if (altitudes.length === 0) continue;
    const zMin = Math.min(...altitudes);
    const zMax = Math.max(Math.max(...altitudes), zMin + 1);
    // 1re coupe à ses vraies altitudes ; les suivantes sous la précédente (titre compris, 4 m au-dessus du haut).
    base = base === null ? zMin : base - ECART_ENTRE_COUPES - (zMax - zMin) * e - 4;
    const yDe = (z) => base + (z - zMin) * e;
    const pt = (x, z) => ({ est: x, nord: yDe(z), altitude: 0 });
    const prefixe = `COUPE_${nomDeCalque(coupe.nom)}`;
    const calque = (suite, couleur) => {
      const nom = nomDeCalque(`${prefixe}_${suite}`);
      if (!calques.has(nom)) calques.set(nom, couleur);
      return nom;
    };
    // Cadre : ligne de base, graduations des longueurs et des altitudes, titre.
    const cadre = calque('CADRE', COULEURS.CADRE);
    entites.push(...polyligne3D([pt(0, zMin), pt(longueur, zMin)], false, cadre));
    entites.push(...polyligne3D([pt(0, zMin), pt(0, zMax)], false, cadre));
    for (const d of cotesLongueur(longueur)) {
      entites.push(...polyligne3D([pt(d, zMin), { est: d, nord: yDe(zMin) - 0.3, altitude: 0 }], false, cadre));
      entites.push(texteCentre({ est: d, nord: yDe(zMin) - 1, altitude: 0 }, 0.4, 0, formaterNombre(d), cadre));
    }
    for (const z of cotesAltitude(zMin, zMax)) {
      entites.push(texteCentre({ est: -2, nord: yDe(z), altitude: 0 }, 0.4, 0, formaterNombre(z), cadre));
    }
    entites.push(texteCentre({ est: 0, nord: yDe(zMax) + 1.5, altitude: 0 }, 0.8, 0, texteAscii(coupe.nom), cadre));
    entites.push(texteCentre({ est: longueur, nord: yDe(zMax) + 1.5, altitude: 0 }, 0.8, 0, texteAscii(`${coupe.nom}'`), cadre));
    entites.push(texteCentre({ est: longueur / 2, nord: yDe(zMax) + 3, altitude: 0 }, 0.6, 0, texteAscii(`Coupe ${coupe.nom} - ${coupe.nom}'${e > 1 ? ` (hauteurs x${e})` : ''}`), cadre));
    // Surfaces (une couleur par surface : numéros 1 à 6 tour à tour).
    profils.forEach((p, i) => {
      const c = calque(`SURF_${p.nom}`, (i % 6) + 1);
      for (const ligne of p.lignes) if (ligne.length >= 2) entites.push(...polyligne3D(ligne.map((q) => pt(q.distance, q.altitude)), false, c));
    });
    const profondeur = calque('PROFONDEUR', COULEURS.PROFONDEUR);
    for (const p of arrieres) for (const ligne of p.lignes) if (ligne.length >= 2) entites.push(...polyligne3D(ligne.map((q) => pt(q.distance, q.altitude)), false, profondeur));
    const cObjets = calque('OBJETS', COULEURS.OBJETS);
    for (const o of objets) if (o.points.length >= 2) entites.push(...polyligne3D(o.points.map((q) => pt(q.x, q.z)), o.ferme, o.pale ? profondeur : cObjets));
    const cReseaux = calque('RESEAUX', COULEURS.RESEAUX);
    for (const t of tuyaux) {
      // Tuyau : cercle (sans l'étirement de biais, ni l'exagération : à sa vraie taille).
      entites.push(cercle(pt(t.x, t.fe + (t.diametre ?? 0) / 2), Math.max(0.01, (t.diametre ?? 0) / 2), cReseaux));
      if (t.forme?.length > 1) entites.push(...polyligne3D(t.forme.map((q) => pt(q.x, q.z)), false, cReseaux));
    }
    const cCadastre = calque('CADASTRE', COULEURS.CADASTRE);
    for (const l of limites) entites.push(...polyligne3D([pt(l.distance, l.altitude), { est: l.distance, nord: yDe(l.altitude) + 2, altitude: 0 }], false, cCadastre));
    const cPoints = calque('POINTS', COULEURS.POINTS);
    for (const p of points) {
      entites.push(cercle(pt(p.distance, p.altitude), 0.1, cPoints));
      entites.push(texteCentre({ est: p.distance, nord: yDe(p.altitude) + 0.4, altitude: 0 }, 0.3, 0, texteAscii(String(p.nom ?? '')), cPoints));
    }
    const cMesures = calque('MESURES', COULEURS.MESURES);
    for (const { a, b } of mesures) {
      const m = mesureDansCoupe(a, b);
      entites.push(...polyligne3D([pt(a.distance, a.altitude), pt(b.distance, b.altitude)], false, cMesures));
      const texte = `${formaterNombre(m.horizontale)} m - dh ${formaterNombre(m.denivele)} m${m.pente == null ? '' : ` - ${m.pente.toFixed(1)} %`}`;
      entites.push(texteCentre({ est: (a.distance + b.distance) / 2, nord: Math.max(yDe(a.altitude), yDe(b.altitude)) + 0.5, altitude: 0 }, 0.35, 0, texteAscii(texte), cMesures));
    }
  }
  return ecrireDxf(calques, entites);
}
