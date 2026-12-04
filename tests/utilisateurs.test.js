import { describe, it, expect } from 'vitest';
import { nettoyerUtilisateurs, utilisateurNomme, groupesVisibles, separerNomPrenom, abreviationPour, abreviationsEnDouble, abreviationsALaNouvelleRegle, ajouterUtilisateur } from '../src/topo/utilisateurs.js';
import { utilisateursDeDepart, ajouterDepart } from '../src/topo/utilisateurs-depart.js';

describe('utilisateurs', () => {
  const liste = nettoyerUtilisateurs([{ id: 'a', nom: ' Maxime ', dossiers: ['d1'] }, { id: 'b', nom: 'maxime' }, { id: 'c', nom: 'Germain' }, { id: '', nom: 'X' }]);
  it('liste propre', () => {
    expect(liste).toEqual([
      { id: 'a', nom: 'Maxime', prenom: '', abreviation: '', dossiers: ['d1'], projets: [], sansDossier: true },
      { id: 'c', nom: 'Germain', prenom: '', abreviation: '', dossiers: null, projets: [], sansDossier: true },
      { id: 'invite', nom: 'Invité', prenom: '', abreviation: 'INV', dossiers: null, projets: [], sansDossier: true },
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
    // 0.407.0 : 1re lettre du prénom + 2 premières du nom (GOYARD Maxime = MGO)
    expect(abreviationPour('GOYARD', 'Maxime')).toBe('MGO');
    expect(abreviationPour('GAUSSET', 'Quentin')).toBe('QGA');
    expect(abreviationPour('BORGES CORREIA', 'Manuel Mario')).toBe('MBO');
    expect(abreviationPour('DE MATOS', 'Stéphan')).toBe('SDE');
    expect(abreviationPour('DUPONT', '')).toBe('DUP');
  });
  it('liste de départ : 41 personnes, ajout sans doublon', () => {
    const dep = nettoyerUtilisateurs(utilisateursDeDepart());
    expect(dep).toHaveLength(42); // + l'invité (0.385.0)
    expect(ajouterDepart(dep)).toHaveLength(42);
    expect(ajouterDepart([{ id: 'x', nom: 'GAUSSET', prenom: 'Quentin' }])).toHaveLength(41);
    expect(abreviationsEnDouble(dep)).toEqual({});
    expect(Object.keys(abreviationsEnDouble([{ abreviation: 'AB', nom: 'A' }, { abreviation: 'AB', nom: 'B' }]))).toEqual(['AB']);
  });
});

import { utilisateursTries, etatProjetsVisibles, cocherTout, cocherDossier, cocherProjet, resumeProjetsVisibles } from '../src/topo/utilisateurs.js';
describe('utilisateurs : tri et projets visibles (0.384.0)', () => {
  it('tri par nom puis prénom', () => {
    const l = utilisateursTries([{ nom: 'FAVRE', prenom: 'Luc' }, { nom: 'DUPONT', prenom: 'Marc' }, { nom: 'Dupont', prenom: 'Anne' }]);
    expect(l.map((u) => u.prenom)).toEqual(['Anne', 'Marc', 'Luc']);
  });
  const groupes = [{ id: 'd1', projets: [{ id: 'p1' }, { id: 'p2' }] }, { id: 'd2', projets: [{ id: 'p3' }] }, { id: '', projets: [{ id: 'p4' }] }];
  const vus = (u) => groupesVisibles(groupes, u).flatMap((g) => g.projets.map((p) => p.id));
  it('tout, rien', () => {
    const u = { id: 'a', nom: 'X', dossiers: null, projets: [] };
    expect(etatProjetsVisibles(u, groupes).tout).toBe(true);
    const rien = cocherTout(u, false);
    expect(vus(rien)).toEqual([]);
    expect(resumeProjetsVisibles(rien)).toBe('Aucun');
    expect(vus(cocherTout(rien, true))).toEqual(['p1', 'p2', 'p3', 'p4']);
  });
  it('décocher un dossier depuis « tout », puis un projet d\'un dossier entier', () => {
    let u = cocherDossier({ id: 'a', nom: 'X', dossiers: null, projets: [] }, groupes, 'd2', false);
    expect(vus(u)).toEqual(['p1', 'p2', 'p4']);
    u = cocherProjet(u, groupes, 'd1', 'p2', false);
    expect(vus(u)).toEqual(['p1', 'p4']);
    expect(etatProjetsVisibles(u, groupes).dossiers).toEqual({ d1: 'partiel', d2: 'rien', '': 'tout' });
    expect(u.dossiers).not.toContain('d1'); // les futurs projets de d1 ne seront plus ajoutés
    u = cocherProjet(u, groupes, 'd1', 'p2', true); // tout re-coché = dossier entier
    expect(u.dossiers).toContain('d1');
    expect(u.projets).toEqual([]);
  });
  it('un seul projet, « Sans dossier » décochable', () => {
    let u = cocherTout({ id: 'a', nom: 'X' }, false);
    u = cocherProjet(u, groupes, 'd1', 'p1', true);
    expect(vus(u)).toEqual(['p1']);
    u = cocherDossier(u, groupes, '', true);
    expect(vus(u)).toEqual(['p1', 'p4']);
    expect(resumeProjetsVisibles(u)).toBe('1 dossier · 1 projet');
  });
});

import { estInvite } from '../src/topo/utilisateurs.js';
describe('utilisateur « Invité » (0.385.0)', () => {
  it('ajouté dès qu\'il y a une liste, jamais seul, nom fixe, réglages gardés', () => {
    expect(nettoyerUtilisateurs([])).toEqual([]);
    expect(nettoyerUtilisateurs([{ id: 'invite', nom: 'X' }])).toEqual([]);
    const l = nettoyerUtilisateurs([{ id: 'a', nom: 'B' }, { id: 'invite', nom: 'Bidule', prenom: 'Z', abreviation: 'QQ', dossiers: ['d1'] }]);
    expect(l).toHaveLength(2);
    expect(l[1]).toEqual({ id: 'invite', nom: 'Invité', prenom: '', abreviation: 'INV', dossiers: ['d1'], projets: [], sansDossier: true });
    expect(utilisateurNomme(l, 'Invité').id).toBe('invite');
  });
  it('toujours en premier dans le tri', () => {
    const l = nettoyerUtilisateurs([{ id: 'z', nom: 'ZORRO' }, { id: 'a', nom: 'ABEL' }]);
    expect(utilisateursTries(l).map((u) => u.id)).toEqual(['invite', 'a', 'z']);
    expect(estInvite(l[2])).toBe(true);
  });
});

describe('Abréviations : mise à la nouvelle règle (0.407.0, demande n° 37)', () => {
  it('ancienne règle ou vide → MGO ; tapées à la main et Invité gardées', () => {
    const { liste, changes } = abreviationsALaNouvelleRegle([
      { id: 'a', nom: 'GOYARD', prenom: 'Maxime', abreviation: 'GOM' },
      { id: 'b', nom: 'GAUSSET', prenom: 'Quentin', abreviation: '' },
      { id: 'c', nom: 'DE MATOS', prenom: 'Stephan', abreviation: 'STE' },
      { id: 'd', nom: 'ZBINDEN', prenom: 'Luc', abreviation: 'LZB' },
      { id: 'invite', nom: 'Invité', prenom: '', abreviation: 'INV' },
    ]);
    expect(liste.map((u) => u.abreviation)).toEqual(['MGO', 'QGA', 'STE', 'LZB', 'INV']);
    expect(changes).toBe(2);
    expect(abreviationsALaNouvelleRegle(liste).changes).toBe(0); // une 2e fois : rien ne change
  });
});

describe('ajouterUtilisateur (0.415.0, demande n° 73)', () => {
  it('ajoute NOM + prénom avec l\'abréviation MGO', () => {
    const { liste, utilisateur } = ajouterUtilisateur([], 'goyard', 'Maxime', 'u1');
    expect(utilisateur).toEqual({ id: 'u1', nom: 'GOYARD', prenom: 'Maxime', abreviation: 'MGO', dossiers: null, projets: [] });
    expect(liste).toHaveLength(1);
  });
  it('refuse un nom vide ou déjà pris', () => {
    expect(ajouterUtilisateur([], '  ', 'Max').erreur).toMatch(/nom/);
    expect(ajouterUtilisateur([{ id: 'a', nom: 'GOYARD', prenom: 'Maxime' }], 'Goyard', 'maxime').erreur).toMatch(/existe déjà/);
  });
});

describe('memeUtilisateur (0.419.0, n° 94)', () => {
  it('même nom (majuscules ignorées) : vrai', async () => {
    const { memeUtilisateur } = await import('../src/topo/utilisateurs.js');
    expect(memeUtilisateur({ utilisateur: 'GOYARD Maxime' }, 'goyard maxime')).toBe(true);
  });
  it('autre personne, Invité ou sans nom : faux', async () => {
    const { memeUtilisateur } = await import('../src/topo/utilisateurs.js');
    expect(memeUtilisateur({ utilisateur: 'GOYARD Maxime' }, 'DUPONT Paul')).toBe(false);
    expect(memeUtilisateur({ utilisateur: 'Invité' }, 'Invité')).toBe(false);
    expect(memeUtilisateur({ utilisateur: null }, '')).toBe(false);
    expect(memeUtilisateur(null, 'GOYARD Maxime')).toBe(false);
  });
});
