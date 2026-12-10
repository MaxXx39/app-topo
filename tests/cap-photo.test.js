// 0.517.0 (n° 185) : photo vers le Nord.
import { describe, it, expect } from 'vitest';
import { capDeLaCamera, ecartAuNord, versLeNord, texteEcart, boussoleSure } from '../src/topo/cap-photo.js';

describe('capDeLaCamera', () => {
  it('tablette debout (beta 90) : la caméra regarde où pointe le dos', () => {
    expect(capDeLaCamera({ alpha: 0, beta: 90, gamma: 0 })).toBeCloseTo(0, 6);
    // alpha tourne dans le sens inverse des aiguilles : alpha 270 = tournée de 90° vers l'est.
    expect(capDeLaCamera({ alpha: 270, beta: 90, gamma: 0 })).toBeCloseTo(90, 6);
    expect(capDeLaCamera({ alpha: 90, beta: 90, gamma: 0 })).toBeCloseTo(270, 6);
    expect(capDeLaCamera({ alpha: 180, beta: 90, gamma: 0 })).toBeCloseTo(180, 6);
  });
  it('tablette penchée en arrière (beta 60) : même cap', () => {
    expect(capDeLaCamera({ alpha: 0, beta: 60, gamma: 0 })).toBeCloseTo(0, 6);
    expect(capDeLaCamera({ alpha: 300, beta: 60, gamma: 0 })).toBeCloseTo(60, 6);
  });
  it('tablette à plat : le haut de la tablette', () => {
    expect(capDeLaCamera({ alpha: 0, beta: 0, gamma: 0 })).toBeCloseTo(0, 6);
    expect(capDeLaCamera({ alpha: 270, beta: 0, gamma: 0 })).toBeCloseTo(90, 6);
  });
  it('angle manquant : null', () => {
    expect(capDeLaCamera({ alpha: null, beta: 90, gamma: 0 })).toBeNull();
    expect(capDeLaCamera()).toBeNull();
  });
});

describe('écart au Nord', () => {
  it('signé, de −180 à 180', () => {
    expect(ecartAuNord(32)).toBe(32);
    expect(ecartAuNord(352)).toBe(-8);
    expect(ecartAuNord(180)).toBe(-180);
  });
  it('± 15° au départ', () => {
    expect(versLeNord(15)).toBe(true);
    expect(versLeNord(345)).toBe(true);
    expect(versLeNord(16)).toBe(false);
    expect(versLeNord(null)).toBe(false);
  });
  it('texte', () => {
    expect(texteEcart(32)).toBe('32° trop à l\'Est');
    expect(texteEcart(300)).toBe('60° trop à l\'Ouest');
    expect(texteEcart(5)).toBe('vers le Nord');
  });
  it('boussole sûre : caps regroupés', () => {
    expect(boussoleSure([358, 2, 1, 359])).toBe(true);
    expect(boussoleSure([0, 20, 5])).toBe(false);
    expect(boussoleSure([10])).toBe(false);
  });
});
