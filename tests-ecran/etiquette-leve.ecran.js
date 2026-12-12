// 0.496.0 (demandes n° 169 et n° 166) : un levé reçoit une étiquette à sa création (tous les modes), la roue ⚙ la change
// (étiquette du projet ou nouvelle) ; « Supprimer » range dans les archives, aussi en Expert (plus de « Archiver » ni de « Définitif »).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';
import { creerListeDeLevee, creerChantier } from '../src/topo/leve-direct.js';

async function ouvrir(page, mode, projet = creerProjet('Essai')) {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  return erreurs;
}

test('Base : pastille de la bande du bas, roue de la page des levés, question à la création', async ({ page }) => {
  const erreurs = await ouvrir(page, 'base');
  // Base : le levé chantier s'ouvre tout de suite, sans question ; la pastille « Étiquette » de la bande la règle.
  const pastille = page.locator('#bande-appli .etiquette-bande');
  await expect(pastille).toHaveText('Étiquette');
  await pastille.click();
  const fenetre = page.locator('dialog.fenetre-choix[open]');
  await expect(fenetre.locator('h2')).toHaveText('Étiquette du levé');
  for (const nom of ['Chantier', 'Terrain', 'Recollement', 'Libre', 'Aucune']) await expect(fenetre.getByRole('button', { name: nom, exact: true })).toBeVisible();
  await fenetre.getByRole('button', { name: 'Recollement', exact: true }).click();
  await expect(pastille).toHaveText('Recollement');
  await page.screenshot({ path: 'test-results/etiquette-bande.png' });
  // Nouvelle étiquette, gardée dans le projet.
  await pastille.click();
  await fenetre.getByRole('button', { name: '＋ Nouvelle étiquette…' }).click();
  await page.locator('dialog[open] input[type="text"]').fill('Implantation');
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await expect(pastille).toHaveText('Implantation');
  // Base : « + » crée un levé tout de suite et demande son étiquette (celle ajoutée est proposée).
  await page.locator('#bande-appli [data-cle="nouveau-levee"]').click();
  await expect(fenetre.locator('h2')).toHaveText('Étiquette du nouveau levé');
  await expect(fenetre.getByRole('button', { name: 'Implantation', exact: true })).toBeVisible();
  await fenetre.getByRole('button', { name: 'Sans étiquette', exact: true }).click();
  await expect(pastille).toHaveText('Étiquette');
  // « Changer » : l'étiquette du 1er levé est écrite sous son nom.
  await page.locator('#bande-appli [data-cle="changer-levee"]').click();
  await expect(page.locator('dialog.fenetre-levees[open]')).toContainText('Implantation');
  expect(erreurs).toEqual([]);
});

test('Expert : « Supprimer » range dans les archives (plus de suppression définitive)', async ({ page }) => {
  // 0.538.0 (n° 201 R28) : la liste des levés (avec leur roue ⚙) ne s'ouvre plus qu'à la 1re ouverture de Lever depuis le
  // lancement : le projet arrive avec un levé « Terrain » déjà fait.
  const projet = creerProjet('Essai');
  const chantier = creerChantier(projet, creerListeDeLevee(projet));
  chantier.nom = 'LV-20261212-Chantier';
  chantier.etiquette = 'Terrain';
  const erreurs = await ouvrir(page, 'expert', projet);
  await expect(page.locator('.ligne-levee-ouverture .etiquette-du-leve')).toHaveText('Terrain');
  await page.screenshot({ path: 'test-results/etiquette-ouverture.png' });
  await page.locator('.roue-levee-ouverture').click();
  const fenetre = page.locator('dialog.fenetre-choix[open]');
  await expect(fenetre.getByRole('button', { name: /^Étiquette/ })).toContainText('Terrain');
  await expect(fenetre.getByRole('button', { name: /^Archiver/ })).toHaveCount(0);
  await expect(fenetre).not.toContainText('Définitif');
  await fenetre.getByRole('button', { name: /^Supprimer/ }).click();
  await expect(fenetre).toContainText('archives');
  await fenetre.getByRole('button', { name: 'Supprimer', exact: true }).click();
  await expect(page.locator('.liste-levees-ouverture')).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
