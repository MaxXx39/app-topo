import { describe, it, expect } from 'vitest';
import { typeDePlan, plansParType } from '../src/plan/types-plans.js';

describe('rangement des plans par type', () => {
  it('reconnaît chaque type', () => {
    expect(typeDePlan({ cadastre: 'x' })).toBe('cadastre');
    expect(typeDePlan({ batiments: true })).toBe('batiment');
    expect(typeDePlan({ ifc: {} })).toBe('ifc');
    expect(typeDePlan({ pdf: {} })).toBe('pdf');
    expect(typeDePlan({ nom: 'Plan.dxf' })).toBe('importe');
  });
  it('range dans l\'ordre du menu et saute les types vides', () => {
    const groupes = plansParType([{ id: 1, batiments: true }, { id: 2 }, { id: 3, typeMenu: 'chantier' }, { id: 4 }]);
    expect(groupes.map((g) => g.type)).toEqual(['importe', 'batiment', 'chantier']);
    expect(groupes[0].plans.map((p) => p.id)).toEqual([2, 4]);
  });
});

import { lignesEtiquetteBatiment } from '../src/plan/dxf-canvas.js';
describe('étiquette d\'un bâtiment swisstopo', () => {
  it('garde le nom et la hauteur', () => {
    expect(lignesEtiquetteBatiment('Bat-1 · bas 369.7 · haut 377.8 · H 8.1 m')).toEqual(['Bat-1', 'H 8.1 m']);
    expect(lignesEtiquetteBatiment('Bat-2')).toEqual(['Bat-2']);
  });
});
