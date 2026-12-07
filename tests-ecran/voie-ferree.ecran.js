// 0.442.0 (demande n° 118) : ligne « Voie ferrée » de Plans de chantier : dessinée à l'axe, l'appli dessine ballast,
// traverses et rails en 2D et en 3D. Projet avec une voie de 60 m en courbe (deux segments).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { nouveauPlanChantier } from '../src/topo/plan-chantier.js';

test.use({ viewport: { width: 800, height: 1280 } });

function fichierProjet() {
  const projet = creerProjet('Voie ferrée');
  const pc = nouveauPlanChantier('Voie');
  pc.objets = [{ id: 'v1', type: 'ligne', style: 'rail', phase: pc.phaseActive, points: [[2600000, 1200000], [2600030, 1200000], [2600055, 1200015]] }];
  projet.plansChantier = [pc];
  return Buffer.from(ecrireFichierProjet(projet));
}

test('Plans de chantier : voie ferrée en 2D et en 3D', async ({ page }) => {
  test.setTimeout(90_000);
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'voie.topo.json', mimeType: 'application/json', buffer: fichierProjet() });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.waitForTimeout(800);
  await expect(pc.getByText('Voie ferrée (rails, traverses, ballast)', { exact: false }).first()).toBeVisible();
  if (process.env.IMAGES) await page.screenshot({ path: process.env.IMAGES.replace('.png', '-2d.png') });
  await pc.locator('[data-action="vue3d"], button:has-text("3D")').first().click();
  const toile = page.locator('dialog.fenetre-vue3d[open] canvas').first();
  await expect(toile).toBeVisible();
  await page.waitForTimeout(2000);
  if (process.env.IMAGES) await page.screenshot({ path: process.env.IMAGES });
  expect(erreurs).toEqual([]);
});
