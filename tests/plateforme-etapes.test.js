import { describe, it, expect } from 'vitest';
import { ajouterEtape, deplacerEtape, retirerEtape, etapeDe, etapeDeUnite, plateformesParEtape } from '../src/topo/plateforme-etapes.js';

const projet = () => ({ plateformes: [{ id: 'a', etapeId: 'e2' }, { id: 'b' }, { id: 'c', etapeId: 'e1' }], etapesPlateformes: [{ id: 'e1', nom: 'Terrassement' }, { id: 'e2', nom: 'Fond de fouille' }] });

describe('étapes des plateformes', () => {
  it('ajoute avec un nom par défaut', () => {
    const p = projet();
    expect(ajouterEtape(p, 'e3', ' ').nom).toBe('Étape 3');
    expect(p.etapesPlateformes.map((e) => e.id)).toEqual(['e1', 'e2', 'e3']);
  });
  it('change l\'ordre', () => {
    const p = projet();
    expect(deplacerEtape(p, 'e2', -1)).toBe(true);
    expect(p.etapesPlateformes.map((e) => e.id)).toEqual(['e2', 'e1']);
    expect(deplacerEtape(p, 'e2', -1)).toBe(false);
  });
  it('retire une étape sans effacer ses plateformes', () => {
    const p = projet();
    retirerEtape(p, 'e2');
    expect(p.plateformes).toHaveLength(3);
    expect(p.plateformes[0].etapeId).toBeUndefined();
  });
  it('range par étape, « sans étape » à la fin', () => {
    const r = plateformesParEtape(projet());
    expect(r.map((g) => [g.etape?.nom ?? null, g.plateformes.map((x) => x.id)])).toEqual([['Terrassement', ['c']], ['Fond de fouille', ['a']], [null, ['b']]]);
  });
  it('étape d\'un groupe = celle du premier membre qui en a une', () => {
    const p = projet();
    expect(etapeDe(p, p.plateformes[1])).toBeNull();
    expect(etapeDeUnite(p, { membres: [p.plateformes[1], p.plateformes[2]] }).nom).toBe('Terrassement');
  });
});
