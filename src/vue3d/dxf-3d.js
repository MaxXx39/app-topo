// Export DXF 3D de ce que montre la vue 3D (0.373.0) : en vraies coordonnées MN95 (X = Est, Y = Nord, Z = altitude, m),
// sans l'exagération des hauteurs. Un calque par élément : surfaces et maquettes en faces 3D (3DFACE), plans et réseaux en
// polylignes 3D, points en POINT + nom. Les éléments cachés dans la fenêtre ne sont pas exportés.
import { ecrireDxf, polyligne3D, texteCentre, nomDeCalque, texteAscii, xyz } from '../export/dxf.js';

const COULEURS = { surface: 3, maquette: 8, points: 7, lignes: 7, reseaux: 6, coupes: 30 };

/** Face 3D (triangle : le 4e sommet répète le 3e). */
function face3D([a, b, c], calque) {
  return ['0', '3DFACE', '8', calque, ...xyz(a, 0), ...xyz(b, 1), ...xyz(c, 2), ...xyz(c, 3)];
}

/**
 * Texte DXF. elements : ceux de la fenêtre 3D ({ id, nom, sorte, triangles | points | lignes | tubes | coupes }) ;
 * cachees : Set des id à ne pas exporter.
 */
export function genererDxf3d(elements, cachees = new Set()) {
  const calques = new Map();
  const entites = [];
  for (const e of elements) {
    if (cachees.has(e.id)) continue;
    const calque = nomDeCalque(`3D_${e.nom}`);
    calques.set(calque, COULEURS[e.sorte] ?? 7);
    if (e.sorte === 'surface' || e.sorte === 'maquette') for (const t of e.triangles) entites.push(face3D(t, calque));
    else if (e.sorte === 'points') {
      for (const p of e.points) {
        entites.push(['0', 'POINT', '8', calque, ...xyz(p, 0)]);
        if (p.nom) entites.push(texteCentre({ est: p.est, nord: p.nord + 0.25, altitude: p.altitude }, 0.2, 0, texteAscii(String(p.nom)), calque));
      }
    } else if (e.sorte === 'lignes') {
      for (const l of e.lignes) if (l.points.length >= 2) entites.push(...polyligne3D(l.points, false, calque));
    } else if (e.sorte === 'reseaux') {
      for (const t of e.tubes) if (t.points.length >= 2) entites.push(...polyligne3D(t.points, false, calque));
    }
  }
  return ecrireDxf(calques, entites);
}
