// 0.501.0 (n° 174) : onglet « Listes » d'une catégorie : valeurs modifiables (Ø), « + Nouvelle liste », et la liste
// ajoutée demandée par un type se choisit dans le 2e bandeau de Lever.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test('n° 174 : listes d\'une catégorie modifiables et nouvelle liste (Topo Android, Expert)', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 800, height: 1280 });
  await ouvrirTopo(page, { appli: 'android', mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.locator('.bouton-nature[data-valeur="chantier"]').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  const categorie = page.locator('.fenetre-categorie-leve');
  const taper = async (texte) => {
    const f = page.locator('dialog[open]').last();
    await f.locator('input[data-champ="texte"]').fill(texte);
    await f.locator('button[data-cle="ok"]').click();
  };
  // Réseaux › Listes : un Ø ajouté (rangé à sa place), un Ø retiré.
  await page.locator('.case-type-bandeau').click();
  await page.locator('.roue-categorie-type[data-categorie-type="reseau"]').click();
  await categorie.getByRole('tab', { name: /Listes/ }).click();
  await categorie.locator('[data-plus-valeur="diametre"]').click();
  await taper('110');
  await expect(categorie.locator('[data-retirer-valeur="110"][data-liste="diametre"]')).toBeVisible();
  await categorie.locator('[data-plus-valeur="diametre"]').click();
  await taper('abc');
  await expect(categorie.locator('[data-zone="erreur"]')).toContainText('Ø illisible');
  await categorie.locator('[data-retirer-valeur="1000"][data-liste="diametre"]').click();
  await expect(categorie.locator('[data-retirer-valeur="1000"][data-liste="diametre"]')).toHaveCount(0);
  await categorie.locator('[data-retour]').click();
  // Routes › Listes : nouvelle liste « État » avec deux valeurs, puis cochée dans le type Bordures.
  await page.locator('.roue-categorie-type[data-categorie-type="routes"]').click();
  await categorie.getByRole('tab', { name: /Listes/ }).click();
  await categorie.locator('[data-nouvelle-liste]').click();
  await taper('État');
  for (const v of ['Bon', 'Usé']) {
    await categorie.locator('[data-plus-valeur="perso:État"]').click();
    await taper(v);
  }
  await expect(categorie.locator('.liste-categorie', { hasText: 'État' }).locator('.valeur-liste-categorie')).toHaveCount(2);
  await categorie.locator('[data-nouvelle-liste]').click();
  await taper('Nature');
  await expect(categorie.locator('[data-zone="erreur"]')).toContainText('existe déjà');
  await categorie.getByRole('tab', { name: /Types/ }).click();
  await categorie.locator('[data-modifier-type="BORD"]').click();
  await page.locator('.fenetre-nouveau-type .case-nouveau-type', { hasText: 'État' }).click();
  await page.locator('.fenetre-nouveau-type [data-enreg="modifier"]').click();
  await expect(categorie.locator('.ligne-type-categorie', { hasText: 'Bordures' }).locator('.pastille-demande', { hasText: 'État' })).toBeVisible();
  await categorie.locator('[data-retour]').click();
  // Dans Lever : Bordures demande « État » ; Tuyau propose le Ø 110 et plus le 1000.
  await page.locator('.fenetre-type-leve button', { hasText: 'Bordures' }).first().click();
  const b2 = page.locator('.bandeau-2');
  await expect(b2.locator('select[data-chantier="autre:État"] option')).toHaveText(['—', 'Bon', 'Usé']);
  await b2.locator('select[data-chantier="autre:État"]').selectOption('Usé');
  await expect(b2.locator('select[data-chantier="autre:État"]')).toHaveValue('Usé');
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve button', { hasText: 'Tuyau' }).first().click();
  const diametres = await b2.locator('select[data-chantier="diametre"] option').allTextContents();
  expect(diametres).toContain('110');
  expect(diametres).not.toContain('1000');
  // Supprimer la liste : le type ne la demande plus.
  await page.locator('.case-type-bandeau').click();
  await page.locator('.roue-categorie-type[data-categorie-type="routes"]').click();
  await categorie.getByRole('tab', { name: /Listes/ }).click();
  await categorie.locator('[data-retirer-liste="État"]').click();
  await page.locator('dialog[open]').last().getByRole('button', { name: 'Supprimer la liste' }).click();
  await expect(categorie.locator('[data-plus-valeur="perso:État"]')).toHaveCount(0);
  await categorie.getByRole('tab', { name: /Types/ }).click();
  await expect(categorie.locator('.ligne-type-categorie', { hasText: 'Bordures' }).locator('.pastille-demande', { hasText: 'État' })).toHaveCount(0);
});
