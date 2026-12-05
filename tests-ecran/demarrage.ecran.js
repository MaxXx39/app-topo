// Démarrage des 4 applis (0.388.0) : Topo s'ouvre sans erreur et dit dans les Réglages dans quelle appli il tourne.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, ligneVersion } from './outils.js';

const CAS = [
  ['web', 'Topo Web'],
  ['android', 'Topo Android'],
  ['tablette-windows', 'Topo Tablette Windows'],
  ['bureau', 'Topo Bureau'],
];

for (const [appli, nom] of CAS) {
  test(`${nom} démarre et se nomme dans les Réglages`, async ({ page }) => {
    const erreurs = await ouvrirTopo(page, { appli });
    expect(await ligneVersion(page)).toContain(`(${nom})`);
    expect(erreurs).toEqual([]);
  });
}

test('Topo Android montre les applis de terrain (Implanter, Guidage en Expert)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await expect(page.locator('.tuile-appli[data-appli="implanter"]')).toBeVisible();
  await expect(page.locator('.tuile-appli[data-appli="guidage"]')).toBeVisible();
  // Les applis du PC (Plans de chantier…) n'y sont pas ; Matériel oui depuis la 0.435.0 (n° 106).
  await expect(page.locator('.tuile-appli[data-appli="plans-chantier"]')).toHaveCount(0);
  await expect(page.locator('.tuile-appli[data-appli="materiel"]')).toBeVisible();
  expect(erreurs).toEqual([]);
});

test('Topo Web en Base : pas d\'appli Expert', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'base' });
  await expect(page.locator('.tuile-appli[data-appli="plateformes"]')).toHaveCount(0);
  await expect(page.locator('.tuile-appli[data-appli="materiel"]')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
