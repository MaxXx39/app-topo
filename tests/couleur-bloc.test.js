import { describe, it, expect } from 'vitest';
import { versTsl, depuisTsl, estCouleurDeBase, aCouleurDeBase, primitivesRecolorees, couleurPrincipale } from '../src/topo/couleur-bloc.js';

describe('couleur de base d\'un bloc (0.380.0)', () => {
  it('TSL aller-retour', () => {
    for (const c of ['#f4b000', '#2a55a8', '#1b1f24', '#ffffff']) expect(depuisTsl(versTsl(c))).toBe(c);
  });
  it('famille jaune / orangé seulement', () => {
    expect(estCouleurDeBase('#f5c518')).toBe(true);
    expect(estCouleurDeBase('#f2a20c')).toBe(true);
    expect(estCouleurDeBase('#1b1f24')).toBe(false); // noir
    expect(estCouleurDeBase('#8a9198')).toBe(false); // gris
    expect(estCouleurDeBase('#d4b878')).toBe(false); // sable (peu vif)
    expect(estCouleurDeBase('#2a55a8')).toBe(false); // bleu
  });
  it('recolore la base en gardant les nuances, laisse le reste', () => {
    const carre = (t2) => [[0, 0, t2, 0, t2, t2, 0, t2]];
    const prims = [{ g: 'h', k: '#f5c518', p: carre(2) }, { g: 'h', k: '#f5c518', p: carre(2) }, { g: 'h', k: '#c99a0a', p: carre(1) }, { g: 'h', k: '#1b1f24', p: carre(3) }];
    const r = primitivesRecolorees(prims, '#2f7d32', 'essai');
    expect(r[3].k).toBe('#1b1f24');
    const [a, , c] = r.map((p) => versTsl(p.k));
    expect(a.h).toBeCloseTo(versTsl('#2f7d32').h, 0);
    expect(c.l).toBeLessThan(a.l); // la nuance foncée reste plus foncée
    expect(primitivesRecolorees(prims, '#2f7d32', 'essai')).toBe(r); // gardé en mémoire
    expect(primitivesRecolorees([{ k: '#1b1f24' }], '#ff0000')).toEqual([{ k: '#1b1f24' }]);
    expect(aCouleurDeBase(prims)).toBe(true);
  });

  it('0.381.0 : couleur principale = la plus présente (surface), pour tous les blocs', () => {
    const carre = (t2) => [[0, 0, t2, 0, t2, t2, 0, t2]];
    const conteneur = [{ g: 'h', k: '#5a7ea6', p: carre(5) }, { g: 'h', k: '#f2f2f2', p: carre(1) }, { g: 'h', k: '#c0262c', p: carre(1) }, { g: 'h', k: '#1b1f24', p: carre(6) }];
    expect(couleurPrincipale(conteneur)).toBe('#5a7ea6');
    const r = primitivesRecolorees(conteneur, '#2f7d32');
    expect(r[0].k).not.toBe('#5a7ea6');
    expect(r.slice(1).map((p) => p.k)).toEqual(['#f2f2f2', '#c0262c', '#1b1f24']);
    expect(couleurPrincipale([{ g: 'h', k: '#1b1f24', p: carre(2) }])).toBeNull();
  });
});
