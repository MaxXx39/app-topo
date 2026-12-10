// Export « Photos » (0.498.0, n° 171) : noms des fichiers et tableau CSV.
import { describe, it, expect } from 'vitest';
import { nomDeFichierSur, preparerExportPhotos, octetsDeLImage } from '../src/topo/export-photos.js';

const image = 'data:image/jpeg;base64,' + btoa('abc');

describe('export des photos des points', () => {
  it('nom de fichier sûr', () => {
    expect(nomDeFichierSur('P-CH-1')).toBe('P-CH-1');
    expect(nomDeFichierSur('Clôture nord / 2')).toBe('Cloture_nord_2');
    expect(nomDeFichierSur('  ')).toBe('photo');
  });

  it('une photo par fichier, nommée comme son point ; le CSV donne les coordonnées', () => {
    const listes = [{
      titre: 'LV-20261210',
      points: [{ nom: 'P-CH-1', est: 2500000.1234, nord: 1117000, altitude: 432.5, chantier: { libelle: 'CH', libelleNom: 'Chambre', nature: 'EU', remarque: 'fissure ; à voir' } }, { nom: 'P-TN-2', est: 2500001, nord: 1117001, altitude: null }],
      photos: [{ point: 'P-CH-1', image, legendePhoto: 'vue nord' }, { point: 'P-CH-1', image }, { image, legende: 'ensemble' }, { point: 'P-TN-2', image: '' }],
    }];
    const { fichiers, csv } = preparerExportPhotos(listes);
    expect(fichiers.map((f) => f.nom)).toEqual(['P-CH-1.jpg', 'P-CH-1-2.jpg', 'LV-20261210_photo.jpg']);
    const lignes = csv.trim().split('\r\n');
    expect(lignes[0]).toBe('Fichier;Liste;Point;Est;Nord;Altitude;Type;Nature;Remarque;Légende');
    expect(lignes[1]).toBe('P-CH-1.jpg;LV-20261210;P-CH-1;2500000.123;1117000.000;432.500;Chambre;EU;"fissure ; à voir";vue nord');
    expect(lignes[3]).toBe('LV-20261210_photo.jpg;LV-20261210;;;;;;;;ensemble');
    expect(lignes).toHaveLength(4);
  });

  it('deux listes avec le même nom de point : pas deux fichiers du même nom', () => {
    const liste = (titre) => ({ titre, points: [{ nom: 'P1', est: 1, nord: 2, altitude: 3 }], photos: [{ point: 'P1', image }] });
    expect(preparerExportPhotos([liste('A'), liste('B')]).fichiers.map((f) => f.nom)).toEqual(['P1.jpg', 'P1-2.jpg']);
  });

  it('octets d\'une image en base 64', () => {
    expect([...octetsDeLImage(image)]).toEqual([97, 98, 99]);
    expect(octetsDeLImage('blob:xyz')).toBeNull();
  });
});
