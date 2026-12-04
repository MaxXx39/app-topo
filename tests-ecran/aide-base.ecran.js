// 0.411.0 (demande n° 46) : en mode Base, les bulles d'aide montrent les textes courts validés (V19 à V29).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

for (const [mode, attendu] of [['base', /^Touche une tuile pour ouvrir l'application\. ★ = favori\./], ['expert', /./]]) {
  test(`Bulle « Applications » en mode ${mode}`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('topo-aide', 'oui')); // aide activée (ronds « ? » visibles)
    const erreurs = await ouvrirTopo(page, { appli: 'android', mode });
    await page.locator('.rond-aide[data-aide="applications"]').first().click();
    const bulle = page.locator('.bulle-aide');
    await expect(bulle).toBeVisible();
    const texte = await bulle.textContent();
    expect(texte).toMatch(attendu);
    if (mode === 'expert') expect(texte).not.toMatch(/^Touche une tuile pour ouvrir l'application\. ★ = favori\. L'épingle/);
    expect(erreurs).toEqual([]);
  });
}
