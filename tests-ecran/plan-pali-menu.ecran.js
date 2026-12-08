// 0.458.0 (demande n° 132) : le plan pâli autour du travail (Implanter) redevient normal sur la page Applications.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 1280, height: 800 } });
test('Plan pâli d\'Implanter : normal sur la page Applications', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  // Simule l'état « pâli autour du travail » (comme dans Implanter) avec la page Applications ouverte.
  await page.evaluate(() => {
    document.querySelector('.plan-cadre').classList.add('plan-palir');
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'pale essai-pale');
    document.querySelector('svg.plan').append(g);
  });
  const opacite = () => page.evaluate(() => [getComputedStyle(document.querySelector('.plan-dxf-canvas') ?? document.body).opacity, getComputedStyle(document.querySelector('.essai-pale')).opacity]);
  await expect(page.locator('body.page-applis-ouverte')).toHaveCount(1);
  expect(await opacite()).toEqual(['1', '1']);
  // Hors de la page Applications : pâli comme avant.
  await page.evaluate(() => document.body.classList.remove('page-applis-ouverte'));
  expect((await opacite())[1]).toBe('0.5');
  expect(erreurs).toEqual([]);
});
