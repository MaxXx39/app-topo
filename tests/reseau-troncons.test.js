// Réseaux 0.414.0 (demande n° 66) : diamètre tronçon par tronçon, types créés, coupe à l'endroit touché.
import { describe, it, expect } from 'vitest';
import { diametreDuSegment, diametreAuSommet, diametreALAbscisse, diametresVariables, abscissesDesSommets, coupeEnTravers, typesDuProjet, couleurDuReseau, coupeAuToucher, erreurReseau, ligneAImplanterDuReseau } from '../src/topo/reseau.js';

const r = {
  id: 'a', nom: 'EU-1', type: 'EU', diametre: 0.2,
  sommets: [{ est: 0, nord: 0, fe: 10 }, { est: 10, nord: 0, fe: 9.9 }, { est: 20, nord: 0, fe: 9.8, diametre: 0.315 }],
};

describe('diamètre par tronçon', () => {
  it('celui du tronçon, sinon celui du réseau', () => {
    expect(diametreDuSegment(r, 0)).toBe(0.2);
    expect(diametreDuSegment(r, 1)).toBe(0.315);
    expect(diametreAuSommet(r, 0)).toBe(0.2);
    expect(diametreAuSommet(r, 2)).toBe(0.315);
    expect(diametreALAbscisse(r, 5)).toBe(0.2);
    expect(diametreALAbscisse(r, 15)).toBe(0.315);
    expect(diametresVariables(r)).toBe(true);
    expect(abscissesDesSommets(r)).toEqual([0, 10, 20]);
  });
  it('la coupe en travers et l\'implantation « dessus » prennent le bon diamètre', () => {
    expect(coupeEnTravers([r], 'a', 15).tuyaux[0].diametre).toBe(0.315);
    const ligne = ligneAImplanterDuReseau(r, 'axe', 'dessus');
    expect(ligne.sommets.map((s) => Math.round(s.altitude * 1000) / 1000)).toEqual([10.2, 10.1, 10.115]);
  });
  it('un diamètre de tronçon à 0 est refusé', () => {
    expect(erreurReseau({ ...r, sommets: [r.sommets[0], { ...r.sommets[1], diametre: 0 }] })).toMatch(/tronçon/);
  });
});

describe('types créés dans le projet', () => {
  it('ajoutés après ceux de départ, sans doublon ; la couleur suit le réseau', () => {
    const types = typesDuProjet([{ cle: 'Fibre', couleur: '#9333ea' }, { cle: 'eu', couleur: '#000' }, { cle: '' }]);
    expect(types.map((t) => t.cle)).toEqual(['Drainage', 'EU', 'EC', 'AEP', 'Gaz', 'Fibre']);
    expect(couleurDuReseau({ type: 'Fibre', couleur: '#9333ea' })).toBe('#9333ea');
    expect(couleurDuReseau({ type: 'EU' })).toBe('#92400e');
  });
});

describe('coupe à l\'endroit touché', () => {
  const r2 = { id: 'b', nom: 'EC-1', type: 'EC', diametre: 0.3, sommets: [{ est: 0, nord: 5, fe: 9 }, { est: 20, nord: 5, fe: 9 }] };
  it('le réseau sous le doigt, sinon le réseau choisi', () => {
    expect(coupeAuToucher([r, r2], 'a', { est: 7, nord: 4.6 }, 1)).toEqual({ reseauId: 'b', abscisse: 7 });
    expect(coupeAuToucher([r, r2], 'a', { est: 12, nord: -30 }, 1)).toEqual({ reseauId: 'a', abscisse: 12 });
    expect(coupeAuToucher([r], 'a', { est: 50, nord: 0 }, 1).abscisse).toBe(20);
  });
});
