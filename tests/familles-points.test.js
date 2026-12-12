// Familles des points pour le tableau du PDF (0.539.0, n° 203).
import { describe, it, expect } from 'vitest';
import { familleDuPoint, pointsParFamille } from '../src/topo/familles-points.js';
import { LIBELLES_CHANTIER_DEPART } from '../src/topo/chantier.js';

const lib = (a) => LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === a) ?? null;
const pt = (nom, libelle) => ({ nom, chantier: { libelle } });

describe('familleDuPoint', () => {
  it('range chaque type', () => {
    expect(familleDuPoint(pt('a', 'CH'), lib('CH'))).toBe('ouvrages');
    expect(familleDuPoint(pt('b', 'TUY'), lib('TUY'))).toBe('conduites');
    expect(familleDuPoint(pt('c', 'BORD'), lib('BORD'))).toBe('routes');
    expect(familleDuPoint({ nom: 'd' }, null)).toBe('autres');
  });
  it('groupes dans l\'ordre, vides retirés', () => {
    const g = pointsParFamille([pt('t', 'TUY'), pt('c', 'CH'), pt('b', 'BORD')], lib);
    expect(g.map((x) => x.cle)).toEqual(['ouvrages', 'conduites', 'routes']);
    expect(g[1].points.map((p) => p.nom)).toEqual(['t']);
  });
});
