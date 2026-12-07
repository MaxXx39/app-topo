// 0.443.0 (demande n° 121) : « Rotation flèche » d'une grue = seule la flèche tourne en 3D, pas le pied.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { nouveauPlanChantier } from '../src/topo/plan-chantier.js';

test.use({ viewport: { width: 800, height: 1280 } });

test('Plans de chantier : grue avec la flèche tournée, en 3D', async ({ page }) => {
  test.setTimeout(90_000);
  const projet = creerProjet('Grue');
  const pc = nouveauPlanChantier('Grue');
  pc.objets = [
    { id: 'g1', type: 'grue', modele: 'tour', fleche: 40, point: [2600000, 1200000], rotation: 0, rotationFleche: 90, phase: pc.phaseActive },
    { id: 'g2', type: 'grue', modele: 'auto', fleche: 28, point: [2600060, 1200000], rotation: 0, rotationFleche: -45, phase: pc.phaseActive },
  ];
  projet.plansChantier = [pc];
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'grue.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const page2 = page.locator('dialog.page-chantier');
  await page2.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page2.locator('[data-action="vue3d"], button:has-text("3D")').first().click();
  await expect(page.locator('dialog.fenetre-vue3d[open] canvas').first()).toBeVisible();
  await page.waitForTimeout(2000);
  if (process.env.IMAGES_GRUE) await page.screenshot({ path: process.env.IMAGES_GRUE });
  expect(erreurs).toEqual([]);
});
