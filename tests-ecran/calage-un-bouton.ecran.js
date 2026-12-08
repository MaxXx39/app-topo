// 0.447.0 (demandes n° 125, 126) : Calage de plans : un seul « Caler un nouveau plan » ; un seul bouton de fichier (PDF ou
// DXF) ; plus de « plan déjà dans le projet » ; plan en MN95 reconnu (« Ranger tel quel ») ; la référence à l'étape 2.
// Projet › Import › « Plan PDF / DXF » ouvre le Calage.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';
import { creerProjet, ecrireFichierProjet } from '../src/projet/projet.js';

const dxf = (x0, y0) => {
  const l = ['0', 'SECTION', '2', 'ENTITIES'];
  for (let i = 0; i < 5; i++) l.push('0', 'LINE', '8', 'MURS', '10', String(x0 + i * 10), '20', String(y0), '30', '0', '11', String(x0 + i * 10), '21', String(y0 + 20), '31', '0');
  l.push('0', 'ENDSEC', '0', 'EOF');
  return Buffer.from(l.join('\r\n'), 'latin1');
};

test.use({ viewport: { width: 1366, height: 900 } });

test('Calage : un seul bouton, MN95 reconnu, référence à l\'étape 2', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="calage"]').click();
  const cal = page.locator('dialog.page-calage[open]');
  await expect(cal.locator('[data-action="deja-cale"]')).toHaveCount(0);
  await cal.locator('[data-action="nouveau"]').click();
  // Un seul bouton de fichier, PDF et DXF ; plus de liste « plan déjà dans le projet ».
  const fichier = cal.locator('input[data-action="fichier"]');
  await expect(fichier).toHaveCount(1);
  expect(await fichier.getAttribute('accept')).toContain('.pdf');
  expect(await fichier.getAttribute('accept')).toContain('.dxf');
  await expect(cal.locator('select[data-champ="plan-projet"]')).toHaveCount(0);
  await expect(cal.locator('select[data-champ="reference"]')).toHaveCount(0);
  // Plan local (pas MN95) : « Référence → » ouvre l'étape 2 avec le choix de la référence.
  await fichier.setInputFiles({ name: 'local.dxf', mimeType: 'application/dxf', buffer: dxf(100, 200) });
  await expect(cal.locator('[data-action="passer-deja-cale"]')).toHaveCount(0);
  await cal.locator('.pied-calage [data-aller="reference"]').click();
  await expect(cal.locator('.etapes-calage button.actif')).toHaveText('2 Référence');
  await expect(cal.locator('select[data-champ="reference"]')).toBeVisible();
  await page.screenshot({ path: 'tests-ecran/tmp/calage-reference.png' });
  // Retour au plan, puis un plan en MN95 : reconnu, « Ranger tel quel ».
  await cal.locator('.pied-calage [data-aller="plan"]').click();
  await cal.locator('input[data-action="fichier"]').setInputFiles({ name: 'mn95.dxf', mimeType: 'application/dxf', buffer: dxf(2600000, 1200000) });
  await expect(cal.locator('[data-action="passer-deja-cale"]')).toBeVisible();
  await page.screenshot({ path: 'tests-ecran/tmp/calage-mn95.png' });
  // 0.457.0 (n° 131) : « Ranger tel quel » range le plan tout de suite (message, étape « Terminé », plan dans la liste).
  await cal.locator('[data-action="passer-deja-cale"]').click();
  await expect(page.locator('#message-flottant')).toContainText('importé (déjà calé) et rangé');
  await cal.locator('[data-aller="liste"]').first().click();
  await expect(cal).toContainText('mn95');
  expect(erreurs).toEqual([]);
});

test('Projet › Import : « Plan PDF / DXF » ouvre Calage de plans', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.getByRole('button', { name: 'Ouvrir', exact: true }).click();
  await page.locator('input[data-champ="fichier-projet"]').setInputFiles({ name: 'p.topo.json', mimeType: 'application/json', buffer: Buffer.from(ecrireFichierProjet(creerProjet('Essai'))) });
  await page.locator('.grille-parties-projet button', { hasText: 'Import' }).first().click();
  const bouton = page.locator('[data-action="importer-plan-cale"]');
  await expect(bouton).toContainText('Plan PDF / DXF');
  await expect(page.locator('input[data-champ="fichier-plan-pdf"]')).toHaveCount(0);
  await bouton.click();
  const cal = page.locator('dialog.page-calage[open]');
  await expect(cal.locator('input[data-action="fichier"]')).toHaveCount(1);
  expect(erreurs).toEqual([]);
});
