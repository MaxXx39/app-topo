import { describe, it, expect } from 'vitest';
import { writeFileSync } from 'node:fs';
import { lirePlanDxf } from '../src/topo/dxf-plan.js';
import { genererDxfPlan } from '../src/export/dxf-recale.js';

const E = 2500000;
const N = 1120000;
const paires = (...liste) => liste.map(([c, v]) => `${c}\n${v}`).join('\n');
const fichier = paires(
  [0, 'SECTION'], [2, 'ENTITIES'],
  [0, 'LINE'], [8, 'AXE'], [10, E], [20, N], [11, E + 5], [21, N],
  [0, 'HATCH'], [8, 'BETON'], [62, 3], [10, 0], [20, 0], [30, 0], [210, 0], [220, 0], [230, 1], [2, 'ANSI31'], [70, 0], [71, 0],
  [91, 1], [92, 2], [72, 0], [73, 1], [93, 4], [10, E], [20, N], [10, E + 10], [20, N], [10, E + 10], [20, N + 10], [10, E], [20, N + 10], [97, 0],
  [75, 0], [76, 1], [52, 45], [41, 2], [77, 0], [78, 1], [53, 45], [43, 0], [44, 0], [45, 0], [46, 6.35], [79, 0], [47, 1], [98, 0],
  [0, 'HATCH'], [8, 'BETON'], [10, 0], [20, 0], [30, 0], [2, 'SOLID'], [70, 1], [71, 0],
  [91, 1], [92, 2], [72, 0], [73, 1], [93, 3], [10, E + 20], [20, N], [10, E + 30], [20, N], [10, E + 25], [20, N + 8], [97, 0], [75, 0], [76, 1], [98, 0],
  [0, 'ENDSEC'], [0, 'EOF'],
);

describe('hachures retrouvées à l\'export DXF (0.378.0)', () => {
  const { plan } = lirePlanDxf(fichier, 'h.dxf');
  const h = plan.contenu.pleins.filter((p) => p.h);
  it('lit le motif et l\'aplat', () => {
    expect(h[0].hach).toMatchObject({ nom: 'ANSI31', plein: false, angle: 45, echelle: 2 });
    expect(h[0].hach.motif).toEqual([{ a: 45, bx: 0, by: 0, ox: 0, oy: 6.35, t: [] }]);
    expect(h[1].hach).toMatchObject({ nom: 'SOLID', plein: true });
  });
  it('sans option : comme avant (R12, pas de HATCH)', () => {
    const texte = genererDxfPlan(plan);
    expect(texte).toContain('AC1009');
    expect(texte).not.toContain('HATCH');
  });
  it('avec l\'option : fichier R2000 avec 2 HATCH aux bonnes coordonnées', () => {
    const texte = genererDxfPlan(plan, { hachures: true });
    expect(texte).toContain('AC1015');
    expect(texte.match(/\r\nHATCH\r\n/g)).toHaveLength(2);
    expect(texte).toContain('ANSI31');
    expect(texte).toContain('2500010.000');
    if (process.env.SORTIE_DXF) writeFileSync(process.env.SORTIE_DXF, texte);
  });
});
