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

import { surfaceDuContour, bermeDeSurLargeur } from '../src/topo/plateforme-structure.js';
import { profilTalus } from '../src/topo/plateforme.js';
describe('surface du contour et sur-largeur', () => {
  it('rectangle 20 × 10 = 200 m²', () => {
    expect(surfaceDuContour([{ est: 0, nord: 0 }, { est: 20, nord: 0 }, { est: 20, nord: 10 }, { est: 0, nord: 10 }])).toBe(200);
  });
  it('sur-largeur de 2 m : plat sur 2 m, puis le talus 1:1', () => {
    const p = { horizontal: 1, vertical: 1 };
    const b = bermeDeSurLargeur(2, { deblai: p, remblai: p });
    expect(profilTalus(100, 1.5, 'remblai', p, { ...b, p3: b.p3.remblai }).z).toBe(100);
    expect(profilTalus(100, 3, 'remblai', p, { ...b, p3: b.p3.remblai }).z).toBe(99);
    expect(bermeDeSurLargeur(0, {})).toBeNull();
  });
});

import { talusPlateforme, trianglesTalus } from '../src/topo/plateforme.js';
it('talus d\'une plateforme avec sur-largeur de 2 m : il commence 2 m plus loin', () => {
  const s = [{ nom: '1', est: 0, nord: 0, alt: 102 }, { nom: '2', est: 20, nord: 0, alt: 102 }, { nom: '3', est: 20, nord: 20, alt: 102 }, { nom: '4', est: 0, nord: 20, alt: 102 }];
  const p = { horizontal: 1, vertical: 1 };
  const reg = (b) => () => ({ pentes: { deblai: p, remblai: p }, berme: b });
  const bout = (t) => Math.min(...trianglesTalus(t).flat().map((q) => q.est));
  const sans = talusPlateforme(s, reg(null), null, () => 100, { pas: 1 });
  const avec = talusPlateforme(s, reg(bermeDeSurLargeur(2, { deblai: p, remblai: p })), null, () => 100, { pas: 1 });
  expect(bout(avec)).toBeCloseTo(bout(sans) - 2, 1);
});

describe('0.377.0 : schéma et couleurs des matériaux', async () => {
  const m = await import('../src/topo/plateforme-structure.js');
  it('couleur connue, choisie ou tirée du nom', () => {
    expect(m.couleurMateriau({ materiau: 'Enrobé' })).toBe('#374151');
    expect(m.couleurMateriau({ materiau: 'Enrobé', couleur: '#123456' })).toBe('#123456');
    expect(m.couleurMateriau({ materiau: 'Truc' })).toBe(m.couleurMateriau({ materiau: 'Truc' }));
  });
  it('schéma SVG : une bande par couche, géotextile en trait', () => {
    const svg = m.svgSchemaStructure(m.STRUCTURES_DEPART[0]);
    expect((svg.match(/<rect/g) ?? []).length).toBe(3);
    expect(svg).toContain('stroke-dasharray');
    expect(svg).toContain('40 cm Grave 0/45');
    expect(m.svgSchemaStructure({ couches: [] })).toBe('');
  });
});
