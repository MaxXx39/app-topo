// 0.422.0 (demande n° 98) : Plans de chantier : les blocs choisis le 03.12 ont le nouveau 2D (tiré du modèle 3D) :
// pelle 20 t (tourelle qui tourne toujours), camion benne, conteneur de base vie (avec son texte), benne de tri.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : nouveaux 2D posés depuis la bibliothèque', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-action="biblio"]').first().click();
  for (const [cle, x] of [['base:Pelle Chenille 20T', 520], ['base:Camion Benne Vide', 600], ['base:Base Vie Bureau', 700], ['base:Benne de tri – bois', 800]]) {
    await pc.locator('[data-biblio="recherche"]').fill('');
    await pc.locator(`[data-entree="${cle}"]`).click();
    await cliquer(page, x, 450);
  }
  await page.keyboard.press('Escape');
  await expect(pc.locator('.elements-chantier')).toContainText('Pelle');
  await expect(pc.locator('.elements-chantier')).toContainText('Base Vie Bureau');
  // La tourelle de la pelle tourne toujours (ses primitives sont à la fin du nouveau 2D).
  await pc.locator('.elements-chantier').getByText('Pelle Chenille 20T').click();
  const tourelle = pc.locator('input[data-prop="tourelle"]').first();
  await expect(tourelle).toBeVisible();
  await tourelle.fill('60');
  await tourelle.press('Enter');
  await expect(pc.locator('input[data-prop="tourelle"]').first()).toHaveValue('60');
  if (process.env.IMAGES) {
    for (let i = 0; i < 4; i++) { await page.mouse.move(660, 450); await page.mouse.wheel(0, -300); await page.waitForTimeout(150); }
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${process.env.IMAGES}/nouveaux-2d.png` });
  }
  expect(erreurs).toEqual([]);
});
