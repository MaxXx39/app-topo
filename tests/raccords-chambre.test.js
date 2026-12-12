// 0.516.0 (n° 185) : arrivées et sorties d'une chambre.
import { describe, it, expect } from 'vitest';
import { pointSurContour, filEauDuRaccord, tamponDeLOuvrage, numeroDuRaccord, nomDuRaccord, lireRaccord, texteDuRaccord, amorceDuRaccord } from '../src/topo/raccords-chambre.js';
import { lireAttributsChantier, altitudesDuPoint, texteDuPoint, LIBELLES_CHANTIER_DEPART, modifierPoint } from '../src/topo/chantier.js';

const E = 2500000, N = 1117000;
const centre = { est: E, nord: N };

describe('pointSurContour', () => {
  it('chambre ronde : sur le cercle, du centre vers le point levé', () => {
    const p = pointSurContour({ centre, rayon: 0.5 }, { est: E + 3, nord: N + 4 });
    expect(p.est - E).toBeCloseTo(0.3, 6);
    expect(p.nord - N).toBeCloseTo(0.4, 6);
  });
  it('chambre carrée : sur le côté coupé par la direction', () => {
    const coins = [{ est: E - 1, nord: N - 0.5 }, { est: E + 1, nord: N - 0.5 }, { est: E + 1, nord: N + 0.5 }, { est: E - 1, nord: N + 0.5 }];
    const est = pointSurContour({ centre, coins }, { est: E + 10, nord: N });
    expect(est.est - E).toBeCloseTo(1, 6);
    expect(est.nord - N).toBeCloseTo(0, 6);
    const nord = pointSurContour({ centre, coins }, { est: E + 0.2, nord: N + 5 });
    expect(nord.nord - N).toBeCloseTo(0.5, 6);
    expect(nord.est - E).toBeCloseTo(0.02, 6);
  });
  it('refuse un point levé sur le centre', () => {
    expect(() => pointSurContour({ centre, rayon: 0.5 }, { est: E, nord: N })).toThrow(/centre/);
  });
});

describe('fil d\'eau et tampon', () => {
  it('FE = tampon − profondeur (exemple de la maquette)', () => {
    expect(filEauDuRaccord(412.48, 1.62)).toBeCloseTo(410.86, 6);
  });
  it('tampon d\'une chambre levée au tampon, ou au FE avec sa profondeur', () => {
    expect(tamponDeLOuvrage({ chantier: { mode: 'tampon', altitudeLevee: 412.48 } })).toBe(412.48);
    expect(tamponDeLOuvrage({ chantier: { mode: 'fe', altitudeLevee: 410.33, tampon: 412.48 } })).toBe(412.48);
    expect(tamponDeLOuvrage({ chantier: { mode: 'fe', altitudeLevee: 410.33 } })).toBeNull();
  });
  it('chambre levée au FE avec profondeur : le tampon est gardé (FE + profondeur)', () => {
    const ch = LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'CH');
    const { attributs } = lireAttributsChantier(ch, { nature: 'EU', mode: 'fe', profondeur: '2.15' });
    expect(attributs.profondeur).toBe(2.15);
    const alt = altitudesDuPoint(410.33, attributs);
    expect(alt.altitude).toBe(410.33);
    expect(alt.filEau).toBe(410.33);
    expect(alt.tampon).toBeCloseTo(412.48, 6);
    expect(altitudesDuPoint(412.48, { mode: 'tampon', profondeur: 2.15 }).tampon).toBe(412.48);
  });
});

describe('noms A1, A2… et S1, S2…', () => {
  it('compte les arrivées et les sorties à part, par chambre', () => {
    const noms = ['P-CH-1', 'P-CH-1-A1', 'P-CH-1-A2', 'P-CH-1-S1', 'P-CH-12-A7'];
    expect(numeroDuRaccord('P-CH-1', 'arrivee', noms)).toBe(3);
    expect(numeroDuRaccord('P-CH-1', 'sortie', noms)).toBe(2);
    expect(numeroDuRaccord('P-CH-2', 'sortie', noms)).toBe(1);
    expect(nomDuRaccord('P-CH-1', 'arrivee', 3)).toBe('P-CH-1-E3'); // 0.537.0 (R32) : Entrée, les A1, A2 d'avant comptent
    expect(nomDuRaccord('P-CH-1', 'sortie', 2)).toBe('P-CH-1-S2');
  });
});

describe('lireRaccord', () => {
  it('profondeur obligatoire, Ø facultatif', () => {
    expect(lireRaccord({ sens: 'arrivee' }).erreur).toMatch(/profondeur/);
    expect(lireRaccord({ sens: 'arrivee', profondeur: 'x' }).erreur).toMatch(/profondeur/);
    expect(lireRaccord({ sens: '', profondeur: '1' }).erreur).toMatch(/Entrée ou Sortie/);
    expect(lireRaccord({ sens: 'sortie', profondeur: '1,62', diametre: '-3' }).erreur).toMatch(/Ø/);
    expect(lireRaccord({ sens: 'sortie', profondeur: '1,62', diametre: '250', materiau: 'PVC', principale: '1', chute: '' }).raccord)
      .toEqual({ sens: 'sortie', profondeur: 1.62, diametre: 250, materiau: 'PVC', principale: true, chute: false });
  });
});

describe('texte sur le plan', () => {
  it('numéro, étoile de la principale, Ø, FE, chute', () => {
    const attributs = { raccord: { sens: 'arrivee', numero: 1, principale: true, chute: true }, diametre: 250, materiau: 'PVC' };
    expect(texteDuRaccord(attributs, 410.86)).toBe('A1 ★ · Ø250 PVC · FE 410.860 · chute');
    expect(texteDuPoint({ ...attributs, profondeur: 1.62 }, { filEau: 410.86 })).toBe('A1 ★ · Ø250 PVC · FE 410.860 · chute');
    expect(texteDuRaccord({ raccord: { sens: 'sortie', numero: 2 } }, 410.3)).toBe('S2 · FE 410.300');
  });
  it('amorce : 50 cm vers l\'extérieur', () => {
    const [a, b] = amorceDuRaccord(centre, { est: E + 0.5, nord: N });
    expect(a.est - E).toBeCloseTo(0.5, 6);
    expect(b.est - E).toBeCloseTo(1, 6);
  });
});

describe('modifier une arrivée après coup', () => {
  it('garde le raccord ; l\'altitude tapée est le FE', () => {
    const point = { nom: 'P-CH-1-A1', est: E, nord: N, altitude: 410.86, chantier: { libelle: 'CH', nature: 'EU', raccord: { ouvrage: 'P-CH-1', sens: 'arrivee', numero: 1 }, filEau: 410.86 } };
    const { point: p } = modifierPoint(point, { altitude: '410.9' }, () => LIBELLES_CHANTIER_DEPART.find((l) => l.abreviation === 'CH'));
    expect(p.altitude).toBe(410.9);
    expect(p.chantier.filEau).toBe(410.9);
    expect(p.chantier.raccord.numero).toBe(1);
    expect(p.chantier.forme).toBeUndefined();
  });

  it('0.519.0 (n° 186) : texte d\'un départ de fourreaux, sans FE', () => {
    expect(texteDuRaccord({ raccord: { sens: 'depart', numero: 2, fourreaux: [{ nombre: 6, gaine: '80/92' }, { nombre: 2 }], disposition: '2 × 4' } }, 412)).toBe('D2 · 6 × Ø80/92 + 2 (2 × 4)');
    expect(texteDuRaccord({ diametre: 125, materiau: 'PE', raccord: { sens: 'depart', numero: 1 } }, 412)).toBe('D1 · Ø125 PE');
    expect(nomDuRaccord('CH-1', 'depart', 3)).toBe('CH-1-D3');
  });
});
