// 0.521.0 (n° 184, essai du 11.12) : menu : nom du projet sur 2 lignes (pas coupé), plus de bouton carte (rangé dans
// « Ouvrir projet »), et sur tablette Windows le menu va jusqu'au plan (plus de bande grise).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const NOM = '10 199-2 - APEC Réseaux secs';
for (const [appli, w, h] of [['tablette-windows', 1280, 800], ['android', 600, 960], ['android', 800, 1280]]) {
  test(`menu ${appli} ${w} × ${h} : nom entier, carte dans Ouvrir projet`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await ouvrirTopo(page, { appli, mode: 'base' });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet(NOM))) });
    const titre = page.locator('.cadre-projet-applis .texte-bandeau-projet b');
    await expect(titre).toHaveText(NOM);
    // Le nom tient en entier (sur 1 ou 2 lignes) : rien n'est coupé.
    expect(await titre.evaluate((e) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1)).toBe(true);
    await expect(page.locator('.cadre-projet-applis .bouton-carte-projets')).toHaveCount(0);
    if (appli === 'tablette-windows') {
      // Le menu va jusqu'au plan : moins de 8 px entre les deux.
      const menu = await page.locator('.page-applis').boundingBox();
      const plan = await page.locator('.panneau-plan').boundingBox();
      expect(plan.x - (menu.x + menu.width)).toBeLessThan(8);
      expect(plan.x - (menu.x + menu.width)).toBeGreaterThanOrEqual(0);
    }
    if (process.env.CAPTURE) await page.screenshot({ path: `${process.env.CAPTURE}/m-${appli}-${w}.png` });
    // La carte des projets est dans « Ouvrir projet ».
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('.actions-page-projets [data-action="carte-projets"]').click();
    await expect(page.getByRole('heading', { name: 'Carte des projets' })).toBeVisible();
    if (process.env.CAPTURE) await page.screenshot({ path: `${process.env.CAPTURE}/m-${appli}-${w}-carte.png` });
  });
}
