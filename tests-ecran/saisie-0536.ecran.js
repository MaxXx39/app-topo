// 0.536.0 (n° 201, lot 2 « saisie ») : nature vide à choisir après un changement de type (R5), natures de la borne
// hydrante, gaine du fourreau en liste et en rouge (R17 / R37), clavier de Topo : vrai clavier gardé, valeur en grand,
// fond flouté (R4), « ↶ Retirer » (R33).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, rangerClavier } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

async function ouvrirLeve(page, appli, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await ouvrirTopo(page, { appli, mode: 'expert', clavier: appli === 'tablette-windows' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await rangerClavier(page);
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.waitForTimeout(400);
}
const type = async (page, nom) => {
  await page.locator('.case-type-bandeau').first().click();
  await page.locator('dialog.fenetre-type-leve[open] button', { hasText: nom }).first().click();
  await expect(page.locator('dialog.fenetre-type-leve[open]')).toHaveCount(0);
};

for (const [appli, w, h] of [['android', 600, 960], ['tablette-windows', 1280, 800]]) {
  test(`${appli} : nature à choisir, borne hydrante, gaine du fourreau`, async ({ page }) => {
    await ouvrirLeve(page, appli, w, h);
    await type(page, 'Chambre');
    const nature = page.locator('.bouton-nature-a5:visible').first();
    await expect(nature).toHaveClass(/manque/);
    await expect(nature).toContainText('À choisir');
    await nature.click();
    await page.locator('.choix-natures-a5 button', { hasText: /^EU$/ }).click();
    await expect(page.locator('.bouton-nature-a5:visible').first()).not.toHaveClass(/manque/);
    // Autre type : la nature revient vide ; la borne hydrante ne propose que ESP et Autre.
    await type(page, 'Borne Hydrante');
    await expect(page.locator('.bouton-nature-a5:visible').first()).toHaveClass(/manque/);
    await page.locator('.bouton-nature-a5:visible').first().click();
    await expect(page.locator('.choix-natures-a5 button')).toHaveText(['ESP', 'Autre']);
    await page.locator('.choix-natures-a5 button', { hasText: 'ESP' }).click();
    // Fourreau : gaine en liste (80/92…), rouge tant qu'elle manque.
    await type(page, 'Fourreau');
    const gaine = page.locator('.bandeau-2 select[data-chantier="gaine"]');
    await expect(gaine.locator('option')).toContainText(['—', '80/92', '100/112', '120/132', '148/163', '195/214', 'Autre…']);
    await expect(gaine.locator('xpath=..')).toHaveClass(/manque/);
    await gaine.selectOption('100/112');
    await expect(page.locator('.bandeau-2 select[data-chantier="gaine"]').locator('xpath=..')).not.toHaveClass(/manque/);
    await page.screenshot({ path: `tests-ecran/tmp/0536-${appli}-fourreau.png` });
  });
}

test('Topo Tablette Windows : clavier de Topo, vrai clavier gardé, valeur en grand, fond flouté', async ({ page }) => {
  await ouvrirLeve(page, 'tablette-windows', 1280, 800);
  await type(page, 'Chambre');
  const prof = page.locator('.bandeau-2 [data-chantier="profondeur"]');
  if (!(await prof.count())) await page.locator('.bandeau-2 .bascule-bandeau2 button').first().click();
  await prof.click();
  await expect(page.locator('.clavier-topo')).toBeVisible();
  await page.keyboard.type('2.35'); // vrai clavier
  await expect(page.locator('.clavier-topo-valeur')).toHaveText('2.35');
  const taille = await page.locator('.clavier-topo-valeur').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(taille).toBeGreaterThan(36);
  await page.screenshot({ path: 'tests-ecran/tmp/0536-clavier.png' });
  await page.locator('.clavier-topo [data-touche="ok"]').click();
  await expect(page.locator('.bandeau-2 [data-chantier="profondeur"]')).toHaveValue('2.35');
});
