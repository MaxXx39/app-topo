// 0.411.0 (demande n° 60) : Plans de chantier : pylône électrique, mât d'éclairage, mât CFF : posé depuis la bibliothèque,
// hauteur réglable dans le panneau (le nom et le texte « H … m » suivent).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : un pylône posé, sa hauteur changée', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-action="biblio"]').first().click();
  await pc.locator('[data-biblio="recherche"]').fill('mât');
  await expect(pc.locator('[data-entree="dyn:mat:eclairage"]')).toBeVisible();
  await expect(pc.locator('[data-entree="dyn:mat:cff"]')).toBeVisible();
  await pc.locator('[data-biblio="recherche"]').fill('pylône');
  await pc.locator('[data-entree="dyn:mat:pylone"]').click();
  await cliquer(page, 640, 450);
  // Panneau du bloc posé : genre et hauteur.
  const hauteur = pc.locator('input[data-prop="hauteur"]').first();
  await expect(hauteur).toBeVisible({ timeout: 10_000 });
  await expect(hauteur).toHaveValue('40');
  await hauteur.fill('60');
  await hauteur.press('Enter');
  await expect(pc.locator('select[data-prop="genre"]').first()).toHaveValue('pylone');
  await expect(pc.locator('input[data-prop="hauteur"]').first()).toHaveValue('60'); // gardée après le redessin du panneau
  await expect(pc.locator('.elements-chantier').getByText('Pylône électrique · H 60.0 m')).toBeVisible();
  // Autre genre : il repart de sa hauteur habituelle.
  await pc.locator('select[data-prop="genre"]').first().selectOption('cff');
  await expect(pc.locator('input[data-prop="hauteur"]').first()).toHaveValue('8');
  if (process.env.IMAGES) {
    // Les 3 genres côte à côte, en 3D (image pour vérifier le dessin).
    await pc.locator('select[data-prop="genre"]').first().selectOption('pylone');
    for (const [genre, x] of [['eclairage', 520], ['cff', 760]]) {
      await pc.locator('[data-biblio="recherche"]').fill('');
      await pc.locator(`[data-entree="dyn:mat:${genre}"]`).click();
      await cliquer(page, x, 450);
    }
    await page.keyboard.press('Escape');
    await page.screenshot({ path: 'tests-ecran/tmp/mat-chantier.png' });
    await pc.locator('[data-action="vue3d"], button:has-text("3D")').first().click();
    await page.waitForTimeout(4000);
    await page.screenshot({ path: 'tests-ecran/tmp/mat-chantier-3d.png' });
  }
  expect(erreurs).toEqual([]);
});
