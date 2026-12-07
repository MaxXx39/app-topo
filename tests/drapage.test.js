import { describe, it, expect } from 'vitest';
import { lignesDesPlans, draperLignes } from '../src/topo/drapage.js';

describe('drapage', () => {
  it('lit les traits visibles d\'un plan recalé', () => {
    const plan = { origine: { est: 100, nord: 200 }, couleur: '#ff0000', calques: [{ visible: true }, { visible: false }], contenu: { traits: [{ c: 0, p: [0, 0, 10, 0] }, { c: 1, p: [0, 0, 5, 5] }] } };
    const lignes = lignesDesPlans([plan]);
    expect(lignes).toHaveLength(1);
    expect(lignes[0].points).toEqual([{ est: 100, nord: 200 }, { est: 110, nord: 200 }]);
  });
  it('0.440.0 : couleurs du DXF et tous les calques (vue 3D)', () => {
    const plan = { origine: { est: 0, nord: 0 }, calques: [{ nom: 'MURS', couleur: '#00ff00', visible: true }, { nom: 'COTES', couleur: '#0000ff', visible: false }], contenu: { traits: [{ c: 0, p: [0, 0, 1, 0] }, { c: 0, k: '#ff0000', p: [0, 0, 0, 1] }, { c: 1, p: [0, 0, 1, 1] }] } };
    expect(lignesDesPlans([plan], { couleursDxf: true }).map((l) => l.couleur)).toEqual(['#00ff00', '#ff0000']);
    const toutes = lignesDesPlans([plan], { couleursDxf: true, tousCalques: true });
    expect(toutes.map((l) => [l.calque, l.couleur])).toEqual([['MURS', '#00ff00'], ['MURS', '#ff0000'], ['COTES', '#0000ff']]);
    // Couleur choisie pour le plan : elle l'emporte (comme sur le plan).
    expect(lignesDesPlans([{ ...plan, couleur: '#123456' }], { couleursDxf: true }).map((l) => l.couleur)).toEqual(['#123456', '#123456']);
  });
  it('pose une ligne sur un plan incliné et coupe hors surface', () => {
    // Surface : altitude = 400 + est / 10, seulement pour 0 ≤ est ≤ 5.
    const altitude = (est) => (est >= 0 && est <= 5 ? 400 + est / 10 : null);
    const morceaux = draperLignes([{ points: [{ est: 0, nord: 0 }, { est: 10, nord: 0 }], couleur: 'x' }], altitude, { pas: 1 });
    expect(morceaux).toHaveLength(1);
    expect(morceaux[0].points).toHaveLength(6);
    expect(morceaux[0].points[5]).toEqual({ est: 5, nord: 0, altitude: 400.5 });
  });
});
