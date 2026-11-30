import { describe, it, expect } from 'vitest';
import { nettoyerUtilisateurs, utilisateurNomme, groupesVisibles } from '../src/topo/utilisateurs.js';

describe('utilisateurs', () => {
  const liste = nettoyerUtilisateurs([{ id: 'a', nom: ' Maxime ', dossiers: ['d1'] }, { id: 'b', nom: 'maxime' }, { id: 'c', nom: 'Germain' }, { id: '', nom: 'X' }]);
  it('liste propre', () => {
    expect(liste).toEqual([{ id: 'a', nom: 'Maxime', dossiers: ['d1'] }, { id: 'c', nom: 'Germain', dossiers: null }]);
    expect(utilisateurNomme(liste, 'GERMAIN').id).toBe('c');
  });
  it('dossiers visibles', () => {
    const groupes = [{ id: 'd1', nom: 'GC' }, { id: 'd2', nom: 'BÂT' }, { id: '', nom: 'Sans dossier' }];
    expect(groupesVisibles(groupes, liste[0]).map((g) => g.nom)).toEqual(['GC', 'Sans dossier']);
    expect(groupesVisibles(groupes, liste[1])).toHaveLength(3);
    expect(groupesVisibles(groupes, liste[0], true)).toHaveLength(3);
  });
});
