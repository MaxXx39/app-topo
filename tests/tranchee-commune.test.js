// 0.427.0 (demande n° 76) : tranchée commune en escalier : marches, forme, aire, volume de fouille.
// Cas fait à la main : A (axe) d'ouest en est, FE 400, Ø 200 ; B 1 m au nord, FE 399, Ø 300 ; terrain plat à 402 ;
// marge 0.30 m, lit 0.10 m, bords droits. Coupe : x depuis le côté nord (15 m de chaque côté) : B à x = 14, A à x = 15.
// B : marche 13.55 → 14.45 à 398.9 ; A : 14.60 → 15.40 à 399.9 ; entre les deux (14.45 → 14.60) : la plus haute, 399.9.
// Aire = 0.90 × 3.1 + 0.95 × 2.1 = 4.785 m² ; sur 20 m : 95.700 m³.
import { describe, it, expect } from 'vitest';
import { marchesTrancheeCommune, formeTrancheeCommune, aireTrancheeCommune, volumeTrancheeCommune, erreurTrancheeCommune, trancheeCommuneDe, nouveauReseau, contourTrancheeCommune } from '../src/topo/reseau.js';

const commune = { id: 'c1', nom: 'TC-1', reseaux: ['a', 'b'], marge: 0.3, lit: 0.1, talus: 0 };
const A = { ...nouveauReseau({ type: 'EU', nom: 'A', diametre: 0.2, sommets: [{ est: 0, nord: 0, fe: 400 }, { est: 20, nord: 0, fe: 400 }] }), id: 'a' };
const B = { ...nouveauReseau({ type: 'EC', nom: 'B', diametre: 0.3, sommets: [{ est: 0, nord: 1, fe: 399 }, { est: 20, nord: 1, fe: 399 }] }), id: 'b' };

describe('tranchée commune en escalier', () => {
  it('marches : chaque tuyau sur la sienne ; entre deux, la plus haute', () => {
    const m = marchesTrancheeCommune([{ x: 14, fe: 399, diametre: 0.3 }, { x: 15, fe: 400, diametre: 0.2 }], commune);
    expect(m).toHaveLength(2);
    expect(m[0].x0).toBeCloseTo(13.55, 9); expect(m[0].x1).toBeCloseTo(14.45, 9); expect(m[0].z).toBeCloseTo(398.9, 9);
    expect(m[1].x0).toBeCloseTo(14.45, 9); expect(m[1].x1).toBeCloseTo(15.4, 9); expect(m[1].z).toBeCloseTo(399.9, 9);
  });
  it('marches qui se recouvrent : le fond de la plus basse', () => {
    const m = marchesTrancheeCommune([{ x: 0, fe: 400, diametre: 0.2 }, { x: 0.5, fe: 399, diametre: 0.2 }], { marge: 0.3, lit: 0 });
    // A : −0.4 → 0.4 à 400 ; B : 0.1 → 0.9 à 399 → A jusqu'à 0.1, puis B.
    expect(m.map((p) => [p.x0, p.x1, p.z].map((v) => Math.round(v * 1000) / 1000))).toEqual([[-0.4, 0.1, 400], [0.1, 0.9, 399]]);
  });
  it('forme, aire, volume (bords droits, terrain plat)', () => {
    const terrain = () => 402;
    const forme = formeTrancheeCommune([{ x: 14, fe: 399, diametre: 0.3 }, { x: 15, fe: 400, diametre: 0.2 }], commune, terrain);
    expect(forme[0].x).toBeCloseTo(13.55, 9); expect(forme[0].z).toBe(402);
    expect(forme.at(-1).z).toBe(402);
    expect(aireTrancheeCommune(forme, terrain)).toBeCloseTo(4.785, 6);
    const v = volumeTrancheeCommune([A, B], commune, () => 402);
    expect(v.longueur).toBeCloseTo(20, 9);
    expect(v.volume).toBeCloseTo(95.7, 3);
  });
  it('talus 1/1 : le haut s\'écarte de la hauteur de la fouille', () => {
    const forme = formeTrancheeCommune([{ x: 0, fe: 400, diametre: 0.2 }], { marge: 0.3, lit: 0, talus: 1 }, () => 402);
    expect(forme[0].x).toBeCloseTo(-0.4 - 2, 9);
    expect(forme.at(-1).x).toBeCloseTo(0.4 + 2, 9);
    // Trapèze : (0.8 + 4.8) / 2 × 2 = 5.6 m².
    expect(aireTrancheeCommune(forme, () => 402)).toBeCloseTo(5.6, 6);
  });
  it('erreurs et recherche', () => {
    expect(erreurTrancheeCommune(commune)).toBeNull();
    expect(erreurTrancheeCommune({ ...commune, reseaux: ['a'] })).toMatch(/autre réseau/);
    expect(erreurTrancheeCommune({ ...commune, marge: null })).toMatch(/place entre le tuyau/);
    expect(erreurTrancheeCommune({ ...commune, lit: -1 })).toMatch(/lit/);
    expect(volumeTrancheeCommune([A, B], commune, null).erreur).toMatch(/surface/);
    expect(trancheeCommuneDe([commune], 'b')).toBe(commune);
    expect(trancheeCommuneDe([commune], 'z')).toBeNull();
  });
  // 0.433.0 : contour sur le plan. Axe A vers l'est : la gauche de la coupe = le nord.
  it('contour sur le plan : bords du fond et crêtes (talus 1/1)', () => {
    const c = contourTrancheeCommune([A, B], { ...commune, talus: 1 }, () => 402);
    expect(c.fondG[0].est).toBeCloseTo(0, 6); expect(c.fondG.at(-1).est).toBeCloseTo(20, 6);
    expect(c.fondG[0].nord).toBeCloseTo(1.45, 6); // marche de B : 15 − 13.55
    expect(c.fondD[0].nord).toBeCloseTo(-0.4, 6); // marche de A
    expect(c.hautG[0].nord).toBeCloseTo(1.45 + 3.1, 6); // fond B à 398.9, terrain 402
    expect(c.hautD[0].nord).toBeCloseTo(-0.4 - 2.1, 6); // fond A à 399.9
    expect(contourTrancheeCommune([A], commune, null)).toBeNull();
  });
});

// 0.434.0 : implanter les bords de la tranchée commune.
import { ligneAImplanterCommune, simplifierLigne3D } from '../src/topo/reseau.js';
describe('implanter la tranchée commune', () => {
  it('bord G du fond : 2 sommets (ligne droite), à l\'altitude de la marche de B', () => {
    const l = ligneAImplanterCommune([A, B], commune, 'communeFondG', () => 402);
    expect(l.nom).toBe('TC-1 · bord G du fond');
    expect(l.decalage).toBe(0);
    expect(l.sommets).toHaveLength(2);
    expect(l.sommets[0]).toEqual({ est: expect.closeTo(0, 6), nord: expect.closeTo(1.45, 6), altitude: 398.9 });
    expect(l.sommets[1].est).toBeCloseTo(20, 6);
  });
  it('haut du talus D : au terrain ; bord D du fond : marche de A', () => {
    const t = { ...commune, talus: 1 };
    const h = ligneAImplanterCommune([A, B], t, 'communeHautD', () => 402);
    expect(h.sommets[0].nord).toBeCloseTo(-2.5, 6);
    expect(h.sommets[0].altitude).toBe(402);
    expect(ligneAImplanterCommune([A, B], t, 'communeFondD', () => 402).sommets[0].altitude).toBe(399.9);
    expect(ligneAImplanterCommune([A], t, 'communeFondD', null)).toBeNull();
  });
  it('simplifier : garde les coudes (en plan et en altitude)', () => {
    const p = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0], [2, 2, 1]].map(([est, nord, altitude]) => ({ est, nord, altitude }));
    expect(simplifierLigne3D(p).map((q) => [q.est, q.nord])).toEqual([[0, 0], [2, 0], [2, 1], [2, 2]]); // (2, 1) : la pente change là
  });
});
