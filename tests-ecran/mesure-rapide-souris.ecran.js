// 0.484.0 (n° 156, réponse A « souris seulement ») : à la souris, Mesure rapide a les accroches et l'Ortho de Plans de chantier ;
// sur tablette, rien ne change.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

const TXT = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');

async function ouvrirMesure(page, appli, mode = 'intermediaire') {
  const erreurs = await ouvrirTopo(page, { mode, appli });
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  return erreurs;
}

test.describe('PC', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('Topo Bureau : accroches multiples + Ortho N S E O dans la Mesure rapide', async ({ page }) => {
    const erreurs = await ouvrirMesure(page, 'bureau', 'expert');
    const ecran = page.locator('#mesure-rapide');
    const barre = ecran.locator('.barre-dessin-mesure');
    await expect(barre.locator('button[data-accroche]')).toHaveCount(7); // + Centre, + Perpend. (Expert)
    await expect(barre.locator('button[data-accroche="point"]')).toHaveClass(/actif/);
    // Centre pts et Manuel restent à part ; plus de boutons Sommet / Milieu… dans l'ancienne barre
    await expect(ecran.locator('[data-action="accroche-mesure"][data-valeur="manuel"]')).toHaveCount(1);
    await expect(ecran.locator('[data-action="accroche-mesure"][data-valeur="sommet"]')).toHaveCount(0);
    // Ortho N S E O : point 1, puis un clic en biais dans le vide → même Nord que le point 1
    await barre.locator('[data-action="ortho-zero"]').click();
    await expect(barre.locator('[data-action="ortho-zero"]')).toHaveClass(/actif/);
    await cliquer(page, 574, 560);
    await cliquer(page, 820, 520);
    await expect(ecran).toContainText('Points (2)');
    const lignes = ecran.locator('tbody tr');
    await expect(lignes.nth(1)).toContainText('1117000.000');
    // F8 coupe l'Ortho (N S E O → rien, pas de repère choisi)
    await page.keyboard.press('F8');
    await expect(barre.locator('[data-action="ortho"]')).not.toHaveClass(/actif/);
    // Manuel puis retour aux accroches : un bouton d'accroche remet les accroches multiples
    await ecran.locator('[data-action="accroche-mesure"][data-valeur="manuel"]').click();
    await expect(ecran.locator('[data-action="accroche-mesure"][data-valeur="manuel"]')).toHaveClass(/actif/);
    await barre.locator('button[data-accroche="point"]').click();
    await expect(ecran.locator('[data-action="accroche-mesure"][data-valeur="manuel"]')).not.toHaveClass(/actif/);
    await expect(barre.locator('button[data-accroche="point"]')).toHaveClass(/actif/);
    if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/mesure-souris.png' });
    expect(erreurs).toEqual([]);
  });
});

test.describe('PC sans accroche', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('0.505.0 (n° 180) : Topo Web, rien d\'accroché ou aucune accroche allumée : le point est pris sous le clic', async ({ page }) => {
    const erreurs = await ouvrirMesure(page, 'web', 'intermediaire');
    const ecran = page.locator('#mesure-rapide');
    const barre = ecran.locator('.barre-dessin-mesure');
    // Accroche Point allumée, clic dans le vide : point libre.
    await cliquer(page, 820, 420);
    await expect(ecran).toContainText('Points (1)');
    // Plus aucune accroche allumée : le clic pose quand même le point.
    while (await barre.locator('button[data-accroche].actif').count()) await barre.locator('button[data-accroche].actif').first().click();
    await cliquer(page, 900, 470);
    await expect(ecran).toContainText('Points (2)');
    expect(erreurs).toEqual([]);
  });
});

test('Topo Android : la Mesure rapide garde ses accroches de tablette', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirMesure(page, 'android');
  const ecran = page.locator('#mesure-rapide');
  await expect(ecran.locator('.barre-dessin-mesure')).toHaveCount(0);
  await expect(ecran.locator('[data-action="accroche-mesure"][data-valeur="sommet"]')).toHaveCount(1);
  expect(erreurs).toEqual([]);
});

test.describe('PC Réseaux', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('Topo Web : Réseaux › Point par point avec les accroches et l\'Ortho de Plans de chantier', async ({ page }) => {
    const erreurs = await ouvrirTopo(page, { mode: 'expert' });
    await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
    await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
    await page.keyboard.press('Escape');
    await page.locator('.tuile-appli[data-appli="reseaux"]').click();
    const ecran = page.locator('#reseaux-ecran');
    await ecran.locator('[data-action="mode-reseau"][data-valeur="points"]').click();
    const barre = ecran.locator('.barre-dessin-mesure');
    await expect(barre.locator('button[data-accroche]')).toHaveCount(7);
    await expect(ecran.locator('[data-action="accroche-reseau"]')).toHaveCount(0);
    await barre.locator('[data-action="ortho-zero"]').click();
    await cliquer(page, 574, 560);
    await cliquer(page, 820, 520);
    await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(2);
    await expect(ecran.locator('.points-reseau tbody tr').nth(1)).toContainText('1117000.000');
    expect(erreurs).toEqual([]);
  });
});
