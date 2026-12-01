import { describe, it, expect } from 'vitest';
import { nettoyerUtilisateurs, utilisateurNomme, groupesVisibles, separerNomPrenom, abreviationPour, abreviationsEnDouble } from '../src/topo/utilisateurs.js';
import { utilisateursDeDepart, ajouterDepart } from '../src/topo/utilisateurs-depart.js';

describe('utilisateurs', () => {
  const liste = nettoyerUtilisateurs([{ id: 'a', nom: ' Maxime ', dossiers: ['d1'] }, { id: 'b', nom: 'maxime' }, { id: 'c', nom: 'Germain' }, { id: '', nom: 'X' }]);
  it('liste propre', () => {
    expect(liste).toEqual([
      { id: 'a', nom: 'Maxime', prenom: '', abreviation: '', dossiers: ['d1'], projets: [] },
      { id: 'c', nom: 'Germain', prenom: '', abreviation: '', dossiers: null, projets: [] },
    ]);
    expect(utilisateurNomme(liste, 'GERMAIN').id).toBe('c');
  });
  it('dossiers visibles', () => {
    const groupes = [{ id: 'd1', nom: 'GC' }, { id: 'd2', nom: 'BÂT' }, { id: '', nom: 'Sans dossier' }];
    expect(groupesVisibles(groupes, liste[0]).map((g) => g.nom)).toEqual(['GC', 'Sans dossier']);
    expect(groupesVisibles(groupes, liste[1])).toHaveLength(3);
    expect(groupesVisibles(groupes, liste[0], true)).toHaveLength(3);
  });

  it('projets cochés à part', () => {
    const u = nettoyerUtilisateurs([{ id: 'a', nom: 'X', dossiers: ['d1'], projets: ['p9'] }])[0];
    const groupes = [{ id: 'd1', projets: [{ id: 'p1' }] }, { id: 'd2', projets: [{ id: 'p9' }, { id: 'p8' }] }, { id: 'd3', projets: [{ id: 'p5' }] }];
    const vus = groupesVisibles(groupes, u);
    expect(vus.map((g) => g.id)).toEqual(['d1', 'd2']);
    expect(vus[1].projets.map((p) => p.id)).toEqual(['p9']);
  });
  it('nom, prénom, abréviation', () => {
    expect(separerNomPrenom('BORGES CORREIA Manuel Mario')).toEqual({ nom: 'BORGES CORREIA', prenom: 'Manuel Mario' });
    expect(separerNomPrenom('RODRIGUEZ José-Luis')).toEqual({ nom: 'RODRIGUEZ', prenom: 'José-Luis' });
    expect(abreviationPour('GAUSSET', 'Quentin')).toBe('GAQ');
    expect(abreviationPour('BORGES CORREIA', 'Manuel Mario')).toBe('BOM');
    expect(abreviationPour('DE MATOS', 'Stephan')).toBe('DES');
  });
  it('liste de départ : 41 personnes, ajout sans doublon', () => {
    const dep = nettoyerUtilisateurs(utilisateursDeDepart());
    expect(dep).toHaveLength(41);
    expect(ajouterDepart(dep)).toHaveLength(41);
    expect(ajouterDepart([{ id: 'x', nom: 'GAUSSET', prenom: 'Quentin' }])).toHaveLength(41);
    expect(abreviationsEnDouble(dep)).toEqual({});
    expect(Object.keys(abreviationsEnDouble([{ abreviation: 'AB', nom: 'A' }, { abreviation: 'AB', nom: 'B' }]))).toEqual(['AB']);
  });
});
