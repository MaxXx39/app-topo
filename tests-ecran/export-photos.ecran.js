// 0.498.0 (demande n° 171) : Exporter › Photos (Intermédiaire) : un ZIP avec les photos des points, nommées comme leur
// point, et le tableau photos.csv.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

test.use({ viewport: { width: 800, height: 1280 } });

// Une toute petite image JPEG (1 × 1 point).
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

test('Exporter › Photos : ZIP des photos des points et tableau CSV (Topo Android, Intermédiaire)', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'android', mode: 'intermediaire' });
  await page.evaluate(() => { window.AppliAndroid.enregistrerFichier = (nom, type, base64) => { window.__fichier = { nom, base64 }; }; });
  const projet = creerProjet('Photos');
  projet.leves = [{ id: 'l1', nom: 'LV-chantier', importeLe: '2026-12-10T08:00:00Z', points: [{ nom: 'P-CH-1', est: 2500000, nord: 1117000, altitude: 400 }, { nom: 'P-TN-2', est: 2500010, nord: 1117000, altitude: 401 }] }];
  projet.surfaces = [{ id: 's1', nom: 'Stock 1', type: 'points', nature: 'stock', leveId: 'l1', tousLesPoints: true, points: [], contour: [], lignesRupture: [], trianglesSupprimes: [],
    photos: [{ id: 'ph1', point: 'P-CH-1', image: JPEG, miniature: JPEG, largeur: 1, hauteur: 1, legende: 'tampon', date: '2026-12-10T08:00:00Z' }, { id: 'ph2', point: 'P-CH-1', image: JPEG, miniature: JPEG, largeur: 1, hauteur: 1, legende: '', date: '2026-12-10T08:01:00Z' }] }];
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'p.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(projet)) });
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  const ex = page.locator('#exporter-projet');
  await ex.locator('[data-format-export="photos"]').click();
  await expect(ex.locator('[data-format-export="photos"]')).toHaveClass(/actif/);
  // Pas de réglages pour ce format ; ce qui n'a pas de photo à donner est grisé avec la raison.
  await expect(ex.locator('[data-zone="reglages"]')).toBeHidden();
  await ex.locator('[data-rapide="rien"]').click();
  await ex.locator('[data-element-export="l1"]').check();
  await expect(ex.locator('[data-zone="nom-fichier"]')).toContainText('.zip');
  await ex.locator('[data-action="exporter"]').click();
  await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click();
  await expect.poll(() => page.evaluate(() => window.__fichier?.nom ?? ''), { timeout: 15_000 }).toMatch(/\.zip$/);
  const texte = Buffer.from(await page.evaluate(() => window.__fichier.base64), 'base64').toString('latin1');
  expect(texte).toContain('P-CH-1.jpg');
  expect(texte).toContain('P-CH-1-2.jpg');
  expect(texte).toContain('photos.csv');
  expect(texte).toContain('P-CH-1.jpg;LV-chantier;P-CH-1;2500000.000;1117000.000;400.000;;;;tampon');
  expect(erreurs).toEqual([]);
});

test('Exporter › Photos : pas proposé en Base', async ({ page }) => {
  await ouvrirTopo(page, { appli: 'android', mode: 'base' });
  await page.getByRole('button', { name: 'Exporter', exact: true }).first().click();
  await expect(page.locator('#exporter-projet [data-format-export="pdf"]')).toBeVisible();
  await expect(page.locator('#exporter-projet [data-format-export="photos"]')).toBeHidden();
});
