// Export des réseaux (0.405.0, demande n° 39, étape 3) : catégorie « Réseaux » de la fenêtre Exporter.
// - DXF : chaque réseau = une polyligne 3D au fil d'eau (Z = FE, m), sur son calque RESEAU_<type>_<nom>, avec son nom
//   (et son Ø) au premier point ;
// - CSV : une ligne par point : réseau, type, Ø (mm), point, Est, Nord, FE, distance en plan depuis le début (m) et pente
//   vers le point suivant (%, positive en montant vers la fin : pentesDesSegments de topo/reseau.js).
// FE = fil d'eau = bas extérieur du tuyau (décision de l'utilisateur), tel qu'il est rangé dans le réseau.
import { ecrireDxf, polyligne3D, texteCentre, nomDeCalque, texteAscii } from './dxf.js';
import { pentesDesSegments, diametreAuSommet } from '../topo/reseau.js';
import { fixe3 } from '../topo/format.js';

// Couleur DXF (ACI) de chaque type ; 7 (blanc / noir) pour les autres.
const COULEURS_TYPES = { Drainage: 3, EU: 32, EC: 5, AEP: 4, Gaz: 2 };

/** Texte du réseau écrit sur le plan : « EU 1 Ø 200 ». */
const etiquette = (r) => `${r.nom}${r.diametre ? ` Ø ${enMm(r.diametre)}` : ''}`;

/** Diamètre en mm (0.414.0 : le réseau le garde en m ; un nombre déjà en mm, plus de 5, est laissé tel quel). */
export const enMm = (d) => (Number.isFinite(d) && d > 0 ? Math.round(d < 5 ? d * 1000 : d) : '');

/** Texte DXF R12 des réseaux [{ type, nom, diametre, sommets: [{ est, nord, fe }] }]. */
export function dxfReseaux(reseaux) {
  const calques = new Map();
  const entites = [];
  for (const r of reseaux) {
    const sommets = (r.sommets ?? []).filter((s) => Number.isFinite(s.est) && Number.isFinite(s.nord));
    if (sommets.length < 2) continue;
    const calque = nomDeCalque(`RESEAU_${r.type ?? ''}_${r.nom ?? ''}`);
    calques.set(calque, COULEURS_TYPES[r.type] ?? 7);
    const points = sommets.map((s) => ({ est: s.est, nord: s.nord, altitude: Number.isFinite(s.fe) ? s.fe : 0 }));
    entites.push(...polyligne3D(points, false, calque));
    entites.push(texteCentre({ ...points[0], nord: points[0].nord + 0.4 }, 0.3, 0, texteAscii(etiquette(r)), calque));
  }
  return ecrireDxf(calques, entites);
}

/** Champ CSV (point-virgule). */
const champ = (v) => {
  const t = String(v ?? '');
  return /[;"\r\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
};
const nombre = (v) => (Number.isFinite(v) ? fixe3(v) : '');

/** CSV des réseaux : une ligne par point (voir en tête du fichier). */
export function csvReseaux(reseaux) {
  const lignes = [['Réseau', 'Type', 'Ø (mm)', 'Point', 'Est', 'Nord', 'FE', 'Distance (m)', 'Pente vers le suivant (%)'].join(';')];
  for (const r of reseaux) {
    const sommets = r.sommets ?? [];
    const pentes = sommets.length >= 2 ? pentesDesSegments(r) : [];
    let distance = 0;
    sommets.forEach((s, i) => {
      if (i > 0) distance += Math.hypot(s.est - sommets[i - 1].est, s.nord - sommets[i - 1].nord);
      const pente = pentes[i];
      lignes.push([champ(r.nom), champ(r.type), champ(enMm(diametreAuSommet(r, i)))  /* 0.414.0 (n° 66) : Ø du tronçon qui arrive au point */, champ(s.nom ?? i + 1), nombre(s.est), nombre(s.nord), nombre(s.fe), nombre(distance), Number.isFinite(pente) ? pente.toFixed(2) : ''].join(';'));
    });
  }
  return `${lignes.join('\r\n')}\r\n`;
}
