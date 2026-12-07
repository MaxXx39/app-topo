// 0.429.0 (demande n° 99) : Mesure rapide : « + » du milieu d'un côté maintenu puis glissé = le côté devient un arc qui passe
// par le point lâché (accroché au point 4). 1 (0,0) → 3 (40,0) par 4 (20,10) : rayon 25 m, longueur de l'arc 46.365 m.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Mesure rapide : « + » maintenu puis glissé = arc', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'bureau' });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  const ecran = page.locator('#mesure-rapide');
  for (const x of [574, 1234]) await cliquer(page, x, 560);
  await expect(ecran).toContainText('Points (2)');
  await expect(ecran).toContainText('40.000');
  // « + » au milieu (904, 560) tenu, puis glissé sur le point 4.
  await page.mouse.move(904, 560, { steps: 2 });
  await page.mouse.down();
  await expect(page.getByText('Arc : glisse pour courber le côté')).toBeVisible();
  await page.mouse.move(905, 450, { steps: 5 });
  await page.mouse.move(906, 398, { steps: 5 });
  await expect(page.locator('.poignee-arc.prise')).toHaveCount(1);
  await page.mouse.up();
  await expect(ecran).toContainText('Points (2)');
  await expect(ecran).toContainText('1 → 2 (arc)');
  await expect(ecran).toContainText('46.365');
  await expect(page.locator('.poignee-arc')).toHaveCount(1);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/mesure-rapide-arc.png' });
  // Poignée ronde ramenée sur la droite : le côté redevient droit.
  await page.mouse.move(904, 395, { steps: 2 });
  await page.mouse.down();
  await page.mouse.move(904, 500, { steps: 5 });
  await page.mouse.move(904, 560, { steps: 5 });
  await page.mouse.up();
  await expect(ecran).not.toContainText('(arc)');
  await expect(ecran).toContainText('40.000');
  expect(erreurs).toEqual([]);
});

// 0.449.0 (n° 99, essai pas OK : « ajoute l'accroche objet pour le point d'arc ») : même avec l'accroche « Manuel », le point
// de passage de l'arc s'accroche tout seul à l'objet sous le doigt (ici le point 4 du projet, lâché un peu à côté).
test('Mesure rapide : le point d\'arc s\'accroche à l\'objet même en « Manuel »', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'bureau' });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  const ecran = page.locator('#mesure-rapide');
  for (const x of [574, 1234]) await cliquer(page, x, 560);
  await expect(ecran).toContainText('Points (2)');
  await page.evaluate(() => document.querySelector('[data-action="accroche-mesure"][data-valeur="manuel"]').click());
  await page.mouse.move(904, 560, { steps: 2 });
  await page.mouse.down();
  await expect(page.getByText('Arc : glisse pour courber le côté')).toBeVisible();
  await page.mouse.move(905, 450, { steps: 5 });
  await page.mouse.move(909, 403, { steps: 5 });
  await page.mouse.up();
  await expect(ecran).toContainText('1 → 2 (arc)');
  await expect(ecran).toContainText('46.365');
  expect(erreurs).toEqual([]);
});
