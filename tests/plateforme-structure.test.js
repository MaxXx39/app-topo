import { describe, it, expect } from 'vitest';
import { epaisseurTotale, quantitesStructure, texteStructure, lireCouches, STRUCTURES_DEPART } from '../src/topo/plateforme-structure.js';

describe('structure d\'une plateforme', () => {
  const s = STRUCTURES_DEPART[0];
  it('épaisseur totale', () => expect(epaisseurTotale(s)).toBe(0.5));
  it('quantités par couche', () => {
    const q = quantitesStructure(s, 200);
    expect(q.map((c) => c.volume)).toEqual([10, 10, 80, null]);
    expect(q[3].surface).toBe(200);
  });
  it('texte court', () => expect(texteStructure(s)).toBe('5 cm Enrobé · 5 cm Grave 0/16 · 40 cm Grave 0/45 · Géotextile'));
  it('lit les couches tapées en cm', () => {
    expect(lireCouches('5 enrobé; 5cm 0/16 ; 40 0/45; géotextile')).toEqual([
      { materiau: 'enrobé', epaisseur: 0.05 }, { materiau: '0/16', epaisseur: 0.05 }, { materiau: '0/45', epaisseur: 0.4 }, { materiau: 'géotextile', epaisseur: 0 },
    ]);
    expect(lireCouches(' ')).toBeNull();
  });
});
