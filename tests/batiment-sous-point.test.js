import { describe, it, expect } from 'vitest';
import { dansPolygone, batimentSousLePoint } from '../src/topo/batiment-sous-point.js';

const carre = [0, 0, 10, 0, 10, 10, 0, 10];
const plan = {
  origine: { est: 2500000, nord: 1100000 },
  contenu: {
    traits: [{ p: carre, f: true }, { p: [20, 0, 30, 0, 30, 10, 20, 10], f: true }],
    textes: [{ x: 5, y: 5, t: 'Bat-1 · bas 369.7 · haut 377.8 · H 8.1 m' }, { x: 25, y: 5, t: 'Bat-2 · H 3.0 m' }],
  },
};

describe('batimentSousLePoint', () => {
  it('point dans un polygone', () => {
    expect(dansPolygone(5, 5, carre)).toBe(true);
    expect(dansPolygone(15, 5, carre)).toBe(false);
  });
  it('donne les lignes du bâtiment sous le point', () => {
    expect(batimentSousLePoint(plan, 2500002, 1100008)).toEqual(['Bat-1', 'bas 369.7', 'haut 377.8', 'H 8.1 m']);
    expect(batimentSousLePoint(plan, 2500025, 1100001)).toEqual(['Bat-2', 'H 3.0 m']);
  });
  it('rien hors des bâtiments', () => {
    expect(batimentSousLePoint(plan, 2500015, 1100005)).toBeNull();
    expect(batimentSousLePoint({}, 0, 0)).toBeNull();
  });
});
