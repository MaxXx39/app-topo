// 0.402.0 (demande n° 38) : Copier avec point de base, comme AutoCAD : les éléments, Entrée, le point de base, puis
// autant d'endroits que de copies ; Échap pour finir. Mode Intermédiaire (l'appli elle-même est en Expert).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : Copier avec point de base, plusieurs copies', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-outil="ligne"]').first().click();
  for (const [x, y] of [[400, 400], [600, 400]]) await cliquer(page, x, y);
  await page.keyboard.press('Enter');
  const longueurs = async () => [...(await pc.locator('.elements-chantier').innerText()).matchAll(/([\d.]+) m\b/g)].map((m) => Number(m[1]));
  await expect.poll(async () => (await longueurs()).length).toBe(1);
  const [l] = await longueurs();
  await pc.locator('[data-outil="copier"]').first().click();
  // La ligne qu'on vient de dessiner est choisie : on passe tout de suite au point de base ; Échap = choisir autre chose.
  await expect(pc.locator('[data-zone="consigne"]')).toContainText('point de base');
  await page.keyboard.press('Escape');
  await expect(pc.locator('[data-zone="consigne"]')).toContainText('éléments à copier');
  await cliquer(page, 500, 400); // 1) la ligne
  await expect(pc.locator('[data-zone="consigne"]')).toContainText('1 choisi');
  await page.keyboard.press('Enter');
  await expect(pc.locator('[data-zone="consigne"]')).toContainText('point de base');
  await cliquer(page, 400, 400); // 2) le point de base
  await cliquer(page, 400, 550); // 3) deux copies
  await cliquer(page, 400, 700);
  await expect.poll(longueurs).toEqual([l, l, l]);
  await page.keyboard.press('Escape');
  await expect(pc.locator('[data-zone="consigne"]')).toContainText('éléments à copier');
  expect(erreurs).toEqual([]);
});
