// 0.494.0 (demande n° 165) : Liste de points › « + Liste manuelle » (Intermédiaire) : on nomme la liste, on tape ses points
// (la fenêtre reste ouverte) ; Gérer › ⚙ de la liste › « Taper des points » en ajoute d'autres.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test('Liste manuelle : créer une liste et taper ses points', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'c.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.grille-parties-projet button', { hasText: 'Liste de points' }).click();
  await page.locator('[data-action="liste-manuelle"]').click();
  const nom = page.locator('dialog[open] input').first();
  await expect(nom).toHaveValue('Liste 1');
  await nom.fill('Bornes');
  await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
  const fenetre = page.locator('dialog.fenetre-liste-manuelle[open]');
  await expect(fenetre.locator('h2')).toHaveText('Liste « Bornes »');
  for (const [n, e] of [['B1', '2500000'], ['', '2500010.5']]) {
    await fenetre.locator('[data-point="nom"]').fill(n);
    await fenetre.locator('[data-point="est"]').fill(e);
    await fenetre.locator('[data-point="nord"]').fill('1117000');
    await fenetre.getByRole('button', { name: 'Ajouter' }).click();
  }
  await expect(fenetre.locator('[data-zone="ajoutes"]')).toContainText('2 points : B1, P1');
  await page.screenshot({ path: 'tests-ecran/tmp/liste-manuelle.png' });
  await fenetre.getByRole('button', { name: 'Fini' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(2);
  // Gérer › ⚙ › « Taper des points » rouvre la même fenêtre sur cette liste.
  await page.locator('[data-action="gerer-ouvrir"]').click();
  await page.locator('.bouton-engrenage[aria-label*="Bornes"]').click();
  await page.locator('[data-action="taper-points-liste"]:visible').click();
  await expect(page.locator('dialog.fenetre-liste-manuelle[open] h2')).toHaveText('Liste « Bornes »');
  expect(erreurs).toEqual([]);
});
