// 0.393.0 : Plans de chantier, étirer un rectangle par un côté (petite barre aux 3/4 du côté) : il reste d'équerre.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

/** Glisse la souris de a à b, en plusieurs pas (comme un vrai geste). */
async function glisser(page, [x1, y1], [x2, y2]) {
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 5 });
  await page.mouse.move(x2, y2, { steps: 5 });
  await page.mouse.up();
}

test('Plans de chantier : étirer un rectangle par un côté', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  // Rectangle de 300 × 200 px à l'écran (3 clics : un côté, puis la largeur) ; il reste choisi.
  await pc.locator('[data-outil="rectangle"]').first().click();
  await page.mouse.click(400, 400);
  await page.mouse.click(700, 400);
  await page.mouse.click(700, 600);
  const surface = async () => Number((await pc.locator('.liste-elements, [class*="element"]').filter({ hasText: 'm²' }).first().innerText()).match(/([\d.]+) m²/)[1]);
  const s0 = await surface();
  // Barre du côté droit (aux 3/4 du côté qui va de (700,400) à (700,600)) : 100 px vers la droite = 4/3 de la surface.
  await glisser(page, [700, 550], [800, 550]);
  const s1 = await surface();
  expect(s1 / s0).toBeCloseTo(4 / 3, 2);
  // Barre du haut : le côté va maintenant de (400,400) à (800,400), barre aux 3/4 = x 700 ; 100 px vers le haut = 2 × la surface du départ.
  await glisser(page, [700, 400], [700, 300]);
  const s2 = await surface();
  expect(s2 / s0).toBeCloseTo(2, 2);
  expect(erreurs).toEqual([]);
});
