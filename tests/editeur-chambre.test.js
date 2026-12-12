import { describe, it, expect } from 'vitest';
import { groupeDeLaNature, accrochesDeLaChambre, versSchema, porteeDeLaChambre, accrocheLaPlusProche, lireDepartFourreaux, lireDepartSimple, texteDesFourreaux, nombreDeFourreaux } from '../src/topo/editeur-chambre.js';
import { capDuHaut } from '../src/topo/cap-photo.js';

const centre = { est: 2500000, nord: 1117000 };

describe('éditeur de chambre (n° 186)', () => {
  it('groupe d\'une nature (réponse du 11.12)', () => {
    expect(groupeDeLaNature('EU')).toBe('gravitaire');
    expect(groupeDeLaNature('EC')).toBe('gravitaire');
    expect(groupeDeLaNature('Swisscom')).toBe('fourreaux');
    expect(groupeDeLaNature('Elec')).toBe('fourreaux');
    expect(groupeDeLaNature('Éclairage')).toBe('fourreaux');
    for (const n of ['ESP', 'Gaz', 'CAD', 'Autre', '']) expect(groupeDeLaNature(n)).toBe('simple');
  });

  it('chambre ronde : 24 accroches, une tous les 15°, sur le bord', () => {
    const a = accrochesDeLaChambre({ centre, rayon: 0.3 });
    expect(a).toHaveLength(24);
    expect(a[0].est).toBeCloseTo(centre.est, 6);
    expect(a[0].nord).toBeCloseTo(centre.nord + 0.3, 6);
    expect(a[6].azimut).toBe(90);
    expect(a[6].est).toBeCloseTo(centre.est + 0.3, 6);
    expect(a.filter((x) => x.forte)).toHaveLength(4);
    for (const x of a) expect(Math.hypot(x.est - centre.est, x.nord - centre.nord)).toBeCloseTo(0.3, 6);
  });

  it('chambre carrée : milieu et quarts de chaque côté', () => {
    const coins = [{ est: centre.est - 0.6, nord: centre.nord - 0.5 }, { est: centre.est + 0.6, nord: centre.nord - 0.5 }, { est: centre.est + 0.6, nord: centre.nord + 0.5 }, { est: centre.est - 0.6, nord: centre.nord + 0.5 }];
    const a = accrochesDeLaChambre({ centre, coins });
    expect(a).toHaveLength(12);
    expect(a[1]).toMatchObject({ forte: true });
    expect(a[1].est).toBeCloseTo(centre.est, 6);
    expect(a[1].nord).toBeCloseTo(centre.nord - 0.5, 6);
    expect(a[1].azimut).toBeCloseTo(180, 6);
    expect(a[0].est).toBeCloseTo(centre.est - 0.3, 6);
    expect(porteeDeLaChambre({ centre, coins })).toBeCloseTo(Math.hypot(0.6, 0.5), 6);
    expect(accrocheLaPlusProche(a, { est: centre.est + 0.6, nord: centre.nord + 0.02 })).toBe(4);
  });

  it('place sur le schéma : Nord en haut, ou tourné comme la tablette', () => {
    const nord = { est: centre.est, nord: centre.nord + 1 }, est = { est: centre.est + 1, nord: centre.nord };
    expect(versSchema(nord, centre, 0, 100)).toMatchObject({ x: 0, y: -100 });
    const e = versSchema(est, centre, 0, 100);
    expect(e.x).toBeCloseTo(100, 6);
    expect(e.y).toBeCloseTo(0, 6);
    // La tablette regarde vers l'est : l'est est en haut, le nord à gauche.
    const haut = versSchema(est, centre, 90, 100);
    expect(haut.x).toBeCloseTo(0, 6);
    expect(haut.y).toBeCloseTo(-100, 6);
    const gauche = versSchema(nord, centre, 90, 100);
    expect(gauche.x).toBeCloseTo(-100, 6);
    expect(gauche.y).toBeCloseTo(0, 6);
  });

  it('départ de fourreaux : plusieurs tailles, pas de profondeur', () => {
    const lu = lireDepartFourreaux({ fourreaux: [{ nombre: '6', gaine: '80/92' }, { nombre: '2', gaine: '110' }, { nombre: '', gaine: '' }], disposition: '2 × 4', remarque: ' ' });
    expect(lu.depart).toEqual({ sens: 'depart', fourreaux: [{ nombre: 6, gaine: '80/92' }, { nombre: 2, gaine: '110' }], disposition: '2 × 4' });
    expect(texteDesFourreaux(lu.depart.fourreaux)).toBe('6 × Ø80/92 + 2 × Ø110');
    expect(nombreDeFourreaux(lu.depart.fourreaux)).toBe(8);
    expect(lireDepartFourreaux({ fourreaux: [] }).erreur).toMatch(/nombre/);
    expect(lireDepartFourreaux({ fourreaux: [{ nombre: '2,5' }] }).erreur).toMatch(/entier/);
  });

  it('départ simple : Ø et matériau facultatifs', () => {
    expect(lireDepartSimple({ diametre: '125', materiau: 'PE' }).depart).toEqual({ sens: 'depart', diametre: 125, materiau: 'PE' });
    expect(lireDepartSimple({}).depart).toEqual({ sens: 'depart' });
    expect(lireDepartSimple({ diametre: 'x' }).erreur).toMatch(/Ø/);
  });

  it('cap du haut de la tablette (tenue à plat ou penchée)', () => {
    expect(capDuHaut({ alpha: 0, beta: 0, gamma: 0 })).toBeCloseTo(0, 6);
    expect(capDuHaut({ alpha: 270, beta: 20, gamma: 0 })).toBeCloseTo(90, 6); // alpha tourne à l'envers du cap
    expect(capDuHaut({ alpha: 90, beta: 45, gamma: 0 })).toBeCloseTo(270, 6);
    expect(capDuHaut({ alpha: null, beta: 0, gamma: 0 })).toBeNull();
  });
});

// 0.530.0 (n° 199) : profondeur proposée d'office.
import { profondeurProposee } from '../src/topo/editeur-chambre.js';
describe('profondeur proposée pour un nouveau tuyau', () => {
  const raccords = [{ principale: true, diametre: 250, profondeur: 1.62 }, { principale: false, diametre: 125, profondeur: 0.9 }, { principale: true, diametre: 300 }];
  it('reprend la profondeur de la principale du même Ø', () => {
    expect(profondeurProposee(raccords, '250')).toBe(1.62);
    expect(profondeurProposee(raccords, 250)).toBe(1.62);
  });
  it('ne propose rien pour un autre Ø, un tuyau non principal ou une principale sans profondeur', () => {
    expect(profondeurProposee(raccords, '200')).toBeNull();
    expect(profondeurProposee(raccords, '125')).toBeNull();
    expect(profondeurProposee(raccords, '300')).toBeNull();
    expect(profondeurProposee(raccords, '')).toBeNull();
    expect(profondeurProposee(null, '250')).toBeNull();
  });
});

import { profondeurDuTuyau } from '../src/topo/editeur-chambre.js';
describe('profondeurDuTuyau (0.539.0, n° 203)', () => {
  it('tampon − FE, sinon la profondeur tapée', () => {
    expect(profondeurDuTuyau(412.6, { sens: 'arrivee', fe: 410.5 })).toBe(2.1);
    expect(profondeurDuTuyau(null, { sens: 'sortie', fe: 410.5, profondeur: 1.8 })).toBe(1.8);
    expect(profondeurDuTuyau(412.6, { sens: 'depart', fe: 410 })).toBeNull();
    expect(profondeurDuTuyau(null, { sens: 'sortie' })).toBeNull();
  });
});
