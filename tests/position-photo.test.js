import { describe, it, expect } from 'vitest';
import { positionPhotoMn95 } from '../src/topo/position-photo.js';

describe('photo placée par GPS (0.416.0, demande n° 78)', () => {
  it('exemple de swisstopo (formules approchées) : 46° 2\' 38.87" N, 8° 43\' 49.79" E ≈ E 2 700 000, N 1 100 000', () => {
    const r = positionPhotoMn95({ latitude: 46 + 2 / 60 + 38.87 / 3600, longitude: 8 + 43 / 60 + 49.79 / 3600 });
    expect(Math.abs(r.est - 2700000)).toBeLessThan(1);
    expect(Math.abs(r.nord - 1100000)).toBeLessThan(1);
  });
  it('refuse hors de Suisse ou sans position', () => {
    expect(positionPhotoMn95({ latitude: 48.85, longitude: 2.35 }).erreur).toMatch(/Suisse/);
    expect(positionPhotoMn95(null).erreur).toMatch(/pas de position/);
  });
});
