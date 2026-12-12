// 0.541.0 (n° 204) : clavier de Topo en page complète : cases du formulaire en boutons, « Suivant ▶ », touche d'action.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`${appli} : Taper un point au clavier en page complète, « Ajouter » ajoute le point`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const erreurs = await ouvrirTopo(page, { appli, mode: 'expert', clavier: true });
    await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
    await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
    await page.locator('.tuile-appli[data-appli="implanter"]').click();
    await page.locator('[data-action="ouvrirFormulairePoint"]').first().click();
    const clavier = page.locator('.clavier-topo-plein');
    await expect(clavier).toBeVisible();
    // Le clavier couvre tout l'écran.
    const r = await clavier.boundingBox();
    expect(r.y).toBeLessThanOrEqual(1);
    expect(r.height).toBeGreaterThanOrEqual(h - 2);
    // 0.542.0 : les touches prennent toute la largeur, aussi en paysage.
    expect((await clavier.locator('.clavier-topo-touches').boundingBox()).width).toBeGreaterThan(w * 0.9);
    await expect(clavier.locator('.clavier-topo-contexte')).toHaveText('Taper un point');
    await expect(clavier.locator('.clavier-topo-case')).toHaveCount(4);
    for (const t of '2500012') await clavier.locator(`[data-touche="${t}"]`).click();
    await clavier.locator('[data-touche="suivant"]').click();
    await expect(clavier.locator('.clavier-topo-case.actif')).toContainText('Nord');
    await expect(clavier.locator('.clavier-topo-case', { hasText: 'Est' })).toContainText('2500012');
    for (const t of '1117045') await clavier.locator(`[data-touche="${t}"]`).click();
    // Retour au nom par son bouton : ce qui est tapé est gardé.
    await clavier.locator('.clavier-topo-case', { hasText: 'Nom' }).click();
    await expect(clavier.locator('.clavier-topo-case', { hasText: 'Nord' })).toContainText('1117045');
    await expect(clavier.locator('.clavier-topo-touche.ok')).toHaveText('Ajouter');
    await clavier.locator('.clavier-topo-touche.ok').click();
    await expect(page.locator('.clavier-topo')).toHaveCount(0);
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await expect(page.getByText('E 2500012.000 · N 1117045.000').filter({ visible: true }).first()).toBeVisible();
    expect(erreurs).toEqual([]);
  });
}
