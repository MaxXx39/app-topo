import { describe, it, expect } from 'vitest';
import { pointAccrocheDessin } from '../src/topo/accroche-dessin.js';

// Une ligne de (0,0) à (10,0) et un point levé en (5, 3) (m).
const sources = { lignes: [{ points: [{ est: 0, nord: 0 }, { est: 10, nord: 0 }], ferme: false }] };
const points = [{ est: 5, nord: 3 }];
const tout = new Set(['point', 'sommet', 'milieu', 'ligne', 'croisement', 'perpendiculaire']);

describe('pointAccrocheDessin (accroches de la bande du bas + Ortho)', () => {
  it('point levé d\'abord, puis sommet, puis milieu', () => {
    expect(pointAccrocheDessin({ position: { est: 5.2, nord: 2.9 }, tolerance: 0.5, accroches: tout, points, sources })).toMatchObject({ est: 5, nord: 3, mode: 'point' });
    expect(pointAccrocheDessin({ position: { est: 9.8, nord: 0.1 }, tolerance: 0.5, accroches: tout, points, sources })).toMatchObject({ est: 10, nord: 0, mode: 'sommet' });
    expect(pointAccrocheDessin({ position: { est: 5.1, nord: 0.2 }, tolerance: 0.5, accroches: tout, points, sources })).toMatchObject({ est: 5, nord: 0, mode: 'milieu' });
  });
  it('accroche éteinte = pas prise', () => {
    const r = pointAccrocheDessin({ position: { est: 9.8, nord: 0.1 }, tolerance: 0.5, accroches: new Set(['ligne']), points, sources });
    expect(r.mode).toBe('ligne');
    expect(r.est).toBeCloseTo(9.8, 6);
    expect(r.nord).toBeCloseTo(0, 6);
    expect(pointAccrocheDessin({ position: { est: 9.8, nord: 0.1 }, tolerance: 0.5, accroches: new Set(), points, sources })).toBeNull();
  });
  it('perpendiculaire depuis le point d\'avant', () => {
    const r = pointAccrocheDessin({ position: { est: 7, nord: 0.2 }, tolerance: 0.5, accroches: new Set(['perpendiculaire']), sources, dernier: { est: 3, nord: 5 } });
    expect(r).toMatchObject({ mode: 'perpendiculaire' });
    expect(r.est).toBeCloseTo(3, 6);
    expect(r.nord).toBeCloseTo(0, 6);
  });
  it('Ortho : rien d\'accroché → direction la plus proche du repère', () => {
    const r = pointAccrocheDessin({ position: { est: 20, nord: 21 }, tolerance: 0.5, accroches: tout, points, sources, dernier: { est: 20, nord: 10 }, ortho: { actif: true, angle: 0 } });
    expect(r.mode).toBe('ortho');
    expect(r.est).toBeCloseTo(20, 6);
    expect(r.nord).toBeCloseTo(21, 6);
    const r45 = pointAccrocheDessin({ position: { est: 30, nord: 11 }, tolerance: 0.5, accroches: new Set(), dernier: { est: 20, nord: 10 }, ortho: { actif: true, angle: 45 } });
    expect(r45.est - 20).toBeCloseTo(r45.nord - 10, 6); // sur la diagonale à 45°
  });
  it('centre d\'un cercle (0.484.0) et nom du point accroché', () => {
    const r = pointAccrocheDessin({ position: { est: 51, nord: 50 }, tolerance: 0.5, accroches: new Set(['centre']), sources: { lignes: [], cercles: [{ est: 50, nord: 50, altitude: 400, rayon: 2 }] } });
    expect(r).toMatchObject({ mode: 'centre', est: 50, nord: 50 });
    const p = pointAccrocheDessin({ position: { est: 0.1, nord: 0 }, tolerance: 0.5, accroches: new Set(['point']), points: [{ nom: 'P1', est: 0, nord: 0, altitude: 1 }] });
    expect(p).toMatchObject({ mode: 'point', nom: 'P1', altitude: 1 });
  });
});
