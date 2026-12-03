import { describe, it, expect } from 'vitest';
import { aireSignee, dansPolygone, bouclesDuMasque, simplifierBoucle, polygonesDuMasque, remplirTriangle } from '../src/topo/contours-masque.js';

/** Masque l × h rempli par une fonction (x, y) → vrai / faux. */
function masque(l, h, f) {
  const m = new Uint8Array(l * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (f(x, y)) m[y * l + x] = 1;
  return m;
}

describe('contours d\'un masque (dessin 2D tiré du modèle 3D)', () => {
  it('aire signée et point dans un polygone', () => {
    const carre = [[0, 0], [2, 0], [2, 2], [0, 2]];
    expect(aireSignee(carre)).toBe(4);
    expect(aireSignee([...carre].reverse())).toBe(-4);
    expect(dansPolygone(1, 1, carre)).toBe(true);
    expect(dansPolygone(3, 1, carre)).toBe(false);
  });

  it('un rectangle plein donne un seul contour de 4 points, de la bonne aire', () => {
    const m = masque(10, 8, (x, y) => x >= 2 && x < 7 && y >= 1 && y < 5);
    const p = polygonesDuMasque(m, 10, 8);
    expect(p).toHaveLength(1);
    expect(p[0].ext).toHaveLength(4);
    expect(aireSignee(p[0].ext)).toBe(5 * 4);
    expect(p[0].trous).toHaveLength(0);
  });

  it('un cadre donne un contour et un trou', () => {
    const m = masque(20, 20, (x, y) => x >= 2 && x < 18 && y >= 2 && y < 18 && !(x >= 6 && x < 14 && y >= 6 && y < 14));
    const p = polygonesDuMasque(m, 20, 20);
    expect(p).toHaveLength(1);
    expect(aireSignee(p[0].ext)).toBe(16 * 16);
    expect(p[0].trous).toHaveLength(1);
    expect(aireSignee(p[0].trous[0])).toBe(-(8 * 8));
  });

  it('deux cases qui se touchent par un coin font deux contours', () => {
    const m = masque(4, 4, (x, y) => (x === 1 && y === 1) || (x === 2 && y === 2));
    expect(bouclesDuMasque(m, 4, 4)).toHaveLength(2);
  });

  it('un triangle en escalier redevient un triangle', () => {
    const m = new Uint8Array(60 * 60);
    remplirTriangle(m, 60, 60, 5, 5, 55, 5, 5, 55);
    const p = polygonesDuMasque(m, 60, 60, { tol: 1.6 });
    expect(p).toHaveLength(1);
    expect(p[0].ext.length).toBeLessThanOrEqual(6);
    expect(Math.abs(aireSignee(p[0].ext) - 1250)).toBeLessThan(80);
  });

  it('un disque devient un polygone d\'une vingtaine de côtés, de la bonne aire', () => {
    const m = masque(100, 100, (x, y) => Math.hypot(x + 0.5 - 50, y + 0.5 - 50) < 40);
    const p = polygonesDuMasque(m, 100, 100);
    expect(p).toHaveLength(1);
    expect(p[0].ext.length).toBeGreaterThan(12);
    expect(p[0].ext.length).toBeLessThan(60);
    expect(Math.abs(aireSignee(p[0].ext) - Math.PI * 1600) / (Math.PI * 1600)).toBeLessThan(0.02);
  });

  it('les miettes plus petites que l\'aire mini sont oubliées', () => {
    const m = masque(30, 30, (x, y) => (x >= 2 && x < 20 && y >= 2 && y < 20) || (x === 25 && y === 25));
    expect(polygonesDuMasque(m, 30, 30, { aireMin: 4 })).toHaveLength(1);
  });

  it('une boucle écrasée ne donne rien', () => {
    expect(simplifierBoucle([[0, 0], [1, 0], [2, 0], [1, 0]], 0.5)).toBeNull();
  });

  it('une pièce plus fine qu\'une case n\'est pas perdue', () => {
    const m = new Uint8Array(40 * 10);
    remplirTriangle(m, 40, 10, 2, 5.2, 38, 5.3, 38, 5.25);
    expect(m.reduce((a, b) => a + b, 0)).toBeGreaterThan(30);
  });
});
