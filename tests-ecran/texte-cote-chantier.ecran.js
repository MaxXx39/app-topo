// 0.454.0 (demande n° 129, maquettes A + A) : Plans de chantier : les réglages de chaque ligne d'un texte sont dans une fenêtre
// « Lignes du texte » (aperçu + une rangée par ligne) ; le style de cote se choisit avec des tuiles en images.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

async function nouveauPlan(page) {
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  return pc;
}

test('Plans de chantier : fenêtre « Lignes du texte »', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  const pc = await nouveauPlan(page);
  await pc.locator('[data-outil="texte"]').first().click();
  await cliquer(page, 600, 450);
  await page.keyboard.type('ZONE');
  await page.keyboard.press('Enter');
  const bandeau = pc.locator('.ruban-element');
  const zoneTexte = bandeau.locator('textarea[data-prop="texte"]');
  await expect(zoneTexte).toBeVisible();
  await zoneTexte.fill('ZONE DE STOCKAGE\nTerre végétale');
  await zoneTexte.dispatchEvent('change');
  // Plus de « Par ligne » dans le bandeau : un bouton qui ouvre la fenêtre.
  await expect(bandeau.locator('.styles-lignes')).toHaveCount(0);
  const bouton = bandeau.locator('[data-action="lignes-texte"]');
  await expect(bouton).toContainText('Lignes du texte (2)');
  await bouton.click();
  const fenetre = pc.locator('dialog.fenetre-lignes-texte[open]');
  await expect(fenetre).toBeVisible();
  await expect(fenetre.locator('.nom-ligne-texte')).toHaveText([/ZONE DE STOCKAGE/, /Terre végétale/]);
  // Gras sur la 1re ligne : l'aperçu le montre.
  await fenetre.locator('[data-style-ligne="0"][data-s="g"]').click();
  await expect(pc.locator('dialog.fenetre-lignes-texte .apercu-lignes-texte div').first()).toHaveCSS('font-weight', '800');
  await expect(pc.locator('dialog.fenetre-lignes-texte [data-style-ligne="0"][data-s="g"]')).toHaveClass(/actif/);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/lignes-texte.png' });
  await pc.locator('dialog.fenetre-lignes-texte [data-action="lignes-texte-fermer"]').last().click();
  await expect(pc.locator('dialog.fenetre-lignes-texte[open]')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

test('Plans de chantier : style de cote en tuiles (place, cadre, bouts)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  const pc = await nouveauPlan(page);
  await pc.locator('[data-outil="cotation"]').first().click();
  const bandeau = pc.locator('.ruban-element');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/cote-outil.png' });
  // Outil : « Ligne coupée » grise le choix du cadre.
  await bandeau.locator('[data-cote-place="coupee"][data-cible="reglage"]').click();
  await expect(bandeau.locator('[data-cote-place="coupee"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(bandeau.locator('[data-cote-cadre="carre"]')).toHaveAttribute('aria-disabled', 'true');
  await bandeau.locator('[data-cote-place="dessous"]').click();
  await bandeau.locator('[data-cote-bout="point"]').click();
  await expect(bandeau.locator('[data-cote-bout="point"]')).toHaveAttribute('aria-pressed', 'true');
  // Une cote dessinée (A, B, puis la distance) prend ces réglages ; puis on change son cadre.
  await cliquer(page, 450, 500);
  await cliquer(page, 750, 500);
  await cliquer(page, 600, 450);
  await expect(bandeau.locator('[data-cote-place="dessous"][data-cible="prop"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(bandeau.locator('[data-cote-bout="point"][data-cible="prop"]')).toHaveAttribute('aria-pressed', 'true');
  await bandeau.locator('[data-cote-cadre="carre"][data-cible="prop"]').click();
  await expect(bandeau.locator('[data-cote-cadre="carre"][data-cible="prop"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(bandeau.locator('[data-prop="decalage"]')).toBeVisible();
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/style-cote.png' });
  expect(erreurs).toEqual([]);
});
