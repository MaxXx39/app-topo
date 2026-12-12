// Symboles des points du levé chantier dans le DXF (0.539.0, n° 203).
import { describe, it, expect } from 'vitest';
import { blocSymbole, nomBlocSymbole, insertionSymbole } from '../src/export/dxf-symboles.js';

describe('symboles DXF', () => {
  it('nom du bloc', () => {
    expect(nomBlocSymbole('triangle-bas')).toBe('TOPO_SYM_TRIANGLE_BAS');
    expect(nomBlocSymbole('')).toBe('TOPO_SYM_ROND');
  });
  it('rond = cercle de 0,4 m ; carré = 4 traits', () => {
    const rond = blocSymbole('');
    expect(rond).toContain('CIRCLE');
    expect(rond[rond.indexOf('40') + 1]).toBe('0.400');
    expect(blocSymbole('carre').filter((v) => v === 'LINE')).toHaveLength(4);
  });
  it('posé au point, sur son calque', () => {
    expect(insertionSymbole({ est: 2500000, nord: 1117000, altitude: 412.9 }, 'carre', 'CH_EU_PTS')).toEqual(['0', 'INSERT', '8', 'CH_EU_PTS', '2', 'TOPO_SYM_CARRE', '10', '2500000.000', '20', '1117000.000', '30', '412.900']);
  });
});

import { texteLeLongDxf } from '../src/export/dxf.js';
describe('texte d\'un tuyau dans le DXF (0.539.0, n° 203)', () => {
  it('tourné dans le sens du tuyau, jamais à l\'envers', () => {
    const t = texteLeLongDxf('TUY_EU_TXT', 'Ø250 PVC · 1.3 %', { est: 0, nord: 0 }, { est: -10, nord: -10 });
    expect(t[t.indexOf('50') + 1]).toBe('45.00');
    expect(t[t.indexOf('72') + 1]).toBe('1');
  });
});
