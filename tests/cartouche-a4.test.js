// 0.409.0 (demande n° 44) : cartouche à la taille A4 sur les grandes feuilles, au choix.
import { describe, it, expect } from 'vitest';
import { miseEnPageFeuille, tailleCartouche, K_A4, reglagesElements } from '../src/topo/feuille-chantier.js';
import { cartoucheEnColonne } from '../src/topo/mise-en-page.js';

describe('cartouche taille A4', () => {
  it('ne change rien sans la case, ni sur A4 / A3', () => {
    expect(tailleCartouche(2)).toBe(2);
    expect(tailleCartouche(1, true)).toBeCloseTo(K_A4);
    expect(tailleCartouche(K_A4, true)).toBeCloseTo(K_A4);
    expect(reglagesElements({}).cartoucheA4).toBe(false);
  });
  it('garde la taille A4 sur un A1 (Plans de chantier)', () => {
    const grand = miseEnPageFeuille('a1', 'paysage', 3, {});
    const petit = miseEnPageFeuille('a1', 'paysage', 3, { cartoucheA4: true });
    const a4 = miseEnPageFeuille('a4', 'paysage', 3, {});
    expect(petit.cartouche.h).toBeCloseTo(a4.cartouche.h);
    expect(petit.cartouche.l).toBeCloseTo(a4.cartouche.l);
    expect(grand.cartouche.h).toBeGreaterThan(petit.cartouche.h * 2);
    // collé dans le coin bas droite, la légende garde la taille de la feuille
    expect(petit.cartouche.x + petit.cartouche.l).toBeCloseTo(grand.cartouche.x + grand.cartouche.l);
    expect(petit.legende.l).toBeCloseTo(grand.legende.l);
  });
  it('colonne des autres PDF : cartouche réduit et collé à droite', () => {
    const r = { cartoucheA4: true, texteCartouche: { texte: '' } };
    const b = cartoucheEnColonne({ x: 600, largeur: 200, hauteurPage: 594, marge: 10 }, 2, r);
    expect(b.kc).toBeCloseTo(K_A4);
    expect(b.cartouche.h).toBeCloseTo(36 * K_A4);
    expect(b.cartouche.x + b.cartouche.l).toBeCloseTo(800);
  });
});
