import { describe, it, expect } from 'vitest';
import { fusionnerDxf, blocsDeDxf } from '../src/export/assemblage.js';
import { dxfPlanChantier } from '../src/topo/plan-chantier-dxf.js';
import { genererDxfPaquet } from '../src/export/pack-dxf.js';
import { MODELE_LIEBHERR } from '../src/topo/grue-modele.js';

// 0.466.0 : un plan de chantier exporté par la fenêtre Exporter perdait ses blocs (AutoCAD : « bloc non défini »).
const grue = { id: 'g1', type: 'grue', modele: 'fiche', modeleGrue: MODELE_LIEBHERR.id, point: [2503058, 1131774], rotation: 66, fleche: 45, tour: 'hc175-uc460m', hauteur: 27.3, rayon: true, phase: 'p1' };
const plan = { id: 'x', nom: 'Essai', genre: 'pic', phases: [{ id: 'p1', nom: 'Phase 1', couleur: '#2563eb', visible: true }], phaseActive: 'p1', couleurs: 'objets', objets: [grue], fond: {} };


describe('DXF réunis : les blocs restent', () => {
  it('chaque INSERT a son bloc défini, une seule fois', () => {
    const seul = dxfPlanChantier(plan, []);
    expect(blocsDeDxf(seul).size).toBe(1);
    const reuni = fusionnerDxf([{ texte: seul }, { texte: genererDxfPaquet({ cadastres: [{ leve: { points: [{ nom: 'A', est: 1, nord: 2, altitude: 3 }] } }] }) }, { texte: seul }]);
    const blocs = blocsDeDxf(reuni);
    expect(blocs.size).toBe(1);
    const lignes = reuni.split('\r\n');
    const inserts = lignes.flatMap((l, i) => (l === 'INSERT' ? [lignes[lignes.indexOf('2', i)] === '2' ? lignes[lignes.indexOf('2', i) + 1] : null] : []));
    expect(inserts.length).toBe(2);
    for (const n of inserts) expect(blocs.has(n)).toBe(true);
    expect(lignes.indexOf('BLOCKS')).toBeLessThan(lignes.indexOf('ENTITIES'));
    expect(lignes.filter((l) => l === 'ENDBLK').length).toBe(1);
    expect(reuni).toMatch(/LAYER\r\n {0,2}2\r\n0\r\n/);
  });

  it('sans bloc : pas de section BLOCKS', () => {
    const t = fusionnerDxf([{ texte: genererDxfPaquet({ cadastres: [{ leve: { points: [{ nom: 'A', est: 1, nord: 2, altitude: 3 }] } }] }) }]);
    expect(t).not.toContain('BLOCKS');
  });
});
