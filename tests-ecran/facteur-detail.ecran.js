// 0.409.0 (demande n° 58) : taille des textes d'un cadre de détail (Textes ×, tapé ou ▲ ▼).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : multiplicateur des textes d\'un détail', async ({ page }) => {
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
  await pc.locator('[data-action="feuille-detail-nouveau"]').click();
  const toile = pc.locator('canvas').first();
  const b = await toile.boundingBox();
  await page.mouse.click(b.x + b.width * 0.4, b.y + b.height * 0.4);
  const champ = pc.locator('input[data-detail="facteurTexte"]');
  await expect(champ).toHaveValue('1');
  await pc.locator('[data-detail-facteur="1"]').click();
  await expect(pc.locator('input[data-detail="facteurTexte"]')).toHaveValue('1,25');
  await pc.locator('input[data-detail="facteurTexte"]').fill('x2');
  await pc.locator('input[data-detail="facteurTexte"]').press('Enter');
  await expect(pc.locator('input[data-detail="facteurTexte"]')).toHaveValue('2');
  await pc.locator('[data-detail-facteur="-1"]').click();
  await expect(pc.locator('input[data-detail="facteurTexte"]')).toHaveValue('1,75');
  if (process.env.IMAGES) await page.screenshot({ path: `${process.env.IMAGES}/facteur.png` });
  expect(erreurs).toEqual([]);
});
