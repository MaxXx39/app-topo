// 0.481.0 (n° 151, « A : les deux sens ») : un projet qui commence par un n° a son chantier dans Matériel (créé tout seul à
// l'ouverture de Matériel) ; un nouveau chantier avec un n° crée un projet vide « n° - nom » sur l'appareil.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test('Matériel : projets ↔ chantiers dans les deux sens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const erreurs = await ouvrirTopo(page, { mode: 'expert', appli: 'bureau' });
  const projet = creerProjet();
  projet.cartouche.affaire = '10 205';
  projet.cartouche.lieu = 'Pont';
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'pont.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.waitForTimeout(500);
  await page.locator('.tuile-appli[data-appli="materiel"]').click();
  const materiel = page.locator('dialog.page-materiel[open]');
  await expect(materiel).toBeVisible();
  await expect(page.getByText(/1 chantier ajouté depuis les projets/).first()).toBeVisible();
  await materiel.locator('[data-partie="chantiers"]').click();
  await expect(materiel).toContainText('Pont');
  // Chantier → projet
  await materiel.locator('[data-action="nouveau-chantier"]').click();
  await materiel.locator('[data-zone="chantier"] [name="numero"]').fill('10 206');
  await materiel.locator('[data-zone="chantier"] [name="nom"]').fill('Lac');
  await materiel.locator('[data-action="enregistrer-chantier"]').click();
  await expect(page.getByText(/projet « 10 206 - Lac » créé/).first()).toBeVisible();
  const titres = await page.evaluate(() => new Promise((ok) => {
    const d = indexedDB.open('topo');
    d.onsuccess = () => {
      const noms = [...d.result.objectStoreNames];
      const t = d.result.transaction(noms[0], 'readonly').objectStore(noms[0]).getAll();
      t.onsuccess = () => ok(t.result.map((p) => `${p.cartouche?.affaire} - ${p.cartouche?.lieu}`));
    };
  }));
  expect(titres).toContain('10 206 - Lac');
  expect(erreurs).toEqual([]);
});
