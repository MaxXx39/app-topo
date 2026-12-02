import { describe, it, expect } from 'vitest';
import { niveauxBatiment, modeHauteurBatiment } from '../src/topo/niveaux-batiment.js';
import { MATERIAUX_TAS } from '../src/topo/plan-chantier.js';
import { elementsLegende } from '../src/topo/feuille-chantier.js';

const zone = (extra) => ({ type: 'zone', categorie: 'batiment', points: [[0, 0], [10, 0], [10, 5], [0, 5]], ...extra });

describe('zone « Bâtiment » : hauteur (0.386.0)', () => {
  it('Z bas et Z haut tapés (comme avant)', () => {
    expect(modeHauteurBatiment(zone({}))).toBe('z');
    expect(niveauxBatiment(zone({ zBas: 400, zHaut: 412 }))).toEqual({ zBas: 400, zHaut: 412 });
    expect(niveauxBatiment(zone({ zBas: 400, zHaut: '' }))).toBeNull();
    expect(niveauxBatiment(zone({ zBas: 410, zHaut: 400 }))).toBeNull();
  });
  it('posé sur la surface + hauteur : bas = point le plus bas sous les angles', () => {
    const sol = (e) => 400 + e * 0.1; // pente vers l'est
    const o = zone({ hauteurMode: 'surface', hauteurBat: 9 });
    expect(modeHauteurBatiment(o)).toBe('surface');
    expect(niveauxBatiment(o, sol)).toEqual({ zBas: 400, zHaut: 409 });
    expect(niveauxBatiment(o, () => null)).toBeNull();
    expect(niveauxBatiment(zone({ hauteurMode: 'surface' }), sol)).toBeNull();
  });
  it('pas un bâtiment : rien', () => {
    expect(niveauxBatiment({ ...zone({ zBas: 1, zHaut: 2 }), categorie: 'stockage' })).toBeNull();
  });
  it('matériaux béton et enrobé, légende sans « Stock : » hors tas', () => {
    expect(MATERIAUX_TAS.map((m) => m.cle)).toEqual(expect.arrayContaining(['beton', 'revetement']));
    expect(elementsLegende([{ id: 'z', type: 'zone', categorie: 'autre', materiau: 'beton', points: [[0, 0], [1, 0], [1, 1]] }]).map((x) => x.nom)).toEqual(['Béton']);
  });
});

import { crochetGrue } from '../src/vue3d/chantier-3d.js';
describe('grue en 3D : crochet (0.386.0)', () => {
  it('décoché = caché ; rayon de l\'objet', () => {
    expect(crochetGrue({ modele: 'tour', afficherCrochet: false }).visible).toBe(false);
    expect(crochetGrue({ modele: 'tour', rayonCrochet: 22 })).toEqual({ visible: true, rayon: 22 });
    expect(crochetGrue({ modele: 'tour' }).rayon).toBeNull();
  });
});
