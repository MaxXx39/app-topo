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
  await f.getByRole('button', { name: 'Enregistrer' }).click();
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
  await expect(f.locator('[data-montrer]')).toHaveAttribute('aria-checked', 'true');
  await f.locator('[data-montrer]').click();
  await expect(f.locator('[data-montrer]')).toContainText('cachées');
  await f.locator('[data-fermer]').click();
  await expect(etiquettes).toHaveCount(0);
  expect(erreurs).toEqual([]);
});

// 0.525.0 (n° 179, essai du 10.12) : interrupteur par règle, étiquette d'exemple, groupe de points avec un titre,
// points choisis entourés, « Rectangle », « Par type », une étiquette cachée ou réécrite.
for (const [appli, w, h] of [['web', 1280, 800], ['android', 600, 960]]) {
  test(`Étiquettes (${appli} ${w}) : groupe de points, rectangle, étiquette réglée à part`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const erreurs = await ouvrirTopo(page, { mode: 'expert', appli });
    await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'pts.txt', mimeType: 'text/plain', buffer: Buffer.from(TXT) });
    await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
    await page.keyboard.press('Escape');
    if (appli !== 'web') await page.locator('.tuile-appli[data-appli="plan"]').click();
    const bouton = page.locator('#plan [data-action="etiquettes-points"]');
    await bouton.click();
    const f = page.locator('dialog.fenetre-etiquettes');
    // Nouveau groupe : titre, étiquette d'exemple qui suit les réglages.
    await f.getByRole('button', { name: '＋ Nouveau groupe de points' }).click();
    await expect(f.locator('.exemple-etiq svg')).toBeVisible();
    await f.locator('[data-nom-regle]').fill('Regards EU');
    await f.locator('[data-ecrire="estNord"]').click();
    await expect(f.locator('.exemple-etiq')).toContainText('E 2500000.000');
    await expect(f.locator('[data-nom-regle]')).toHaveValue('Regards EU');
    await f.locator('[data-ecrire="estNord"]').click();
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/etiq-${appli}-1-groupe.png` });
    await f.locator('[data-main-regle]').click();
    const bandeau = page.locator('.bandeau-toucher-etiquettes');
    await expect(bandeau).toContainText('Regards EU · 0 point(s)');
    // Rectangle : tout le plan → les 3 points, entourés.
    await bandeau.locator('[data-mode="cadre"]').click();
    const zone = await page.locator('#plan svg.plan').boundingBox();
    await page.mouse.move(zone.x + 6, zone.y + zone.height - 120); // en bas à gauche : le bandeau est en haut
    await page.mouse.down();
    await page.mouse.move(zone.x + zone.width - 8, zone.y + 8, { steps: 6 });
    await page.mouse.up();
    await expect(bandeau).toContainText('3 point(s)');
    await expect(page.locator('#plan .point-choisi-etiquette')).toHaveCount(3);
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/etiq-${appli}-2-choisis.png` });
    await bandeau.locator('[data-terminer]').click();
    await expect(page.locator('#plan .point-choisi-etiquette')).toHaveCount(0);
    const etiquettes = page.locator('#plan .etiquettes-points .etiquette-point');
    await expect(etiquettes).toHaveCount(3);
    // Toucher une étiquette : la cacher ; une autre : écrire un texte.
    await etiquettes.first().locator('.corps-etiquette').click();
    await page.locator('dialog[open] button', { hasText: 'Cacher cette étiquette' }).click();
    await expect(etiquettes).toHaveCount(2);
    await etiquettes.first().locator('.corps-etiquette').click();
    await page.locator('dialog[open] button', { hasText: 'Écrire un autre texte' }).click();
    await page.locator('dialog[open] input').fill('Regard à refaire');
    await page.locator('dialog[open]').getByRole('button', { name: 'OK' }).first().click();
    await expect(etiquettes.first()).toContainText('Regard à refaire');
    // La fenêtre : groupe avec son titre, interrupteur, « Tout remettre ».
    await bouton.click();
    await expect(f).toContainText('Regards EU · 3 points');
    await expect(f.locator('.marque-groupe-etiq')).toHaveText('Groupe');
    await expect(f.locator('.a-part-etiq')).toContainText('2 étiquette(s)');
    await expect(f.locator('.regle-etiq .inter-etiq')).toContainText('Montrée');
    if (process.env.IMAGES) await page.screenshot({ path: `tests-ecran/tmp/etiq-${appli}-3-liste.png` });
    await f.locator('[data-remettre]').click();
    await f.locator('.regle-etiq .inter-etiq').click();
    await expect(f.locator('.regle-etiq .inter-etiq')).toContainText('Cachée');
    await f.locator('.regle-etiq .inter-etiq').click();
    await f.locator('[data-fermer]').click();
    await expect(etiquettes).toHaveCount(3);
    expect(erreurs).toEqual([]);
  });
}
