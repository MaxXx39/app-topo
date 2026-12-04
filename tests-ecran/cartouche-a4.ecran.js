// 0.409.0 (demande n° 44) : cartouche à la taille A4 sur un A1, au choix (Plans de chantier).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : cartouche taille A4 sur un A1', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-outil="ligne"]').first().click();
  for (const [x, y] of [[400, 400], [600, 400]]) await cliquer(page, x, y);
  await page.keyboard.press('Enter');
  await pc.locator('[data-ecran="feuille"]').click();
  await pc.locator('select[data-feuille="format"]').selectOption('a1');
  await pc.locator('[data-action="popup-feuille"][data-popup="cartouche"]').click();
  const caseA4 = pc.locator('input[data-feuille-case="cartoucheA4"]');
  await expect(caseA4).not.toBeChecked();
  if (process.env.IMAGES) await page.screenshot({ path: `${process.env.IMAGES}/a1-normal.png` });
  await caseA4.check();
  await expect(pc.locator('input[data-feuille-case="cartoucheA4"]')).toBeChecked();
  if (process.env.IMAGES) await page.screenshot({ path: `${process.env.IMAGES}/a1-a4.png` });
  expect(erreurs).toEqual([]);
});
