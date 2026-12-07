// 0.435.0 (demande n° 106) : Matériel aussi dans Topo Android (tablette en portrait) et sur téléphone, en Expert.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

for (const [nom, taille] of [['tablette portrait', { width: 800, height: 1280 }], ['téléphone', { width: 390, height: 844 }]]) {
  test(`Matériel dans Topo Android (${nom})`, async ({ page }) => {
    await page.setViewportSize(taille);
    const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
    await page.locator('.tuile-appli[data-appli="materiel"]').click();
    const materiel = page.locator('dialog.page-materiel[open]');
    await expect(materiel).toBeVisible();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `test-results/materiel-android-${taille.width}.png` });
    // Rien ne dépasse à droite (pas de défilement de côté).
    const deborde = await materiel.evaluate((d) => d.scrollWidth > d.clientWidth + 1);
    expect(deborde).toBe(false);
    // Onglets Parc et Chantiers : rien ne dépasse non plus.
    for (const onglet of ['Parc', 'Chantiers']) {
      await materiel.locator(`[data-partie="${onglet === 'Parc' ? 'parc' : 'chantiers'}"]`).click();
      await page.waitForTimeout(300);
      await page.screenshot({ path: `test-results/materiel-android-${taille.width}-${onglet}.png` });
      expect(await materiel.evaluate((d) => d.scrollWidth > d.clientWidth + 1)).toBe(false);
    }
    expect(erreurs).toEqual([]);
  });
}
