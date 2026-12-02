// 0.393.0 : étirer un rectangle de Plans de chantier par un côté (il reste d'équerre ; poignée aux 3/4, le « + » reste au milieu).
import { describe, expect, it } from 'vitest';
import { etirerRectangle, poigneesEtirerRectangle, estRectangle, LARGEUR_MIN_RECTANGLE } from '../src/topo/plan-chantier.js';

const rect = { type: 'zone', points: [[0, 0], [10, 0], [10, 4], [0, 4]] };

describe('poignées pour étirer un rectangle', () => {
  it('une par côté, aux 3/4 du côté (pas au milieu)', () => {
    const p = poigneesEtirerRectangle(rect);
    expect(p.map((x) => x.index)).toEqual([0, 1, 2, 3]);
    expect(p[0].point).toEqual([7.5, 0]);
    expect(p[1].point).toEqual([10, 3]);
  });

  it('rien pour une zone qui n\'est pas un rectangle, ni pour une ligne', () => {
    expect(poigneesEtirerRectangle({ type: 'zone', points: [[0, 0], [10, 0], [12, 4], [0, 4]] })).toEqual([]);
    expect(poigneesEtirerRectangle({ type: 'ligne', points: [[0, 0], [10, 0], [10, 4], [0, 4]] })).toEqual([]);
  });
});

describe('étirer un rectangle par un côté', () => {
  it('le côté du haut monte de 2 m : le bas ne bouge pas, il reste un rectangle', () => {
    const r = etirerRectangle(rect.points, 2, [2.5, 4], [3, 6]);
    expect(r).toEqual([[0, 0], [10, 0], [10, 6], [0, 6]]);
    expect(estRectangle({ type: 'zone', points: r })).toBe(true);
  });

  it('seul le déplacement à angle droit du côté compte (glisser le long du côté ne fait rien)', () => {
    expect(etirerRectangle(rect.points, 1, [10, 3], [10, 8])).toEqual(rect.points);
    expect(etirerRectangle(rect.points, 1, [10, 3], [13, 8])).toEqual([[0, 0], [13, 0], [13, 4], [0, 4]]);
  });

  it('rapprocher un côté : jamais plus étroit que 1 cm, jamais retourné', () => {
    const r = etirerRectangle(rect.points, 0, [7.5, 0], [7.5, 9]);
    expect(r[0][1]).toBeCloseTo(4 - LARGEUR_MIN_RECTANGLE, 9);
    expect(r[1][1]).toBeCloseTo(4 - LARGEUR_MIN_RECTANGLE, 9);
    expect(estRectangle({ type: 'zone', points: r })).toBe(true);
  });

  it('rectangle tourné (30°) : reste d\'équerre, le côté d\'en face ne bouge pas', () => {
    const c = Math.cos(Math.PI / 6);
    const s = Math.sin(Math.PI / 6);
    const tourne = rect.points.map(([x, y]) => [2600000 + x * c - y * s, 1200000 + x * s + y * c]);
    const r = etirerRectangle(tourne, 2, tourne[2], [tourne[2][0] - s * 1, tourne[2][1] + c * 1]);
    expect(estRectangle({ type: 'zone', points: r })).toBe(true);
    expect(r[0]).toEqual(tourne[0]);
    expect(r[1]).toEqual(tourne[1]);
    expect(Math.hypot(r[3][0] - r[0][0], r[3][1] - r[0][1])).toBeCloseTo(5, 2);
  });

  it('ne touche pas aux points de départ', () => {
    const avant = JSON.stringify(rect.points);
    etirerRectangle(rect.points, 2, [2.5, 4], [3, 6]);
    expect(JSON.stringify(rect.points)).toBe(avant);
  });
});
