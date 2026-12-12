import { describe, it, expect } from 'vitest';
import { traitsDuChemin, rvb } from '../src/export/chantier-pdf.js';
import { cheminForme } from '../src/plan/formes.js';

describe('traitsDuChemin (formes des points dans le PDF)', () => {
  it('carré : un morceau fermé de 4 sommets', () => {
    const [m] = traitsDuChemin(cheminForme('carre', 10, 10, 1));
    expect(m.ferme).toBe(true);
    expect(m.points).toHaveLength(4);
  });
  it('double rond : deux cercles, chaque point au bon rayon', () => {
    const morceaux = traitsDuChemin(cheminForme('double-rond', 0, 0, 2));
    expect(morceaux).toHaveLength(2);
    for (const [x, y] of morceaux[0].points) expect(Math.hypot(x, y)).toBeCloseTo(2.3, 1);
  });
  it('couleurs', () => {
    expect(rvb('#ff8000')).toEqual([255, 128, 0]);
    expect(rvb('n/a')).toEqual([75, 85, 99]);
  });
});
