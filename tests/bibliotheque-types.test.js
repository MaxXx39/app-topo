// 0.512.0 (n° 183) : valeurs tapées d'une liste dans la bibliothèque des types.
import { describe, it, expect } from 'vitest';
import { valeursTapees } from '../src/leve/bibliotheque-types.js';

describe('valeursTapees', () => {
  it('sépare par des virgules, sans vide ni doublon', () => {
    expect(valeursTapees(' EU, EC,,EU , Fibre ')).toEqual(['EU', 'EC', 'Fibre']);
    expect(valeursTapees('')).toEqual([]);
    expect(valeursTapees(null)).toEqual([]);
  });
});
