// 0.414.0 (demande n° 66) : Réseaux : nouveau type, Ø tronçon par tronçon, coupe sur un point ou à l'endroit touché.
import { test, expect } from '@playwright/test';
import { ouvrirTopo, cliquer } from './outils.js';

test.use({ viewport: { width: 1280, height: 900 } });

test('Réseaux : ＋ Type, Ø par tronçon, coupe sur un point et à l\'endroit touché', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { mode: 'expert' });
  const txt = ['1\t2500000.000\t1117000.000\t400.000', '2\t2500020.000\t1117000.000\t399.800', '3\t2500040.000\t1117000.000\t399.600', '4\t2500020.000\t1117010.000\t401.000'].join('\r\n');
  await page.locator('input[data-champ="fichier-points"]').setInputFiles({ name: 'cana.txt', mimeType: 'text/plain', buffer: Buffer.from(txt) });
  await page.locator('dialog[open] button', { hasText: 'Liste de points' }).click();
  await page.keyboard.press('Escape');
  await page.locator('.tuile-appli[data-appli="reseaux"]').click();
  const ecran = page.locator('#reseaux-ecran');
  await ecran.locator('[data-action="mode-reseau"][data-valeur="points"]').click();
  { const bp = ecran.locator('[data-action="accroche-reseau"][data-valeur="point"]'); if (await bp.count()) await bp.click(); else await expect(ecran.locator('.barre-dessin-mesure button[data-accroche="point"]')).toHaveClass(/actif/); } // 0.484.0 : à la souris, Point est allumé au départ
  // Les 3 points en ligne (plan recadré sur les points : 20 m = 330 px).
  for (const x of [574, 904, 1234]) await cliquer(page, x, 560);
  await expect(ecran.locator('[data-champ="fe-point-reseau"]')).toHaveCount(3);

  // Nouveau type « Fibre » (nom + couleur), choisi tout de suite.
  await ecran.locator('[data-action="nouveau-type-reseau"]').click();
  await ecran.locator('[data-champ="nom-type-reseau"]').fill('Fibre');
  await ecran.locator('[data-action="ajouter-type-reseau"]').click();
  await expect(ecran.locator('.puce-type.actif')).toHaveText('Fibre');
  await expect(ecran.locator('[data-champ="nom-reseau"]')).toHaveValue('Fibre-1');

  // Ø du réseau 200, le 2e tronçon (vers le point 3) en 315.
  await ecran.locator('[data-champ="diametre-reseau"]').fill('200');
  await ecran.locator('[data-champ="diametre-point-reseau"][data-index="2"]').fill('315');
  await page.locator('button:visible', { hasText: 'Enregistrer le réseau' }).first().click();
  await expect(ecran.locator('h3', { hasText: 'Fibre-1' })).toContainText('Ø200–315');

  // Tableau des tronçons : le 1er passe à 250.
  const troncon1 = ecran.locator('[data-champ="diametre-troncon-reseau"][data-index="1"]');
  await expect(troncon1).toHaveValue('');
  await troncon1.fill('250');
  await troncon1.press('Tab');
  await expect(ecran.locator('h3', { hasText: 'Fibre-1' })).toContainText('Ø250–315');

  // Coupe sur le point 3 (fin du réseau), puis à l'endroit touché (10 m du début).
  await ecran.locator('[data-action="coupe-sommet-reseau"][data-valeur="2"]').click();
  await expect(ecran.locator('.barre-abscisse strong')).toHaveText(/^40(\.0+)? m$/);
  await cliquer(page, 739, 600);
  await expect(ecran.locator('.barre-abscisse strong')).toHaveText(/^10(\.0+)? m$/);
  await expect(ecran.locator('.svg-coupe-reseau')).toContainText('Ø250');
  expect(erreurs).toEqual([]);
});
