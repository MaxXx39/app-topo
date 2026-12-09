// 0.485.0 (demande n° 156) : Calage de plans à la souris : accroches à cocher (Sommet, Milieu, Croisement, Centre, Ligne)
// comme dans les autres applis.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const dxf = (x0, y0) => {
  const l = ['0', 'SECTION', '2', 'ENTITIES'];
  for (let i = 0; i < 5; i++) l.push('0', 'LINE', '8', 'MURS', '10', String(x0 + i * 10), '20', String(y0), '30', '0', '11', String(x0 + i * 10), '21', String(y0 + 20), '31', '0');
  l.push('0', 'ENDSEC', '0', 'EOF');
  return Buffer.from(l.join('\r\n'), 'latin1');
};

test.use({ viewport: { width: 1366, height: 900 } });

test('Calage à la souris : accroches à cocher', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="calage"]').click();
  const cal = page.locator('dialog.page-calage[open]');
  await cal.locator('[data-action="nouveau"]').click();
  await cal.locator('input[data-action="fichier"]').setInputFiles({ name: 'local.dxf', mimeType: 'application/dxf', buffer: dxf(100, 200) });
  await cal.locator('.pied-calage [data-aller="reference"]').click();
  await cal.locator('input[data-action="fichier-ref"]').setInputFiles({ name: 'ref.dxf', mimeType: 'application/dxf', buffer: dxf(2600000, 1200000) });
  await cal.locator('[data-action="enregistrer-reference"]').click();
  const sel = cal.locator('select[data-champ="reference"]');
  const valeur = await sel.locator('option').nth(2).getAttribute('value');
  await sel.selectOption(valeur);
  await cal.locator('.pied-calage [data-aller="caler"]').click();
  const acc = cal.locator('[data-accroche-calage]');
  await expect(acc).toHaveCount(5);
  await expect(cal.locator('[data-accroche-calage="sommet"]')).toHaveClass(/actif/);
  await expect(cal.locator('[data-accroche-calage="milieu"]')).not.toHaveClass(/actif/);
  await cal.locator('[data-accroche-calage="milieu"]').click();
  await expect(cal.locator('[data-accroche-calage="milieu"]')).toHaveClass(/actif/);
  await expect(cal.locator('[data-accroche-calage="sommet"]')).toHaveClass(/actif/);
  await cal.locator('[data-accroche-calage="sommet"]').click();
  await expect(cal.locator('[data-accroche-calage="sommet"]')).not.toHaveClass(/actif/);
  await page.screenshot({ path: 'tests-ecran/tmp/calage-accroches-souris.png' });
  // Milieu seul : un clic près du milieu du 1er trait du plan reçu donne le 1er point.
  const vues = cal.locator('.vues-calage canvas');
  const consigne = cal.locator('[data-zone="consigne"]');
  const avant = await consigne.textContent().catch(() => '');
  const boite = await vues.first().boundingBox();
  await page.mouse.click(boite.x + 21, boite.y + boite.height * 0.5);
  await expect.poll(async () => consigne.textContent().catch(() => '')).not.toBe(avant);
  // 0.485.0 (n° 155) : fond swisstopo (référence en MN95) et calques masqués.
  const photo = cal.locator('[data-fond-calage="ortho"]');
  await photo.click();
  await expect(photo).toHaveClass(/actif/);
  await photo.click();
  await expect(photo).not.toHaveClass(/actif/);
  await cal.locator('.menu-calques-calage > summary').click();
  const casePlan = cal.locator('input[data-calque-calage="plan"][value="MURS"]');
  await expect(casePlan).toBeChecked();
  await expect(cal.locator('input[data-calque-calage="ref"][value="MURS"]')).toBeChecked();
  await casePlan.uncheck();
  await expect(cal.locator('[data-zone="compte-masques"]')).toHaveText(' (1)');
  await page.screenshot({ path: 'tests-ecran/tmp/calage-calques.png' });
  await cal.locator('[data-action="calques-tous"]').click();
  await expect(cal.locator('[data-zone="compte-masques"]')).toHaveText('');
  await cal.locator('.menu-calques-calage > summary').click();
  // Geler : toucher un trait de la référence masque son calque.
  await cal.locator('[data-action="geler-calage"]').click();
  const boiteRef = await cal.locator('[data-toile="ref"]').boundingBox();
  await page.mouse.click(boiteRef.x + 21, boiteRef.y + boiteRef.height * 0.5);
  await expect(cal.locator('[data-zone="compte-masques"]')).toHaveText(' (1)');
  expect(erreurs).toEqual([]);
});
