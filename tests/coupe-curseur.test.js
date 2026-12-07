// 0.438.0 (demande n° 112) : curseur de la coupe, point du plan ramené sur la coupe, accroche de Mesurer.
import { describe, it, expect } from 'vitest';
import { projeterSurCoupe, positionSurCoupe, altitudeDuProfil } from '../src/topo/coupe.js';
import { accrocheDansDessin } from '../src/coupes/dessin.js';

const debut = { est: 2500000, nord: 1117000 };
const fin = { est: 2500030, nord: 1117040 }; // longueur 50 m

describe('projeterSurCoupe', () => {
  it('ramène un point à la perpendiculaire sur la coupe', () => {
    // 20 m le long, 5 m à gauche (perpendiculaire à gauche = (-0.8, 0.6)).
    const p = { est: 2500000 + 0.6 * 20 - 0.8 * 5, nord: 1117000 + 0.8 * 20 + 0.6 * 5 };
    const r = projeterSurCoupe(p, debut, fin);
    expect(r.distance).toBeCloseTo(20, 9);
    expect(r.ecart).toBeCloseTo(5, 9);
    expect(r.est).toBeCloseTo(2500012, 9);
    expect(r.nord).toBeCloseTo(1117016, 9);
  });
  it('reste entre le début et la fin', () => {
    expect(projeterSurCoupe({ est: 2499990, nord: 1116990 }, debut, fin).distance).toBe(0);
    expect(projeterSurCoupe({ est: 2500100, nord: 1117100 }, debut, fin).distance).toBe(50);
  });
  it('coupe sans longueur : null', () => {
    expect(projeterSurCoupe({ est: 1, nord: 1 }, debut, debut)).toBeNull();
  });
});

describe('positionSurCoupe', () => {
  it('donne le point du plan à une distance', () => {
    const p = positionSurCoupe(debut, fin, 25);
    expect(p.est).toBeCloseTo(2500015, 9);
    expect(p.nord).toBeCloseTo(1117020, 9);
  });
});

describe('altitudeDuProfil', () => {
  const lignes = [[{ distance: 0, altitude: 400 }, { distance: 10, altitude: 402 }], [{ distance: 20, altitude: 401 }, { distance: 30, altitude: 401 }]];
  it('interpole entre deux sommets', () => {
    expect(altitudeDuProfil(lignes, 5)).toBeCloseTo(401, 9);
    expect(altitudeDuProfil(lignes, 25)).toBeCloseTo(401, 9);
  });
  it('hors surface (trou entre deux morceaux) : null', () => {
    expect(altitudeDuProfil(lignes, 15)).toBeNull();
    expect(altitudeDuProfil([], 5)).toBeNull();
  });
});

describe('accrocheDansDessin', () => {
  // Deux profils qui se croisent en (20, 20) mm.
  const dessin = {
    courbes: [
      { lignes: [[{ x: 10, y: 10 }, { x: 30, y: 30 }]] },
      { lignes: [[{ x: 10, y: 30 }, { x: 30, y: 10 }]] },
    ],
    points: [], objets: [], tuyaux: [], limites: [],
  };
  it('accroche le sommet le plus proche', () => {
    expect(accrocheDansDessin(dessin, { x: 11, y: 10.5 })).toMatchObject({ x: 10, y: 10, sorte: 'sommet' });
  });
  it('accroche le croisement de deux profils', () => {
    const r = accrocheDansDessin(dessin, { x: 21, y: 20.5 });
    expect(r.sorte).toBe('croisement');
    expect(r.x).toBeCloseTo(20, 9);
    expect(r.y).toBeCloseTo(20, 9);
  });
  it('accroche sur le trait quand il n\'y a ni sommet ni croisement près', () => {
    const r = accrocheDansDessin(dessin, { x: 15, y: 16 });
    expect(r.sorte).toBe('ligne');
    expect(r.x).toBeCloseTo(15.5, 9);
    expect(r.y).toBeCloseTo(15.5, 9);
  });
  it('loin de tout : le point tel quel', () => {
    expect(accrocheDansDessin(dessin, { x: 50, y: 50 })).toEqual({ x: 50, y: 50, sorte: 'libre' });
  });
});
