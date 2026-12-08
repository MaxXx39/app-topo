// 0.463.0 (n° 137) : Plans de chantier : en courbant un côté en arc (garder le doigt sur le milieu, puis glisser),
// le point s'accroche (ici sur un sommet) : on voit l'accroche avant de lâcher, et l'arc passe exactement par elle.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

/** Appuie sur le milieu du côté, attend (le côté se courbe au lieu d'ajouter un point), puis glisse jusqu'à b. */
async function courber(page, [x1, y1], [x2, y2]) {
  await page.mouse.move(x1, y1);
  await page.waitForTimeout(150);
  await page.mouse.down();
  await page.waitForTimeout(300);
  await page.mouse.move(x1 + 4, y1 - 4, { steps: 2 });
  await page.waitForTimeout(100);
  await page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, { steps: 5 });
  await page.mouse.move(x2, y2, { steps: 5 });
  await page.waitForTimeout(100);
  await page.mouse.up();
}

test('Plans de chantier : un arc glissé s\'accroche sur un sommet', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  // Deux côtés droits de même longueur, chacun avec un petit trait dont le bout est 150 px au-dessus de son milieu.
  for (const ligne of [[[400, 500], [800, 500]], [[520, 350], [600, 350]], [[400, 780], [800, 780]], [[520, 630], [600, 630]]]) {
    await pc.locator('[data-outil="ligne"]').first().click();
    for (const [x, y] of ligne) await cliquer(page, x, y);
    await page.keyboard.press('Enter');
  }
  const longueurs = async () => [...(await pc.locator('.elements-chantier').innerText()).matchAll(/([\d.]+) m\b/g)].map((m) => Number(m[1]));
  await expect.poll(async () => (await longueurs()).length).toBeGreaterThanOrEqual(4);
  const droit = Math.max(...(await longueurs()));
  // On lâche 6 px à côté du sommet visé, une fois de chaque côté : sans accroche, les deux arcs seraient différents.
  await pc.locator('[data-outil="choisir"]').first().click();
  await cliquer(page, 450, 500);
  await courber(page, [600, 500], [606, 356]);
  await cliquer(page, 450, 780);
  await courber(page, [600, 780], [594, 624]);
  await expect.poll(async () => (await longueurs()).filter((l) => l > droit).length).toBe(2);
  const arcs = (await longueurs()).filter((l) => l > droit);
  expect(arcs[0]).toBe(arcs[1]);
  expect(erreurs).toEqual([]);
});
