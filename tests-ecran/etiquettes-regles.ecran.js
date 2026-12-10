// 0.506.0 (n° 179, Intermédiaire) : étiquettes des points par règles : bouton « Étiquettes » du plan, règle par type,
// étiquette déplacée au doigt (gardée), « Toucher des points », interrupteur.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const TXT = ['P1\t2500000.000\t1117000.000\t400.000', 'P2\t2500020.000\t1117000.000\t399.800', 'P3\t2500040.000\t1117010.000\t399.600'].join('\r\n');

test('Étiquettes : règle « tous les points », glisser, interrupteur, toucher des points', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const erreurs = await ouvrirTopo(page, { mode: 'intermediaire', appli: 'web' });
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'pts.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  const bouton = page.locator('#plan [data-action="etiquettes-points"]');
  await expect(bouton).toBeVisible();
  await bouton.click();
  const f = page.locator('dialog.fenetre-etiquettes');
  await f.getByRole('button', { name: '＋ Nouvelle règle' }).click();
  await f.locator('[data-style="C"]').click();
  await f.getByRole('button', { name: 'Enreg.' }).click();
  await expect(f).toContainText('Tous les points · 3 points');
  await f.locator('[data-fermer]').click();
  const etiquettes = page.locator('#plan .etiquettes-points .etiquette-point');
  await expect(etiquettes).toHaveCount(3);
  await expect(etiquettes.first()).toContainText('P1');
  await expect(etiquettes.first()).toContainText('Z 400.000');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/etiquettes.png' });
  // Glisser une étiquette : elle reste à sa nouvelle place.
  const b = await etiquettes.first().locator('.corps-etiquette').boundingBox();
  await page.mouse.move(b.x + 10, b.y + 8);
  await page.mouse.down();
  await page.mouse.move(b.x + 70, b.y + 58, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await etiquettes.first().locator('.corps-etiquette').boundingBox()).x).toBeGreaterThan(b.x + 50);
  // L'interrupteur cache tout.
  await bouton.click();
  await f.locator('[data-montrer]').uncheck();
  await f.locator('[data-fermer]').click();
  await expect(etiquettes).toHaveCount(0);
  expect(erreurs).toEqual([]);
});
