// 0.423.0 (demande n° 13) : Réseaux : modifier après coup (champsDuReseau), types partagés par Drive (typesDuProjet,
// nettoyerTypesReseau, partie « typesReseau » des listes partagées).
import { describe, it, expect } from 'vitest';
import { typesDuProjet, nettoyerTypesReseau, champsDuReseau, nouveauReseau, TYPES_RESEAU } from '../src/topo/reseau.js';
import { nettoyerListes, fusionnerListes, PARTIES } from '../src/reglages/listes-partagees.js';

describe('types de réseau partagés par Drive', () => {
  it('ordre : départ, partagés, projet ; doubles ignorés (majuscules comprises)', () => {
    const t = typesDuProjet([{ cle: 'Fibre', couleur: '#111111' }, { cle: 'Telecom', couleur: '#222222' }], [{ cle: 'fibre', couleur: '#333333' }, { cle: 'eu', couleur: '#444444' }]);
    expect(t.slice(0, TYPES_RESEAU.length)).toEqual(TYPES_RESEAU);
    const ajoutes = t.slice(TYPES_RESEAU.length);
    expect(ajoutes).toEqual([
      { cle: 'fibre', couleur: '#333333', ajoute: true, partage: true },
      { cle: 'Telecom', couleur: '#222222', ajoute: true },
    ]);
  });
  it('nettoyage : nom obligatoire, couleur lisible, sans double', () => {
    expect(nettoyerTypesReseau([{ cle: ' Fibre ', couleur: '#AbCdEf' }, { cle: 'FIBRE', couleur: '#000000' }, { cle: '' }, { cle: 'Chauffage', couleur: 'rouge' }, null]))
      .toEqual([{ cle: 'Fibre', couleur: '#AbCdEf' }, { cle: 'Chauffage', couleur: '#64748b' }]);
    expect(nettoyerTypesReseau('x')).toEqual([]);
  });
  it('partie « typesReseau » des listes partagées : gardée, nettoyée, fusionnée par date', () => {
    expect(PARTIES).toContain('typesReseau');
    expect(nettoyerListes({ typesReseau: [{ cle: 'Fibre', couleur: '#123456' }] }).typesReseau).toEqual([{ cle: 'Fibre', couleur: '#123456' }]);
    expect(nettoyerListes({}).typesReseau).toBeUndefined();
    const local = { typesReseau: [{ cle: 'A', couleur: '#111111' }], dates: { typesReseau: '2026-12-01T00:00:00Z' } };
    const distant = { typesReseau: [{ cle: 'B', couleur: '#222222' }], dates: { typesReseau: '2026-12-02T00:00:00Z' } };
    expect(fusionnerListes(local, distant).listes.typesReseau).toEqual([{ cle: 'B', couleur: '#222222' }]);
  });
});

describe('modifier un réseau après coup', () => {
  const r = nouveauReseau({
    type: 'EU', nom: 'EU-1', diametre: 0.2,
    sommets: [{ est: 0, nord: 0, fe: 400, nom: 'C1' }, { est: 10, nord: 0, fe: 399.9, interpole: true }, { est: 20, nord: 0, fe: 399.8, diametre: 0.315 }],
    tranchee: { hauteur: 0.15, largeur: 0.8, talus: 0 }, surfaceId: 's1',
  });
  it('les champs de « Créer » reprennent le réseau (FE à 3 décimales, Ø en mm, FE interpolé vide)', () => {
    const c = champsDuReseau(r);
    expect(c).toMatchObject({ type: 'EU', nom: 'EU-1', diametre: '200', surfaceId: 's1' });
    expect(c.sommets.map((s) => s.fe)).toEqual(['400.000', '', '399.800']);
    expect(c.sommets[0].nom).toBe('C1');
    expect(c.sommets[2].diametre).toBe('315');
    expect(c.sommets[1].diametre).toBeUndefined();
    expect(c.tranchee).toEqual({ actif: true, hauteur: '0.150', largeur: '0.800', talus: '', droit: true });
  });
  it('sans tranchée : case décochée ; talus gardé', () => {
    expect(champsDuReseau({ ...r, tranchee: null }).tranchee.actif).toBe(false);
    expect(champsDuReseau({ ...r, tranchee: { hauteur: 0.1, largeur: 0.6, talus: 0.5 } }).tranchee).toMatchObject({ talus: '0.500', droit: false });
  });
});
