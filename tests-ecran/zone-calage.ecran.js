// 0.411.0 (demande n° 61) : Calage › Nettoyer › zone à garder : une fois fermée, on glisse un sommet (carré) pour
// l'agrandir ; le nombre d'objets gardés suit. ↶ Annuler la remet.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

// Petit DXF en MN95 : une grille de 11 × 11 petits traits (calque GRILLE), sur 100 m × 100 m.
const lignes = ['0', 'SECTION', '2', 'ENTITIES'];
for (let i = 0; i <= 10; i++) {
  for (let j = 0; j <= 10; j++) {
    const x = 2600000 + i * 10;
    const y = 1200000 + j * 10;
    lignes.push('0', 'LINE', '8', 'GRILLE', '10', String(x), '20', String(y), '30', '0', '11', String(x + 1), '21', String(y + 1), '31', '0');
  }
}
lignes.push('0', 'ENDSEC', '0', 'EOF');
const DXF = lignes.join('\r\n');

test.use({ viewport: { width: 1366, height: 900 } });

test('Calage : la zone à garder se modifie en glissant un sommet', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  await page.locator('.tuile-appli[data-appli="calage"]').click();
  // 0.447.0 (n° 126) : un seul « Caler un nouveau plan » ; le plan en MN95 est reconnu : « Ranger tel quel ».
  await page.locator('dialog.page-calage [data-action="nouveau"]').click();
  await page.locator('input[data-action="fichier"]').setInputFiles({ name: 'grille.dxf', mimeType: 'application/dxf', buffer: Buffer.from(DXF, 'latin1') });
  await page.locator('[data-action="passer-deja-cale"]').click();
  await page.locator('[data-action="nettoyer-deja-cale"]').click();
  const toile = page.locator('[data-toile="nettoyer"]');
  await expect(toile).toBeVisible();
  await page.waitForTimeout(400);
  const compteur = page.locator('.page-calage [data-zone="compteur"] .chiffre').first();
  await expect(compteur).toHaveText('121');
  await page.locator('[data-action="dessiner-zone"]').click();
  const b = await toile.boundingBox();
  const p = (fx, fy) => [b.x + b.width * fx, b.y + b.height * fy];
  // Le plan est cadré au milieu de la vue : une zone autour du centre seulement.
  const coins = [p(0.45, 0.45), p(0.55, 0.45), p(0.55, 0.55), p(0.45, 0.55)];
  for (const [x, y] of coins) await cliquer(page, x, y);
  await cliquer(page, ...coins[0]);
  const avant = Number(await compteur.textContent());
  expect(avant).toBeGreaterThan(0);
  expect(avant).toBeLessThan(121);
  // Glisser le coin bas-droit loin vers le bas à droite : la zone grandit, plus d'objets gardés.
  await page.mouse.move(...coins[2], { steps: 3 });
  await page.mouse.down();
  await page.mouse.move(...p(0.98, 0.98), { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  const apres = Number(await compteur.textContent());
  expect(apres).toBeGreaterThan(avant);
  // ↶ Annuler : la zone d'avant revient.
  await page.locator('[data-action="annuler-nettoyage"]').click();
  await expect(compteur).toHaveText(String(avant));
  // Glisser le rond du milieu du côté droit vers la droite : un sommet de plus, la zone grandit.
  await page.mouse.move(...p(0.55, 0.5), { steps: 3 });
  await page.mouse.down();
  await page.mouse.move(...p(0.9, 0.5), { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  expect(Number(await compteur.textContent())).toBeGreaterThan(avant);
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/zone-calage.png' });
  expect(erreurs).toEqual([]);
});
