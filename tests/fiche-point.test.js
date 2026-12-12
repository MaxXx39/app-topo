import { describe, it, expect } from 'vitest';
import { lignesFichePoint, htmlFichePoint } from '../src/plan/fiche-point.js';

describe('fiche d\'un point touché', () => {
  it('ne montre que ce qui est connu', () => {
    const l = lignesFichePoint({ nom: 'P1', est: 2538000, nord: 1155000, altitude: 500.12 });
    expect(l).toEqual([['Est (m)', '2538000.000'], ['Nord (m)', '1155000.000'], ['Altitude (m)', '500.120']]);
  });
  it('montre les infos du récepteur, dont le PDOP, et la tablette', () => {
    const l = lignesFichePoint({ nom: 'P1', est: 1, nord: 2, altitude: 3, gnss: { prisLe: '2026-11-12T10:00:00Z', appareil: 'Tab 1', hdop: 0.8, pdop: 1.4, qualite: 4, nbSatellites: 22, ageCorrections: 1.2 } });
    const dict = Object.fromEntries(l);
    expect(dict.HDOP).toBe('0.8');
    expect(dict.PDOP).toBe('1.4');
    expect(dict.Qualité).toBe('RTK fixe');
    expect(dict.Tablette).toBe('Tab 1');
    expect(dict['Âge corrections (s)']).toBe('1.2');
    expect(dict.Nom).toBeUndefined();
  });
  it('protège les textes venant de l\'extérieur', () => {
    const html = htmlFichePoint({ nom: '<b>x</b>', liste: 'LV-<i>', lignes: [['a', '<u>']] });
    expect(html).not.toContain('<b>x</b>');
    expect(html).not.toContain('<u>');
  });
  it('0.538.0 (R25) : point de réseau : libellé, profondeur et FE en haut de la fiche', () => {
    const l = lignesFichePoint({ nom: 'P-EU-CH-1', est: 1, nord: 2, altitude: 410.5, gnss: { hdop: 0.8 },
      chantier: { libelle: 'CH', nature: 'EU', profondeur: 1.62, fe: 408.88, mode: 'tampon', altitudeLevee: 410.5 } });
    const titres = l.map(([t]) => t);
    expect(titres[0]).toBe('Libellé');
    expect(titres.indexOf('Profondeur (m)')).toBeLessThan(titres.indexOf('Est (m)'));
    expect(titres.indexOf('Profondeur (m)')).toBeLessThan(titres.indexOf('HDOP'));
  });
});
