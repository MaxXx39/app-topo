// 0.408.0 : corrections pour les chefs d'équipe (demandes n° 45, 47, 48, 50, 52, 53, 55, 56), Topo Android simulé.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const POSITION = { est: 2500000, nord: 1118000, altitude: 430 };
/** Envoie un état du récepteur comme l'APK. */
async function recepteur(page, etat) {
  await page.evaluate((e) => window.recevoirEtatRecepteur(e), { connecte: true, recu: true, position: POSITION, nbSatellites: 20, ...etat });
}

test('Base : Lever ouvre un levé chantier du jour, sans « appui long = durée », cause du refus exacte', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'base' });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.waitForTimeout(800);
  // n° 48 : pas de « Que lèves-tu ? » ni de fenêtre du nom ; n° 51 : nom date + nature.
  await expect(page.getByText('Que lèves-tu ?')).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toHaveCount(0);
  const date = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; });
  await expect(page.locator('#leve-direct')).toContainText(`LV-${date}`);
  // n° 50 : récepteur en flottant, inclinaison prête : « pas en FIXE » seulement.
  await recepteur(page, { qualite: 5, inclinaisonPrete: true, autorise: false });
  const enreg = page.locator('[data-nav="action"][data-cle="prendre"]').first();
  await expect(enreg).toBeVisible();
  // n° 47 : pas de rappel « appui long = durée » en Base.
  expect(await enreg.evaluate((b) => getComputedStyle(b, '::after').content)).toBe('none');
  await enreg.click({ force: true });
  await expect(page.locator('.message, .message-haut, [role="status"]').filter({ hasText: 'récepteur pas en FIXE' }).first()).toBeVisible();
  await page.screenshot({ path: 'test-results/base-lever.png' });
  expect(erreurs).toEqual([]);
});

test('Intermédiaire : Implanter s\'ouvre sur Point, rôle de Lever gardé, « Fermer l\'appli » à droite, appui long sur Points', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  // n° 55 : Réglages à gauche, « Fermer l'appli » à droite.
  const pied = page.locator('.pied-applis .bouton-pied-applis');
  await expect(pied.first()).toHaveAttribute('data-pied', 'reglages');
  // n° 45 : Implanter commence sur « Point » (pas « Surface » sans surface).
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.waitForTimeout(800);
  await expect(page.getByText('Choisis une surface dans la liste')).toHaveCount(0);
  await expect(page.getByText('en attente de la position')).toHaveCount(0);
  // n° 53 : appui long sur « Points » : message en haut.
  const points = page.locator('[data-action="listes-points"]').first();
  const b = await points.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(900);
  await page.mouse.up();
  await expect(page.getByText(/points sont (cachés|remontrés)/).first()).toBeVisible();
  // n° 56 : Stock : le rôle est retenu quand on va ailleurs et qu'on revient (0.513.0 : sans contour, « Contour »).
  await page.locator('[data-nav="appli"]').first().click();
  await page.locator('.tuile-appli[data-appli="stock"]').click(); // 0.492.0 (n° 160) : appli Stock
  await page.waitForTimeout(800);
  await page.locator('[data-action="nouvelleSurface"][data-valeur="stock"]').click();
  await page.locator('.fenetre-categorie-stock').getByRole('button', { name: 'Sans catégorie' }).click(); // 0.513.0
  const nom = page.locator('dialog[open] input[type="text"]');
  const date = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; });
  await expect(nom).toHaveValue(new RegExp(`${date}-Stock`)); // n° 51
  await page.locator('dialog[open]').getByRole('button', { name: /OK|Enreg/ }).first().click();
  // 0.513.0 (n° 158) : un stock sans contour fermé reste sur « Contour » (Point refusé) : il revient sur « Contour ».
  // 0.515.0 : attendre le bouton Point du bandeau du stock (sinon le bouton caché du panneau était pris).
  const pointStock = page.locator('.role-stock[data-role="isole"]');
  await expect(pointStock).toBeVisible();
  await pointStock.click({ force: true });
  await page.locator('[data-nav="appli"]').first().click();
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.waitForTimeout(500);
  await page.locator('[data-nav="appli"]').first().click();
  await page.locator('.tuile-appli[data-appli="stock"]').click();
  await page.waitForTimeout(500);
  // 0.538.0 (n° 201 R28) : sans fermer l'appli, Stock reprend tout de suite le stock en cours (plus la liste).
  await expect(page.locator('.ligne-levee-ouverture')).toHaveCount(0);
  await expect(page.locator('[data-action="role"][data-role="contour"]:visible').first()).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Continuer sur/ }).click().catch(() => {});
  await page.locator('.tuile-appli[data-appli="stock"]').click();
  await page.waitForTimeout(800);
  // 0.492.0 (n° 158) : l'ouverture montre la liste ; toucher le stock le reprend.
  await page.locator('.ligne-levee-ouverture').first().click();
  await expect(page.locator('[data-action="role"][data-role="contour"]:visible').first()).toHaveAttribute('aria-pressed', 'true');
  expect(erreurs).toEqual([]);
});

test('Mesure rapide : « Tout effacer » demande avant de vider, « ↶ Retirer »', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="mesure"]').click();
  await page.waitForTimeout(800);
  await recepteur(page, { qualite: 4, inclinaisonPrete: true, autorise: true, ageCorrections: 1 });
  await page.getByRole('button', { name: /Lever au récepteur/ }).click();
  const gnss = page.locator('[data-nav="action"][data-cle="mesure-gnss"]').first();
  await gnss.click();
  await recepteur(page, { qualite: 4, inclinaisonPrete: true, autorise: true, ageCorrections: 1, position: { ...POSITION, est: POSITION.est + 5 } });
  await gnss.click();
  await expect(page.locator('[data-cle="mesure-annuler"]').first()).toContainText('↶ Retirer');
  // 0.435.0 (n° 103) : « ＋ Point (Vol −) » prend le point, « Enreg. » de la bande enregistre la mesure.
  await expect(gnss).toContainText('＋ Point');
  await expect(page.locator('[data-cle="mesure-enreg"]').first()).toBeEnabled();
  await page.screenshot({ path: 'test-results/mesure-bande-enreg.png' });
  const effacer = page.locator('[data-cle="mesure-raz"]').first();
  await expect(effacer).toContainText('Tout effacer');
  await effacer.click();
  const question = page.locator('dialog[open]');
  await expect(question).toContainText('Effacer les 2 points de la mesure ?');
  await page.screenshot({ path: 'test-results/tout-effacer.png' });
  await question.getByRole('button', { name: 'Garder' }).click();
  await expect(effacer).toBeEnabled();
  await effacer.click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Tout effacer' }).click();
  await expect(effacer).toBeDisabled();
  expect(erreurs).toEqual([]);
});

test('Implanter : accroche Manuel = doigt qui pointe (n° 54)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.waitForTimeout(800);
  const manuel = page.locator('.bouton-accroche[data-valeur="manuel"]').first();
  await expect(manuel).toBeVisible();
  // doigt (ongle orange en haut), plus la main de Drive
  await expect(manuel.locator('circle.repere')).toHaveCount(1);
  if (process.env.IMAGES) await manuel.locator('..').screenshot({ path: `${process.env.IMAGES}/manuel.png` });
  expect(erreurs).toEqual([]);
});
