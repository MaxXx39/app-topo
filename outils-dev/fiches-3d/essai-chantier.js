// Essai (outil de développement) : un petit chantier posé sur un terrain en pente, dans le moteur de la fenêtre 3D.
import { creerScene3d } from '../../src/vue3d/moteur-3d.js';
import { elementsChantier } from '../../src/vue3d/chantier-3d.js';
import { cadreDesSommets } from '../../src/vue3d/preparation.js';
import base from '../../src/plans-chantier/symboles-base.json';

const E = 2500000, N = 1120000;
const sol = (e, n) => 400 + (e - E) * 0.04 + (n - N) * 0.02;
const triangles = [];
for (let i = -40; i < 60; i += 10) for (let j = -30; j < 50; j += 10) {
  const p = (a, b) => ({ est: E + a, nord: N + b, altitude: sol(E + a, N + b) });
  triangles.push([p(i, j), p(i + 10, j), p(i + 10, j + 10)], [p(i, j), p(i + 10, j + 10), p(i, j + 10)]);
}
const objets = [
  { type: 'symbole', cle: 'base:Pelle Chenille 20T', point: [E, N], rotation: 30 },
  { type: 'symbole', cle: 'base:Camion Benne Plein', point: [E + 10, N - 5], rotation: 90 },
  { type: 'symbole', cle: 'base:Chargeuse', point: [E - 12, N + 6], rotation: 0, couleurBase: '#dc2626' },
  { type: 'symbole', cle: 'base:Base Vie Contenair', point: [E - 20, N + 25], rotation: 0 },
  { type: 'symbole', cle: 'dyn:arbre', point: [E + 35, N + 30], genre: 'feuillu' },
  { type: 'grue', modele: 'tour', fleche: 40, point: [E + 20, N + 15], rotation: 0, rotationFleche: 200 },
  { type: 'ligne', style: 'heras', points: [[E - 30, N - 20], [E + 45, N - 20], [E + 45, N + 40]] },
  { type: 'zone', categorie: 'travail', points: [[E - 5, N - 15], [E + 15, N - 15], [E + 15, N - 2], [E - 5, N - 2]] },
  { type: 'zone', categorie: 'travail', tasH: 3, materiau: 'sable', points: [[E + 25, N - 15], [E + 37, N - 15], [E + 38, N - 5], [E + 26, N - 4]] },
];
const pc = { id: 'pc', nom: 'Essai', couleurs: 'objets', phases: [{ id: 'p1' }], objets };
const elements = [{ id: 's:terrain', nom: 'Terrain', sorte: 'surface', couleur: '#a3a380', triangles }, ...elementsChantier([{ id: 'pc', pc, objets }], base.symboles, sol, 400)];
const cadre = cadreDesSommets([...triangles.flat(), ...elements.flatMap((e) => e.sommets ?? [])]);
const scene = creerScene3d(document.getElementById('toile'));
scene.mettre(elements, cadre, { couleurs: 'element' });
scene.regler({ fond: 'ciel' });
window.pret = true;
window.scene3d = scene;
