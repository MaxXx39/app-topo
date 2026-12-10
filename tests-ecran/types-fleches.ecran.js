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
  await fenetre.locator('.roue-categorie-type[data-categorie-type="terrain"]').click();
  const categorie = page.locator('.fenetre-categorie-leve');
  await expect(categorie.locator('h2')).toHaveText('Terrain');
  await expect(categorie.locator('.ligne-type-categorie')).toHaveCount(3);
  await expect(categorie.locator('.ligne-type-categorie').nth(1)).toContainText('Talus haut');
  await expect(categorie.locator('.ligne-type-categorie').nth(1).locator('.pastille-role')).toHaveText('Ligne');
  await categorie.getByRole('button', { name: '+ Nouveau type dans Terrain' }).click();
  const nouveau = page.locator('.fenetre-nouveau-type');
  await expect(nouveau).toContainText('Nouveau type · Terrain');
  // Terrain : seule la liste « Remarque » est proposée (pas les listes de réseau).
  await expect(nouveau.locator('[data-case]')).toHaveCount(1);
  await nouveau.locator('[data-nt="nom"]').fill('Talus');
  await expect(nouveau.locator('[data-nt="abreviation"]')).toHaveValue('TA');
  await expect(nouveau.locator('[data-case]:checked')).toHaveCount(0);
  await nouveau.locator('[data-pl="ligne"]').click();
  await nouveau.locator('[data-case="remarque"]').check();
  await nouveau.getByRole('button', { name: 'Enreg. (ce projet)' }).click();
  await expect(nouveau).toHaveCount(0);
  // Retour dans la catégorie : le nouveau type y est ; ✎ le modifie (abréviation fixe).
  await expect(categorie.locator('.ligne-type-categorie')).toHaveCount(4);
  await categorie.locator('[data-modifier-type="TA"]').click();
  await expect(nouveau.locator('[data-nt="abreviation"]')).toHaveAttribute('readonly', '');
  await nouveau.locator('[data-nt="nom"]').fill('Talus milieu');
  await nouveau.getByRole('button', { name: 'Enreg.', exact: true }).click();
  await expect(categorie.locator('.ligne-type-categorie').last()).toContainText('Talus milieu');
  await categorie.locator('[data-fermer]').click();
  await expect(page.locator('.case-type-bandeau')).toContainText('Talus milieu');
  await expect(page.locator('.case-role-bandeau [data-role="ligne"]')).toHaveClass(/actif/);
  // Réseau : ses listes ; les natures se modifient (une valeur ajoutée) ; un type commun se modifie pour tout le monde.
  await page.locator('.case-type-bandeau').click();
  await page.locator('.fenetre-type-leve .roue-categorie-type[data-categorie-type="reseau"]').click();
  await categorie.getByRole('tab', { name: /Listes/ }).click();
  await expect(categorie.locator('.liste-categorie')).toHaveCount(9);
  await categorie.locator('[data-plus-nature]').click();
  await page.locator('dialog[open] input[data-champ="texte"]').fill('Fibre');
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  await expect(categorie.locator('.valeur-liste-categorie.nature')).toContainText(['EU', 'EC', 'ESP', 'Swisscom', 'Gaz', 'Elec', 'CAD', 'Éclairage', 'Autre', 'Fibre']);
  await categorie.getByRole('tab', { name: /Types/ }).click();
  await categorie.locator('[data-modifier-type="CAP"]').click();
  await expect(nouveau.locator('[data-case]')).toHaveCount(9);
  await nouveau.locator('[data-case="leveSur"]').check();
  await expect(nouveau.locator('[data-mode-type]:checked')).toHaveCount(2);
  await nouveau.getByRole('button', { name: 'Enreg.', exact: true }).click();
  await expect(categorie.locator('.ligne-type-categorie', { hasText: 'Cap de vanne' })).toContainText('Levé sur');
  // ‹ revient à la fenêtre du type.
  await categorie.locator('[data-retour]').click();
  await expect(page.locator('.fenetre-type-leve .categorie-type-leve').first()).toContainText('Talus milieu');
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
