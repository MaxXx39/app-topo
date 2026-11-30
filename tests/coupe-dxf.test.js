// Test de l'export DXF des coupes (0.370.0).
import { describe, it, expect } from 'vitest';
import { genererDxfCoupes } from '../src/coupes/dxf-coupe.js';

describe('genererDxfCoupes', () => {
  it('une coupe : calques, profil, tuyau, point, mesure', () => {
    const coupe = { nom: 'A', debut: { est: 0, nord: 0 }, fin: { est: 20, nord: 0 }, exageration: 1 };
    const texte = genererDxfCoupes([{
      coupe,
      profils: [{ nom: 'Terrain', lignes: [[{ distance: 0, altitude: 400 }, { distance: 20, altitude: 402 }]] }],
      options: {
        points: [{ nom: 'P1', distance: 5, altitude: 400.5 }],
        tuyaux: [{ x: 10, fe: 398, diametre: 0.3, forme: null }],
        mesures: [{ a: { distance: 0, altitude: 400 }, b: { distance: 20, altitude: 402 } }],
      },
    }]);
    expect(texte).toContain('COUPE_A_SURF_TERRAIN');
    expect(texte).toContain('COUPE_A_RESEAUX');
    expect(texte).toContain('CIRCLE');
    expect(texte).toContain('P1');
    expect(texte).toContain('10.0 %');
    expect(texte.trim().endsWith('EOF')).toBe(true);
  });
  it('deux coupes : la 2e sous la 1re', () => {
    const c = (nom) => ({ coupe: { nom, debut: { est: 0, nord: 0 }, fin: { est: 10, nord: 0 }, exageration: 1 }, profils: [{ nom: 'T', lignes: [[{ distance: 0, altitude: 400 }, { distance: 10, altitude: 405 }]] }] });
    const texte = genererDxfCoupes([c('A'), c('B')]);
    expect(texte).toContain('COUPE_B_CADRE');
    // Y du titre de B plus bas que celui de A
    const lignes = texte.split('\r\n');
    const yTitre = (nom) => {
      const i = lignes.findIndex((l, k) => l === `Coupe ${nom} - ${nom}'` && lignes[k - 1] === '1');
      return Number(lignes.slice(0, i).lastIndexOf('20') >= 0 ? lignes[lignes.slice(0, i).lastIndexOf('20') + 1] : NaN);
    };
    expect(yTitre('B')).toBeLessThan(yTitre('A'));
  });
});
