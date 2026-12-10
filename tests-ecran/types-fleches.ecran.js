// 0.493.0 : n° 161 « + » par catégorie de la fenêtre du type (Expert) ; n° 163 flèches à la couleur de l'appli ;
// n° 164 Implanter › « + Point » : la fenêtre monte au-dessus du clavier de Topo.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

async function ouvrirProjet(page, appli, largeur, hauteur) {
  await page.setViewportSize({ width: largeur, height: hauteur });
  const erreurs = await ouvrirTopo(page, { appli, mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  return erreurs;
}

test('n° 161 : « + » d\'une catégorie, nouveau type pour ce projet (Topo Android)', async ({ page }) => {
  const erreurs = await ouvrirProjet(page, 'android', 800, 1280);
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.getByRole('button', { name: '+ Nouveau levé' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await page.locator('.case-type-bandeau').click();
  const fenetre = page.locator('.fenetre-type-leve');
  await expect(fenetre.locator('.nom-categorie-type b')).toHaveText(['Terrain', 'Réseau', 'Route, bordure', 'Bâtiment, mur', 'Végétation', 'Divers / géomètre']);
  await expect(fenetre.locator('.nom-categorie-type small').first()).toHaveText('3 types');
  // 0.500.0 (essai 0.499.0) : chaque catégorie a son fond de couleur ; les types passent à la ligne (rien à glisser vers la droite).
  const fonds = await fenetre.locator('.categorie-type-leve').evaluateAll((l) => l.map((e) => getComputedStyle(e).backgroundColor));
  expect(new Set(fonds).size).toBe(6);
  const deborde = await fenetre.locator('.types-categorie').evaluateAll((l) => l.some((e) => e.scrollWidth > e.clientWidth + 1));
  expect(deborde).toBe(false);
  await expect(fenetre.locator('.roue-categorie-type')).toHaveCount(6);
  // 0.512.0 (n° 183) : la roue ouvre la bibliothèque des types (une seule page) ; ses 3 types de Terrain.
  await fenetre.locator('.roue-categorie-type[data-categorie-type="terrain"]').click();
  const terrain = page.locator('.bibliotheque-types [data-categorie-bib="terrain"]');
  await expect(terrain.locator('.type-bib')).toHaveCount(3);
  await expect(terrain.locator('.type-bib').nth(1).locator('[data-champ-type="nom"]')).toHaveValue('Talus haut');
  await expect(terrain.locator('.type-bib').nth(1).locator('[data-champ-type="ligne"]')).toHaveValue('ligne');
  expect(erreurs).toEqual([]);
});

test('n° 163 : languette de la liste des points à la couleur de Lever ; n° 164 : « + Point » au-dessus du clavier', async ({ page }) => {
  const erreurs = await ouvrirProjet(page, 'tablette-windows', 1280, 800);
  await page.locator('.tuile-appli[data-appli="lever"]').click();
  await page.getByRole('button', { name: '+ Nouveau levé' }).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Sans étiquette' }).click(); // 0.496.0 (n° 169)
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await expect(page.locator('.languette-points')).toHaveCSS('background-color', 'rgb(234, 179, 8)');
  expect(erreurs).toEqual([]);
});

test('n° 164 : Implanter › « + Point » : la fenêtre monte au-dessus du clavier de Topo (Topo Android)', async ({ page }) => {
  const erreurs = await ouvrirProjet(page, 'android', 600, 900);
  await page.locator('.tuile-appli[data-appli="implanter"]').click();
  await page.locator('[data-action="ouvrirFormulairePoint"]').first().click();
  const fenetre = page.locator('dialog[open]');
  await fenetre.locator('[data-point="nord"]').click();
  await expect(page.locator('body.clavier-topo-ouvert')).toHaveCount(1);
  const haut = await page.evaluate(() => {
    const d = document.querySelector('dialog[open]').getBoundingClientRect();
    const c = document.querySelector('.clavier-topo')?.getBoundingClientRect() ?? { top: innerHeight };
    return { basFenetre: d.bottom, hautClavier: c.top };
  });
  expect(haut.basFenetre).toBeLessThanOrEqual(haut.hautClavier);
  expect(erreurs).toEqual([]);
});
