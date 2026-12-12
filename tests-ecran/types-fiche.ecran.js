// 0.497.0 (n° 168) : les types de la fiche du 10.12 dans Lever : grille sans nature (carré rayé), Ø « Autre… » tapé,
// Ø de gaine tapé, largeur d'une bordure, profondeur d'un cap de vanne.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, choisirNature } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test('n° 168 : types de la fiche (grille, Ø Autre, gaine, largeur) dans Lever (Topo Android)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 800, height: 1280 });
  await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  const choisir = async (nom) => {
    await page.locator('.case-type-bandeau').click();
    await page.locator('.fenetre-type-leve button', { hasText: nom }).first().click();
    await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  };
  const b2 = page.locator('.bandeau-2');
  // Les types de la fiche sont proposés, les anciennes abréviations ne le sont pas deux fois.
  await page.locator('.case-type-bandeau').click();
  const noms = await page.locator('.fenetre-type-leve .types-categorie button').allTextContents();
  for (const n of ['Borne Hydrante', 'Caniveau Grille', 'Portail', 'Haie', 'Points references']) expect(noms.some((t) => t.includes(n))).toBe(true);
  expect(noms.filter((t) => t.includes('Tuyau'))).toHaveLength(1);
  // Grille : pas de nature, Rond | Carré.
  await page.locator('.fenetre-type-leve button', { hasText: /Grille/ }).first().click();
  await choisirNature(page); // 0.536.0 (n° 201 R5) : nature à choisir
  await expect(b2.locator('.bouton-nature-a5')).toHaveCount(0);
  await expect(b2.locator('.bascule-bandeau2 button', { hasText: 'Carré' })).toBeVisible();
  // Tuyau : « Dessus tuyau | FE », Ø « Autre… » = on tape la valeur.
  await choisir('Tuyau');
  await expect(b2.locator('.bascule-bandeau2 button', { hasText: 'Dessus tuyau' })).toBeVisible();
  const diametre = b2.locator('select[data-chantier="diametre"]');
  await expect(diametre.locator('option')).toContainText(['—', '100', '125', '160', '200', '250', '300', '400', '500', '600', '800', '1000', 'Autre…']);
  await diametre.selectOption('__autre');
  await page.locator('dialog[open] input[data-champ="texte"]').fill('315');
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await expect(diametre).toHaveValue('315');
  // Câble : Ø de gaine tapé ; bordure : largeur ; cap de vanne : profondeur.
  await choisir('Câble');
  await expect(b2.locator('select[data-chantier="gaine"]')).toBeVisible(); // 0.536.0 : liste (R37)
  await choisir('Bordures');
  await expect(b2.locator('input[data-chantier="largeur"]')).toBeVisible();
  await choisir('Cap de vanne');
  await expect(b2.locator('input[data-chantier="profondeur"]')).toBeVisible();
});
