import { describe, it, expect } from 'vitest';
import { fichierDePosition, empriseDuDxf, versR2000, imageLiee } from '../src/export/dxf-image.js';
import { dxfPlanChantier } from '../src/topo/plan-chantier-dxf.js';
import { fusionnerDxf } from '../src/export/assemblage.js';
import { MODELE_LIEBHERR } from '../src/topo/grue-modele.js';

// 0.474.0 (n° 147) : DXF + photo aérienne : fichier de position .jgw, emprise autour du dessin, DXF R2000 avec IMAGE liée.
const grue = { id: 'g1', type: 'grue', modele: 'fiche', modeleGrue: MODELE_LIEBHERR.id, point: [2503058, 1131774], rotation: 66, fleche: 45, tour: 'hc175-uc460m', hauteur: 27.3, rayon: true, phase: 'p1' };
const ligne = { id: 'l1', type: 'ligne', genre: 'cloture', points: [[2503000, 1131690], [2503080, 1131690]], phase: 'p1' };
const plan = { id: 'x', nom: 'Essai', genre: 'pic', phases: [{ id: 'p1', nom: 'Phase 1', couleur: '#2563eb', visible: true }], phaseActive: 'p1', couleurs: 'objets', objets: [grue, ligne], fond: {} };

describe('photo aérienne avec le DXF', () => {
  it('fichier de position : pixel, centre du pixel en haut à gauche', () => {
    expect(fichierDePosition({ estMin: 2500000, nordMax: 1117100, pixel: 0.25 }).split('\r\n').slice(0, 6))
      .toEqual(['0.2500', '0.0000', '0.0000', '-0.2500', '2500000.1250', '1117099.8750']);
  });

  it('emprise : bornes du dessin + marge, calées sur les pixels', () => {
    const r12 = fusionnerDxf([{ texte: dxfPlanChantier({ ...plan, objets: [ligne] }, []) }]);
    const e = empriseDuDxf(r12, 10, 0.5);
    expect(e).toMatchObject({ estMin: 2502990, estMax: 2503090, nordMin: 1131680, nordMax: 1131700, largeur: 200, hauteur: 40 });
    expect(empriseDuDxf('0\r\nSECTION\r\n2\r\nENTITIES\r\n0\r\nENDSEC\r\n0\r\nEOF', 10, 0.5)).toBeNull();
  });

  it('R2000 : mêmes blocs et entités, plus l\'IMAGE liée au JPG', () => {
    const r12 = fusionnerDxf([{ texte: dxfPlanChantier(plan, []) }]);
    const e = empriseDuDxf(r12, 30, 0.25);
    const t = versR2000(r12, [imageLiee(e, 'essai_photo.jpg', 0.25)]);
    const l = t.split('\r\n');
    expect(l[l.indexOf('$ACADVER') + 2]).toBe('AC1015');
    expect(l.filter((x) => x === 'INSERT').length).toBe(r12.split('\r\n').filter((x) => x === 'INSERT').length);
    expect(l.filter((x) => x === 'VERTEX').length).toBe(r12.split('\r\n').filter((x) => x === 'VERTEX').length);
    expect(l.filter((x) => x === 'ENDBLK').length).toBe(3); // *Model_Space, *Paper_Space et le bloc de la grue
    expect(t).toContain('ACAD_IMAGE_DICT');
    expect(l[l.lastIndexOf('AcDbRasterImageDef') + 4]).toBe('essai_photo.jpg');
    const im = l.lastIndexOf('AcDbRasterImage');
    expect(l[l.indexOf('10', im) + 1]).toBe(e.estMin.toFixed(3));
    expect(l).toContain('PHOTO_SWISSIMAGE');
  });
});
