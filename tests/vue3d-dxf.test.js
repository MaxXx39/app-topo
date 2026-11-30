// Test de l'export DXF 3D de la vue 3D (0.373.0).
import { describe, it, expect } from 'vitest';
import { genererDxf3d } from '../src/vue3d/dxf-3d.js';

describe('genererDxf3d', () => {
  const p = (est, nord, altitude) => ({ est, nord, altitude });
  const elements = [
    { id: 's:1', nom: 'Surf-Terrain', sorte: 'surface', triangles: [[p(0, 0, 400), p(10, 0, 401), p(0, 10, 402)]] },
    { id: 'points', nom: 'Points', sorte: 'points', points: [{ nom: 'P1', ...p(1, 1, 400.5) }] },
    { id: 'reseaux', nom: 'Réseaux', sorte: 'reseaux', tubes: [{ points: [p(0, 0, 399), p(5, 0, 398.9)] }] },
  ];
  it('faces, points et polylignes en MN95, un calque par élément', () => {
    const texte = genererDxf3d(elements);
    expect(texte).toContain('3DFACE');
    expect(texte).toContain('3D_SURF-TERRAIN');
    expect(texte).toContain('3D_RESEAUX');
    expect(texte).toContain('P1');
    expect(texte).toContain('402');
  });
  it('éléments cachés : pas exportés', () => {
    expect(genererDxf3d(elements, new Set(['s:1']))).not.toContain('3DFACE');
  });
});
