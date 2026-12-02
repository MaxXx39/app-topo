// 0.400.0 : texte sur une flèche (Plans de chantier) : au-dessus, en dessous ou sur le trait, selon l'épaisseur du trait.
import { describe, expect, it } from 'vitest';
import { placeTexteFleche } from '../src/topo/plan-chantier.js';

describe('place du texte d\'une flèche', () => {
  const corps = [[0, 100], [200, 100]]; // horizontale, à l'écran (y vers le bas)

  it('au milieu, sur le trait', () => {
    expect(placeTexteFleche(corps, 10, 12, 'sur')).toEqual({ x: 100, y: 100, angle: 0 });
  });

  it('au-dessus / en dessous : écart = demi-épaisseur + demi-texte + vide, donc plus loin si le trait est épais', () => {
    const fin = placeTexteFleche(corps, 4, 12, 'dessus');
    const epais = placeTexteFleche(corps, 20, 12, 'dessus');
    expect(fin.y).toBeCloseTo(100 - (2 + 7.2 + 2), 6);
    expect(epais.y).toBeCloseTo(100 - (10 + 7.2 + 2), 6);
    expect(placeTexteFleche(corps, 20, 12, 'dessous').y).toBeCloseTo(100 + 19.2, 6);
  });

  it('flèche vers la gauche : texte jamais à l\'envers, et « dessus » reste en haut de l\'écran', () => {
    const r = placeTexteFleche([[200, 100], [0, 100]], 10, 12, 'dessus');
    expect(Math.abs(r.angle)).toBeLessThan(1e-9);
    expect(r.y).toBeLessThan(100);
  });

  it('corps trop court : null', () => {
    expect(placeTexteFleche([[0, 0], [0, 0]], 4, 12)).toBeNull();
  });
});
