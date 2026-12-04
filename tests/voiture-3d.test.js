// 0.401.0 : voiture 3D refaite (essai du 02.12) : elle garde les cotes d'une compacte type Clio.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { MODELES_3D } from '../src/vue3d/modeles/engins.js';

describe('voiture 3D', () => {
  it('longueur 4,05 m, largeur ~1,80 m (sans rétroviseurs), hauteur ~1,44 m, posée au sol', () => {
    const v = MODELES_3D['base:Voiture Rouge'].creer({ couleur: '#c23a48' });
    const b = new THREE.Box3().setFromObject(v);
    expect(b.max.z - b.min.z).toBeCloseTo(4.05, 1);
    expect(b.max.y).toBeGreaterThan(1.4);
    expect(b.max.y).toBeLessThan(1.55); // antenne comprise
    expect(b.min.y).toBeCloseTo(0, 2); // pneus au sol
    const caisse = new THREE.Box3().setFromObject(v.children[0]);
    expect(caisse.max.x - caisse.min.x).toBeCloseTo(1.8, 1);
  });

  it('deux voitures de même couleur partagent la même peinture (calculée une fois)', () => {
    const a = MODELES_3D['base:Voiture Grise'].creer({ couleur: '#8a9096' });
    const b = MODELES_3D['base:Voiture Grise'].creer({ couleur: '#8a9096' });
    expect(a.children[0].material).toBe(b.children[0].material);
    expect(a.children[0].geometry).toBe(b.children[0].geometry);
  });
});
