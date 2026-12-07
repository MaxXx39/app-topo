// 0.415.0 (demande n° 70) : Mesure rapide sur PC : croix de visée et point accroché avant le clic ; poignées comme les
// dessins (glisser un point, « + » au milieu d'un côté pour en ajouter un).
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Mesure rapide : visée à la souris, glisser un point, ＋ au milieu', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'bureau' });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  // Souris près du point 1 (plan recadré : 20 m = 330 px) : croix de visée et « 1 » montré avant le clic.
  await page.mouse.move(582, 566, { steps: 3 });
  await expect(page.locator('.plan-cadre.plan-visee')).toHaveCount(1);
  await expect(page.locator('.marque-survol text')).toHaveText('1');
  for (const x of [574, 904, 1234]) await cliquer(page, x, 560);
  const ecran = page.locator('#mesure-rapide');
  await expect(ecran).toContainText('Points (3)');
  // Le point 2 glissé près du point 4 : il prend le point 4.
  await page.mouse.move(904, 560, { steps: 3 });
  await page.mouse.down();
  await page.mouse.move(905, 450, { steps: 5 });
  await page.mouse.move(906, 398, { steps: 5 });
  await expect(page.locator('.marque-survol text')).toHaveText('4');
  await page.mouse.up();
  await expect(ecran.locator('tr', { hasText: '2500020.000' })).toContainText('1117010.000');
  // « + » au milieu du côté 1 → 4 : un point de plus, au milieu.
  await cliquer(page, 739, 478);
  await expect(ecran).toContainText('Points (4)');
  await expect(ecran.locator('tr', { hasText: '2500010.000' })).toContainText('1117005.000');
  expect(erreurs).toEqual([]);
});

// 0.416.0 (demande n° 77) : Enreg. une mesure (« Mesure 1 »), la renommer, la reprendre, la voir dans Exporter.
// 0.435.0 (n° 103) : « Enreg. » est dans la bande du bas ; une nouvelle mesure demande son nom et sa couleur.
test('Mesure rapide : Enreg., renommer, modifier, Exporter', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'bureau' });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  const ecran = page.locator('#mesure-rapide');
  for (const x of [574, 904]) await cliquer(page, x, 560);
  const enreg = page.locator('.bouton-bande-mesure.enreg-mesure');
  await enreg.click();
  const fenetre = page.locator('dialog[open]');
  await expect(fenetre).toContainText('Enregistrer la mesure');
  await expect(fenetre.locator('input[data-champ="texte"]')).toHaveValue('Mesure 1');
  await fenetre.locator('[data-couleur="#16a34a"]').click();
  await fenetre.locator('[data-cle="ok"]').click();
  await expect(ecran.locator('.titre-mesure-enregistree')).toContainText('Mesure 1');
  await expect(ecran.locator('.pastille-mesure')).toHaveAttribute('style', /22, 163, 74|#16a34a/);
  await expect(ecran).toContainText('Touche un point');
  await expect(page.locator('g.mesure-enregistree')).toHaveCount(1);
  // Renommer « Bord », puis la reprendre et lui ajouter le point 3.
  await ecran.locator('[data-action="ouvrir-mesure-enregistree"]').click();
  const nom = ecran.locator('[data-champ="nom-mesure-enregistree"]');
  await nom.fill('Bord');
  await nom.press('Tab');
  await expect(ecran.locator('.titre-mesure-enregistree strong')).toHaveText('Bord');
  await ecran.locator('[data-action="modifier-mesure-enregistree"]').click();
  await expect(ecran).toContainText('Points (2)');
  await cliquer(page, 1234, 560);
  await expect(enreg.locator('small')).toHaveText('Bord');
  await enreg.click();
  // Mesure reprise : pas de fenêtre, nom et couleur gardés.
  await expect(ecran.locator('.titre-mesure-enregistree')).toContainText('3 pts');
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  await expect(ecran.locator('.titre-mesure-enregistree strong')).toHaveText('Bord');
  // Fenêtre Exporter (bouton Export de la bande, avec un nouveau point) : « Bord » est dans Mesures rapides.
  await cliquer(page, 574, 560);
  await page.locator('.bouton-bande-mesure.export').click();
  await expect(page.locator('dialog[open]').first()).toContainText('Bord');
  expect(erreurs).toEqual([]);
});
