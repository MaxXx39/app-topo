import { describe, it, expect } from 'vitest';
import { prochainNomMesure, enregistrerMesure, COULEURS_MESURES, couleurProchaineMesure } from '../src/topo/mesures-enregistrees.js';

const pts = [{ nom: '1', est: 0, nord: 0, altitude: 400 }, { est: 10, nord: 0 }];

describe('mesures rapides enregistrées (0.416.0, demande n° 77)', () => {
  it('nomme Mesure 1, puis le plus grand numéro + 1', () => {
    expect(prochainNomMesure([])).toBe('Mesure 1');
    expect(prochainNomMesure([{ nom: 'Mesure 1' }, { nom: 'Talus' }, { nom: 'Mesure 4' }])).toBe('Mesure 5');
  });
  it('ajoute une nouvelle mesure avec sa couleur', () => {
    const { liste, mesure } = enregistrerMesure([], { points: pts, fermee: false }, () => 'a');
    expect(mesure).toEqual({ id: 'a', nom: 'Mesure 1', couleur: COULEURS_MESURES[0], fermee: false, points: [{ nom: '1', est: 0, nord: 0, altitude: 400 }, { nom: '', est: 10, nord: 0, altitude: null }] });
    expect(liste).toHaveLength(1);
  });
  it('remplace les points d\'une mesure modifiée, garde nom et couleur', () => {
    const avant = [{ id: 'a', nom: 'Bord', couleur: '#000000', fermee: true, points: pts }];
    const { liste } = enregistrerMesure(avant, { id: 'a', points: [...pts, { est: 5, nord: 5 }], fermee: true });
    expect(liste).toHaveLength(1);
    expect(liste[0]).toMatchObject({ id: 'a', nom: 'Bord', couleur: '#000000' });
    expect(liste[0].points).toHaveLength(3);
  });
  it('prend le nom et la couleur choisis pour une nouvelle mesure (0.435.0)', () => {
    const { mesure } = enregistrerMesure([], { points: pts, nom: ' Talus nord ', couleur: '#16a34a' }, () => 'b');
    expect(mesure).toMatchObject({ nom: 'Talus nord', couleur: '#16a34a' });
    const vide = enregistrerMesure([{ id: 'x', nom: 'Mesure 2' }], { points: pts, nom: '  ', couleur: 'rouge' }, () => 'c').mesure;
    expect(vide).toMatchObject({ nom: 'Mesure 3', couleur: couleurProchaineMesure([{}]) });
  });
  it('garde nom et couleur d\'une mesure modifiée même si on en donne d\'autres', () => {
    const avant = [{ id: 'a', nom: 'Bord', couleur: '#000000', fermee: true, points: pts }];
    expect(enregistrerMesure(avant, { id: 'a', points: pts, nom: 'Autre', couleur: '#ffffff' }).mesure).toMatchObject({ nom: 'Bord', couleur: '#000000' });
  });
  it('refuse moins de 2 points', () => {
    expect(enregistrerMesure([], { points: [pts[0]] }).erreur).toMatch(/2 points/);
  });
});
