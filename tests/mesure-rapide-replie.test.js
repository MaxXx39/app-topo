// 0.465.0 (n° 138) : chiffres de la colonne étroite de la Mesure rapide repliée (Topo Tablette Windows).
import { describe, it, expect } from 'vitest';
import { mesureRapide } from '../src/topo/mesure-rapide.js';
import { chiffresReplies } from '../src/mesure-rapide/ecran.js';

const p = (est, nord, altitude) => ({ nom: '', est, nord, altitude });
const valeur = (liste, cle) => liste.find(([l]) => l === cle)?.[1];

describe('chiffresReplies', () => {
  it('sans point : le nombre de points', () => {
    expect(chiffresReplies(mesureRapide([]))).toEqual([['Points', '0']]);
  });
  it('2 points : longueur 2D, Δh, pente', () => {
    const c = chiffresReplies(mesureRapide([p(0, 0, 400), p(20, 0, 399.8)]));
    expect(valeur(c, 'L 2D')).toBe('20.000 m');
    expect(valeur(c, 'Δh')).toBe('-0.200');
  });
  it('figure fermée : surface, périmètre, dernier côté posé (pas la fermeture), points', () => {
    const c = chiffresReplies(mesureRapide([p(0, 0, 400), p(20, 0, 399.8), p(20, 10, 401)], { fermee: true }));
    expect(valeur(c, 'Surface 2D')).toBe('100.000 m²');
    expect(valeur(c, 'Périm. 2D')).toBe('52.361 m');
    expect(valeur(c, 'Dernier côté')).toBe('10.000 m');
    expect(valeur(c, 'Δh')).toBe('1.200');
    expect(valeur(c, 'Points')).toBe('3');
  });
  it('figure ouverte : longueur 2D au lieu de la surface', () => {
    const c = chiffresReplies(mesureRapide([p(0, 0, 400), p(20, 0, 399.8), p(20, 10, 401)], { fermee: false }));
    expect(valeur(c, 'Long. 2D')).toBe('30.000 m');
    expect(valeur(c, 'Surface 2D')).toBeUndefined();
    expect(valeur(c, 'Dernier côté')).toBe('10.000 m');
  });
});
