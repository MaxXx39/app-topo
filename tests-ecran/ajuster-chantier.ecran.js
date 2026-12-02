// 0.399.0 : Ajuster dans l'ordre d'AutoCAD (demande du 02.12) : d'abord la limite, Entrée, puis le morceau de ligne à enlever.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : Ajuster, la limite d\'abord, puis le morceau à enlever', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  // Ligne horizontale (à couper) puis ligne verticale (la limite), chacune finie par Entrée.
  for (const ligne of [[[350, 500], [850, 500]], [[600, 350], [600, 650]]]) {
    await pc.locator('[data-outil="ligne"]').first().click();
    for (const [x, y] of ligne) await cliquer(page, x, y);
    await page.keyboard.press('Enter');
  }
  const longueurs = async () => [...(await pc.locator('.elements-chantier').innerText()).matchAll(/([\d.]+) m\b/g)].map((m) => Number(m[1]));
  await expect.poll(async () => (await longueurs()).length).toBeGreaterThanOrEqual(2);
  const avant = await longueurs();
  await pc.locator('[data-outil="ajuster"]').first().click();
  await cliquer(page, 600, 420); // 1) la limite (ligne verticale)
  await page.keyboard.press('Enter');
  await cliquer(page, 780, 500); // 2) le morceau de droite de l'horizontale
  // L'horizontale (la plus longue) perd sa moitié de droite, coupée à la verticale (au milieu) : longueur ÷ 2.
  const plusLongue = Math.max(...avant);
  await expect.poll(async () => (await longueurs()).sort((a, b) => a - b)).toEqual([...avant.filter((l) => l !== plusLongue), Math.round(plusLongue * 5) / 10].sort((a, b) => a - b));
  expect(erreurs).toEqual([]);
});
