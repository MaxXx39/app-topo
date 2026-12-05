// 0.421.0 (demande n° 85) : Calculs › « 3D du stock » : la 3D avec seulement le stock (et sa référence), « Tout afficher ».
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test.use({ viewport: { width: 800, height: 1280 } });

/** Projet : un tas (pyramide de 4 m) et un terrain plat, plus une maquette swisstopo cachée ; un volume « Stock ». */
function fichierProjet() {
  const p = (nom, e, n, z) => ({ nom, est: 2600000 + e, nord: 1200000 + n, altitude: 400 + z });
  const projet = creerProjet('Stock 3D');
  projet.surfaces = [
    { id: 'tas', nom: 'Tas', type: 'landxml', nature: 'stock', nomFichier: 'tas.xml', points: [p('a', 0, 0, 0), p('b', 20, 0, 0), p('c', 20, 20, 0), p('d', 0, 20, 0), p('s', 10, 10, 4)], faces: [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]] },
    { id: 'sol', nom: 'Terrain', type: 'landxml', nature: 'terrain', nomFichier: 'sol.xml', points: [p('1', -10, -10, 0), p('2', 30, -10, 0), p('3', 30, 30, 0), p('4', -10, 30, 0)], faces: [[0, 1, 2], [0, 2, 3]] },
  ];
  projet.calculs = [{ id: 'v1', nom: 'Volume du tas', surface1Id: 'tas', uneSeule: true, base: 'contour', altitude: null, surface2Id: null, zone: { type: 'toute' } }];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('Calculs : « 3D du stock » montre seulement le stock, « Tout afficher » revient', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'web', mode: 'intermediaire' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'stock.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli', { hasText: 'Calculs' }).first().click();
  const bouton = page.locator('#volumes [data-action="voir-3d"]');
  await expect(bouton).toHaveText('3D du stock');
  await bouton.click();
  const fenetre = page.locator('dialog.fenetre-vue3d[open]');
  await expect(fenetre.locator('.bandeau-seulement-3d')).toContainText('Volume du tas');
  // Seulement le tas dans la liste des éléments de la 3D (le terrain n'y est pas).
  await expect(fenetre.locator('.panneau-3d')).toContainText('Tas');
  await expect(fenetre.locator('.panneau-3d')).not.toContainText('Terrain');
  await fenetre.locator('[data-action="tout-afficher"]').click();
  await expect(fenetre.locator('.bandeau-seulement-3d')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
