// 0.502.0 (n° 175, maquette A) : Implanter : le bouton du type (bande du bas) prend la couleur et le logo du type,
// et le plan un cadre de la même couleur.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const COULEURS = { point: 'rgb(234, 88, 12)', ligne: 'rgb(37, 99, 235)', surface: 'rgb(22, 163, 74)', altitude: 'rgb(124, 58, 237)' };

async function ouvrirImplanter(page, appli, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'base' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.waitForTimeout(400);
}

for (const [appli, w, h] of [['android', 600, 960], ['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`Implanter (${appli} ${w} × ${h}) : bouton du type coloré avec logo, cadre du plan de la même couleur`, async ({ page }) => {
    await ouvrirImplanter(page, appli, w, h);
    const bouton = page.locator('.partie-sous.type-colore');
    for (const [cle, titre] of [['point', 'Point'], ['ligne', 'Ligne'], ['surface', 'Surface'], ['altitude', 'Altitude']]) {
      await page.locator('.partie-sous').click();
      await page.locator(`.choix-sous-appli button[data-cle="${cle}"]`).click();
      await expect(bouton).toContainText(titre);
      await expect(bouton).toHaveCSS('background-color', COULEURS[cle]);
      await expect(bouton.locator('svg').first()).toBeVisible();
      await expect(page.locator('body')).toHaveAttribute('data-type-implanter', cle);
      const boite = await bouton.boundingBox();
      expect(boite.x).toBeGreaterThanOrEqual(0);
      expect(boite.x + boite.width).toBeLessThanOrEqual(w + 1);
    }
  });
}

test('Hors d\'Implanter, plus de cadre de couleur', async ({ page }) => {
  await ouvrirImplanter(page, 'android', 800, 1280);
  await expect(page.locator('body')).toHaveAttribute('data-type-implanter', /.+/);
  await page.locator('.bande-appli [data-nav="appli"]').first().click();
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await expect(page.locator('body')).not.toHaveAttribute('data-type-implanter', /.+/);
});
