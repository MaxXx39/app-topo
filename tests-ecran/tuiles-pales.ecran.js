// 0.457.0 (demande n° 132) : les tuiles des applications ne restent jamais pâles : un appui long dont la tuile a été
// redessinée pendant l'appui (récepteur, contrôle…) se termine quand même au lâcher du doigt.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 1280, height: 800 } });
test('Applications : le mode « déplacer » ne reste pas bloqué (tuiles pâles)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  const tuile = page.locator('.tuile-appli[data-appli="calculatrice"], .tuile-appli').first();
  const b = await tuile.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height - 10);
  await page.mouse.down();
  await expect(page.locator('.page-applis.deplacement')).toHaveCount(1, { timeout: 3000 });
  // La tuile touchée est remplacée (page redessinée) : le lâcher n'arrive qu'à la fenêtre.
  await page.evaluate(() => {
    document.querySelector('.tuile-appli.en-deplacement')?.remove();
    window.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
  });
  await expect(page.locator('.page-applis.deplacement')).toHaveCount(0);
  await page.mouse.up();
  // Le menu « Masquer / Déplacer » de l'appui long peut s'ouvrir : on le ferme.
  const fermer = page.getByRole('button', { name: 'Fermer', exact: true });
  if (await fermer.isVisible().catch(() => false)) await fermer.click();
  const opacite = await page.evaluate(() => getComputedStyle(document.querySelector('.tuile-appli')).opacity);
  expect(opacite).toBe('1');
  expect(erreurs).toEqual([]);
});
