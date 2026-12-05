// Outil pour Claude (0.431.0, demande n° 101) : nouveau 2D du bas des grues (ce qui ne tourne pas : pied, mât, couronne pour
// une grue à tour ; châssis à 4 appuis et couronne pour une automontante), tiré des modèles 3D réalistes, vu de dessus.
// Écrit src/plans-chantier/pieds-grues-2d.json : [{ genre: 'tour' | 'auto', type (FA, CB, UC, ST), c (m, écart des appuis),
// mat (m, côté du mât), primitives }]. Une entrée par pied différent des grues livrées. À relancer si un modèle de grue change.
// Usage : node --import ./outils-dev/charger-json.mjs outils-dev/pieds-grues-2d.mjs
import { writeFileSync } from 'node:fs';

const faux = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : faux), apply: () => faux, set: () => true });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, getContext: () => faux, toDataURL: () => '' }) };
const { default: grueTour } = await import('../src/vue3d/realiste/modeles/grue-tour.js');
const { variantes: autos } = await import('../src/vue3d/realiste/modeles/grue-automontante.js');
const { primitivesDuModele, boitePrimitives } = await import('../src/vue3d/realiste/plan-2d.js');
const { MODELES_DE_BASE } = await import('../src/topo/grue-modele.js');

const JAUNE = '#f5c518'; // jaune de la bibliothèque : la couleur de l'entreprise s'applique comme aux autres engins

/** Primitives des seuls maillages gardés (garder(mesh) vrai). */
function primitivesDe(objet, garder) {
  const caches = [];
  objet.updateMatrixWorld(true);
  objet.traverse((o) => { if (o.isMesh && !garder(o) && o.userData.plan !== false) { o.userData.plan = false; caches.push(o); } });
  const p = primitivesDuModele(objet, { pas: 0.01 });
  for (const o of caches) delete o.userData.plan;
  return p;
}
const dans = (o, test) => { for (let p = o; p; p = p.parent) if (test(p)) return true; return false; };

const res = [];
const vus = new Set();
for (const M of MODELES_DE_BASE) {
  for (const T of M.tours) {
    const type = T.pied?.type ?? 'FA', c = T.pied?.c ?? T.mat;
    const cle = `${M.type}|${type}|${c}|${T.mat}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    let prims;
    if (M.type === 'automontante') {
      const v = autos.find((a) => a.cle === `grue:fiche:${M.id}`);
      if (!v) continue;
      const objet = v.creer({ couleur: JAUNE, pose: { tour: T.id } });
      prims = primitivesDe(objet, (o) => dans(o, (p) => p.userData?.piece === 'chassis'));
    } else {
      const objet = grueTour.creer({ couleur: JAUNE, pose: { modeleGrue: M.id, tour: T.id, hauteur: 20, massifs: false, radier: false } });
      // le haut (tout ce qui tourne) = le groupe parent de la flèche
      let haut = null;
      objet.traverse((o) => { if (o.userData?.piece === 'flèche') haut = o.parent; });
      prims = primitivesDe(objet, (o) => !dans(o, (p) => p === haut));
    }
    const b = boitePrimitives(prims);
    res.push({ genre: M.type === 'automontante' ? 'auto' : 'tour', type, c, mat: T.mat, primitives: prims });
    console.log(`${M.nom} · ${T.nom} : ${prims.length} primitives, ${(b[2] - b[0]).toFixed(2)} × ${(b[3] - b[1]).toFixed(2)} m`);
  }
}
const chemin = new URL('../src/plans-chantier/pieds-grues-2d.json', import.meta.url);
writeFileSync(chemin, JSON.stringify(res));
console.log(`${res.length} pieds, ${Math.round(JSON.stringify(res).length / 1024)} Ko`);
