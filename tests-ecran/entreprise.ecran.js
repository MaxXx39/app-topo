// 0.406.0 (demande n° 42) : Réglages › Entreprise : appli neutre sans fichier, import du fichier entreprise (logos, couleurs),
// logo proposé dans le cartouche, export du fichier.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ouvrirTopo } from './outils.js';

const image = `data:image/jpeg;base64,${readFileSync(new URL('../outils-dev/entreprise-perrin/logo-perrin.jpg', import.meta.url)).toString('base64')}`;
const FICHIER = JSON.stringify({
  type: 'topo-entreprise', version: 1, exporteLe: '2026-12-03T10:00:00.000Z',
  entreprise: { nom: 'Essai SA', logos: [{ id: 'perrin', nom: 'Perrin', image }], logoDefaut: 'perrin', couleurs: { engins: '#f4b000', jaune: '#f5c518', orange: '#f2a20c', toupie: '#2a55a8', pdf: '#f5c518' }, sousDossiers: ['A', 'B', 'Autre'] },
  listes: { adresses: ['bureau@essai.ch'] },
});

test('Réglages › Entreprise : neutre, puis import du fichier entreprise', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  page.on('dialog', (d) => d.accept()); // confirmation de l'import
  await page.locator('[data-pied="reglages"]').click();
  await page.locator('[data-page-reglages="entreprise"]').click();
  await expect(page.locator('[data-zone="resume-entreprise"]')).toHaveText('aucune (appli neutre)');
  await page.locator('[data-action="entreprise"]').click();
  await page.locator('.fenetre-code [data-champ="code"]').fill('1196');
  await page.locator('.fenetre-code [data-cle="valider"]').click();
  const fenetre = page.locator('dialog.fenetre-entreprise[open]');
  await expect(fenetre).toBeVisible();
  await expect(fenetre).toContainText('Aucun logo.');
  await page.screenshot({ path: 'test-results/entreprise-vide.png' });
  await fenetre.locator('input[data-action-fichier="importer"]').setInputFiles({ name: 'Essai_entreprise.json', mimeType: 'application/json', buffer: Buffer.from(FICHIER) });
  await expect(fenetre).toHaveCount(0);
  await expect(page.locator('[data-zone="resume-entreprise"]')).toHaveText('Essai SA · 1 logo(s)');
  const listes = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-listes-partagees')));
  expect(listes.entreprise.nom).toBe('Essai SA');
  expect(listes.adresses).toEqual(['bureau@essai.ch']);
  expect(listes.dates.entreprise).toBeTruthy(); // partie datée : part sur Drive
  // Rouvrir : le logo est là, avec « par défaut » coché ; changer le nom puis Enreg.
  await page.locator('[data-action="entreprise"]').click();
  await expect(fenetre.locator('.ligne-logo-entreprise img')).toHaveCount(1);
  await expect(fenetre.locator('[data-ent-defaut]')).toBeChecked();
  await page.screenshot({ path: 'test-results/entreprise-perrin.png' });
  await fenetre.locator('[data-ent="nom"]').fill('Essai 2 SA');
  await fenetre.locator('[data-action="enregistrer"]').click();
  await expect(page.locator('[data-zone="resume-entreprise"]')).toHaveText('Essai 2 SA · 1 logo(s)');
  expect(erreurs).toEqual([]);
});
