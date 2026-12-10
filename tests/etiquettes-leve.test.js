import { describe, it, expect } from 'vitest';
import { etiquettesDuProjet, couleurEtiquette, ajouterEtiquette, fixerEtiquette, etiquetteDeLaListe } from '../src/topo/etiquettes-leve.js';

describe('étiquette d\'un levé (n° 169)', () => {
  it('liste de départ, puis celles ajoutées (sans doublon)', () => {
    const projet = {};
    expect(etiquettesDuProjet(projet).map((e) => e.nom)).toEqual(['Chantier', 'Terrain', 'Recollement', 'Libre']);
    expect(ajouterEtiquette(projet, '  Implantation ').etiquette.nom).toBe('Implantation');
    expect(ajouterEtiquette(projet, 'implantation').etiquette.nom).toBe('Implantation');
    expect(ajouterEtiquette(projet, 'terrain').etiquette.nom).toBe('Terrain');
    expect(projet.etiquettesLeve).toHaveLength(1);
    expect(ajouterEtiquette(projet, ' ').erreur).toBeTruthy();
    expect(ajouterEtiquette(projet, 'x'.repeat(21)).erreur).toBeTruthy();
    expect(couleurEtiquette(projet, 'Implantation')).toBe(projet.etiquettesLeve[0].couleur);
    expect(couleurEtiquette(projet, 'Inconnue')).toBe('#64748b');
  });
  it('pose et retire l\'étiquette d\'un levé', () => {
    const levee = { id: 's1', leveId: 'l1' };
    expect(fixerEtiquette(levee, 'Terrain')).toBe(true);
    expect(fixerEtiquette(levee, 'Terrain')).toBe(false);
    expect(etiquetteDeLaListe({ surfaces: [], autres: [levee] }, 'l1')).toBe('Terrain');
    expect(fixerEtiquette(levee, '')).toBe(true);
    expect('etiquette' in levee).toBe(false);
    expect(etiquetteDeLaListe({ autres: [levee] }, 'l1')).toBe('');
  });
});
