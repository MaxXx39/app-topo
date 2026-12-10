// 0.503.0 (n° 178) : sur les tablettes, Réglages est une page en plein écran (on ne voit plus le plan) ;
// Topo Bureau garde le panneau de gauche à côté du plan.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

async function ouvrirReglages(page, appli, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('#bouton-mode').click();
  await expect(page.locator('.fenetre-reglages.en-page')).toBeVisible();
  return page.locator('.fenetre-reglages.en-page').boundingBox();
}

for (const [appli, w, h] of [['android', 600, 960], ['android', 800, 1280], ['tablette-windows', 1280, 800]]) {
  test(`Réglages en plein écran (${appli} ${w} × ${h})`, async ({ page }) => {
    const boite = await ouvrirReglages(page, appli, w, h);
    expect(boite.x).toBe(0);
    expect(boite.width).toBe(w);
    expect(boite.y + boite.height).toBe(h);
  });
}

test('Topo Bureau : Réglages reste un panneau à gauche du plan', async ({ page }) => {
  const boite = await ouvrirReglages(page, 'bureau', 1280, 800);
  expect(boite.width).toBeLessThan(700);
});
