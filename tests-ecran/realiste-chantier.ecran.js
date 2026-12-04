// 0.417.0 (demandes du 04.12) : Plans de chantier : onglet « 3D » d'un bloc (benne levée, bras déplié) et, dans la
// fenêtre 3D, le choix « Modèles du chantier : Simples (rapide) / Réalistes » (les modèles d'avant restent).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : onglet 3D d\'un camion benne et d\'une pelle, modèles simples puis réalistes', async ({ page }) => {
  test.setTimeout(240_000);
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-action="biblio"]').first().click();
  // Camion benne : onglet « 3D » avec la case « Benne levée ».
  await pc.locator('[data-biblio="recherche"]').fill('camion benne');
  await pc.locator('[data-entree="base:Camion Benne Vide"]').click();
  await cliquer(page, 520, 420);
  await pc.locator('[data-onglet-bandeau="3D"]').click();
  const benne = pc.locator('input[data-prop-case="benneLevee"]');
  await expect(benne).toBeVisible();
  await expect(benne).not.toBeChecked();
  await benne.check();
  await expect(pc.locator('input[data-prop-case="benneLevee"]')).toBeChecked(); // gardée après le redessin du panneau
  // Pelle : case « Bras déplié ».
  await pc.locator('[data-biblio="recherche"]').fill('pelle chenille 20');
  await pc.locator('[data-entree="base:Pelle Chenille 20T"]').click();
  await cliquer(page, 760, 420);
  await pc.locator('[data-onglet-bandeau="3D"]').click();
  await pc.locator('input[data-prop-case="brasDeplie"]').check();
  await expect(pc.locator('input[data-prop-case="brasDeplie"]')).toBeChecked();
  await page.keyboard.press('Escape');
  // Fenêtre 3D : le choix des modèles est dans « Affichage » ; les deux se dessinent sans erreur.
  await pc.locator('[data-action="vue3d"], button:has-text("3D")').first().click();
  const f3d = page.locator('.fenetre-vue3d').first();
  await f3d.locator('[data-onglet="affichage"]').click();
  const modeles = f3d.locator('select[data-champ="modeles"]');
  await expect(modeles).toBeVisible();
  await modeles.selectOption('simple');
  await page.waitForTimeout(1500);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/realiste-simple.png' });
  await f3d.locator('select[data-champ="modeles"]').selectOption('realiste');
  await page.waitForTimeout(process.env.IMAGES ? 20_000 : 6000);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/realiste-realiste.png' });
  await expect(f3d.locator('select[data-champ="modeles"]')).toHaveValue('realiste');
  expect(erreurs).toEqual([]);
});
