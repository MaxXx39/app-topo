// 0.431.0 (demande n° 101) : Plans de chantier : chaque grue a un 2e bloc « nouveau dessin » (pied tiré de la 3D) ;
// la flèche reste réglable comme avant.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : grue « nouveau dessin » posée, flèche réglable', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-action="biblio"]').first().click();
  await pc.locator('[data-biblio="recherche"]').fill('nouveau dessin');
  for (const cle of ['grue:tour:nouveau', 'grue:auto:nouveau', 'grue:fiche:liebherr-172-ecb:nouveau', 'grue:fiche:condecta-euro-4513:nouveau', 'grue:fiche:liebherr-81k1:nouveau']) {
    await expect(pc.locator(`[data-entree="${cle}"]`)).toBeVisible();
  }
  if (process.env.IMAGES) await pc.locator('.liste-biblio, [data-zone="liste-biblio"]').first().screenshot({ path: 'tests-ecran/tmp/grues-biblio.png' }).catch(() => {});
  await pc.locator('[data-entree="grue:fiche:liebherr-172-ecb:nouveau"]').click();
  await expect(pc.locator('[data-entree="grue:fiche:liebherr-172-ecb:nouveau"]')).toHaveClass(/actif/);
  await cliquer(page, 640, 450);
  await pc.getByRole('tab', { name: 'Flèche et charge' }).click();
  const fleche = pc.locator('select[data-prop="fleche"]').first();
  await expect(fleche).toBeVisible({ timeout: 10_000 });
  await fleche.selectOption({ index: 0 });
  await expect(pc.locator('.elements-chantier')).toContainText('Grue');
  if (process.env.IMAGES) {
    await page.keyboard.press('Escape');
    await pc.locator('[data-biblio="recherche"]').fill('172');
    await pc.locator('[data-entree="grue:fiche:liebherr-172-ecb"]').click();
    await cliquer(page, 900, 450);
    await page.keyboard.press('Escape');
    await page.screenshot({ path: 'tests-ecran/tmp/grue-nouveau-2d.png' });
  }
  expect(erreurs).toEqual([]);
});
