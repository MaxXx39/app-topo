// 0.402.0 (demande n° 40) : fenêtre de démarrage, les 3 derniers utilisateurs en haut et la recherche.
import { describe, expect, it } from 'vitest';
import { ajouterRecent, ordreDemarrage, chercherUtilisateurs, nettoyerUtilisateurs, utilisateurNomme } from '../src/topo/utilisateurs.js';

const liste = nettoyerUtilisateurs([
  { id: 'a', nom: 'GAUSSET', prenom: 'Quentin', abreviation: 'GAQ' },
  { id: 'b', nom: 'GARCIA', prenom: 'Ana', abreviation: 'GAA' },
  { id: 'c', nom: 'DE MATOS', prenom: 'Stéphan', abreviation: 'DES' },
  { id: 'd', nom: 'BORGES CORREIA', prenom: 'Manuel', abreviation: 'BOM' },
  { id: 'e', nom: 'ZBINDEN', prenom: 'Luc', abreviation: 'ZBL' },
]);
const noms = (l) => l.map((u) => u.nom);

describe('derniers utilisateurs de l\'appareil', () => {
  it('le plus récent d\'abord, sans doublon, 3 au plus', () => {
    let r = ajouterRecent([], 'GAUSSET Quentin');
    r = ajouterRecent(r, 'GARCIA Ana');
    r = ajouterRecent(r, 'ZBINDEN Luc');
    r = ajouterRecent(r, 'gausset quentin');
    expect(r).toEqual(['gausset quentin', 'ZBINDEN Luc', 'GARCIA Ana']);
    expect(ajouterRecent(r, 'DE MATOS Stéphan')).toHaveLength(3);
  });

  it('ordre : le dernier, les 2 d\'avant, puis l\'Invité et l\'ordre alphabétique sans eux', () => {
    const actuel = utilisateurNomme(liste, 'ZBINDEN Luc');
    const { derniers, autres } = ordreDemarrage(liste, ['ZBINDEN Luc', 'Invité', 'GARCIA Ana', 'DE MATOS Stéphan', 'GAUSSET Quentin'], actuel);
    expect(noms(derniers)).toEqual(['ZBINDEN', 'GARCIA', 'DE MATOS']); // l'Invité n'est pas dans les derniers
    expect(noms(autres)).toEqual(['Invité', 'BORGES CORREIA', 'GAUSSET']);
  });

  it('un nom qui n\'est plus dans la liste est sauté', () => {
    expect(noms(ordreDemarrage(liste, ['DUPONT Jean', 'GARCIA Ana'], null).derniers)).toEqual(['GARCIA']);
  });
});

describe('recherche', () => {
  it('nom, prénom ou abréviation, majuscules et accents ignorés', () => {
    expect(noms(chercherUtilisateurs(liste, 'ga'))).toEqual(['GARCIA', 'GAUSSET']);
    expect(noms(chercherUtilisateurs(liste, 'stephan'))).toEqual(['DE MATOS']);
    expect(noms(chercherUtilisateurs(liste, 'bom'))).toEqual(['BORGES CORREIA']);
    expect(noms(chercherUtilisateurs(liste, 'corr'))).toEqual(['BORGES CORREIA']);
  });

  it('ceux dont un mot commence par les lettres d\'abord', () => {
    // « an » : Ana (début du prénom) avant Quentin (au milieu)
    expect(noms(chercherUtilisateurs(liste, 'an'))).toEqual(['GARCIA', 'BORGES CORREIA', 'DE MATOS']); // Ana (début du prénom), puis « manuel », « stéphan » (au milieu)
    expect(chercherUtilisateurs(liste, 'xyz')).toEqual([]);
    expect(chercherUtilisateurs(liste, '')).toHaveLength(6);
  });
});
