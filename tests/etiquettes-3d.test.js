import { describe, it, expect } from 'vitest';
import { nouvelleEtiquette3d, etiquettesValables, LONGUEUR_ETIQUETTE } from '../src/vue3d/etiquettes.js';

describe('étiquettes de la 3D', () => {
  it('nouvelle étiquette au point touché', () => {
    const e = nouvelleEtiquette3d({ texte: '  Accès camions ', point: { est: 2500000.12345, nord: 1150000.5, altitude: 412.3456 }, auteur: 'MGO', maintenant: new Date('2026-12-01T10:00:00Z') });
    expect(e.texte).toBe('Accès camions');
    expect(e.est).toBe(2500000.123);
    expect(e.altitude).toBe(412.346);
    expect(e.creePar).toBe('MGO');
    expect(e.id).toBeTruthy();
  });
  it('texte vide ou point incomplet : rien', () => {
    expect(nouvelleEtiquette3d({ texte: ' ', point: { est: 1, nord: 2, altitude: 3 } })).toBeNull();
    expect(nouvelleEtiquette3d({ texte: 'a', point: { est: 1, nord: 2 } })).toBeNull();
    expect(nouvelleEtiquette3d({ texte: 'x'.repeat(200), point: { est: 1, nord: 2, altitude: 3 } }).texte).toHaveLength(LONGUEUR_ETIQUETTE);
  });
  it('valables', () => {
    expect(etiquettesValables([{ texte: 'a', est: 1, nord: 2, altitude: 3 }, { texte: '', est: 1, nord: 2, altitude: 3 }, { texte: 'b', est: 1 }, null])).toHaveLength(1);
    expect(etiquettesValables(undefined)).toEqual([]);
  });
});
