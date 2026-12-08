// 0.404.0 (demande n° 39, étape 2) : PDF et DXF d'un plan de chantier dans la fenêtre Exporter commune, avec sa Présentation.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Plans de chantier : PDF et DXF par la fenêtre Exporter commune', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="plans-chantier"]').click();
  const pc = page.locator('dialog.page-chantier');
  await pc.locator('[data-action="nouveau"]').click();
  await page.getByRole('button', { name: 'Plan d\'installation de chantier' }).click();
  await page.getByRole('button', { name: 'OK', exact: true }).click();
  await pc.locator('[data-outil="ligne"]').first().click();
  for (const [x, y] of [[400, 400], [600, 400]]) await cliquer(page, x, y);
  await page.keyboard.press('Enter');
  await pc.locator('[data-ecran="feuille"]').click();
  await pc.locator('[data-action="feuille-pdf"]').click();
  const fenetre = page.locator('dialog.fenetre-exporter[open]');
  await expect(fenetre.locator('[data-format-export="pdf"]')).toHaveClass(/actif/);
  const chantier = fenetre.locator('.categorie-export[data-cle="chantier"]');
  await expect(chantier.locator('[data-element-export]')).toBeChecked();
  await expect(chantier).toContainText('avec sa Présentation');
  // 0.466.0 (n° 139) : seul le plan de chantier coché = pas de réglages du PDF des levés ni de « rien à dessiner »
  await expect(fenetre.locator('.note-applis-seules')).toBeVisible();
  await expect(fenetre.locator('[data-zone="feuille-prevue"]')).toBeHidden();
  await expect(fenetre.locator('.options-export')).toBeHidden();

  /** Exporter puis Enregistrer : rend le fichier téléchargé (nom, octets). */
  const exporter = async () => {
    const telechargement = page.waitForEvent('download', { timeout: 30_000 });
    await fenetre.locator('[data-action="exporter"]').click();
    await page.locator('dialog.fenetre-export[open] button[data-cle="enregistrer"]').click({ timeout: 30_000 });
    const d = await telechargement;
    const flux = await d.createReadStream();
    const morceaux = [];
    for await (const m of flux) morceaux.push(m);
    return { nom: d.suggestedFilename(), octets: Buffer.concat(morceaux) };
  };
  const pdf = await exporter();
  expect(pdf.nom).toMatch(/plan-chantier_\d{4}-\d{2}-\d{2}\.pdf$/);
  expect(pdf.octets.subarray(0, 5).toString()).toBe('%PDF-');
  await fenetre.locator('[data-format-export="dxf"]').click();
  const dxf = await exporter();
  expect(dxf.nom).toMatch(/\.dxf$/);
  expect(dxf.octets.toString('latin1')).toContain('EOF');
  expect(erreurs).toEqual([]);
});
