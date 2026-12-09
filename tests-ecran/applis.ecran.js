// Chaque appli s'ouvre depuis la page Applications sans erreur (Topo Web, mode Expert, écran de PC).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

// [clé de la tuile, ce qui doit apparaître]
const APPLIS = [
  ['lever', 'body.mode-leve'],
  ['mesure', 'body.bande-action'],
  ['annotation', 'body.bande-action'],
  ['controle', 'body.mode-leve'],
  ['reseaux', 'body.bande-action'],
  ['materiel', 'dialog.page-materiel[open]'],
  ['calage', 'dialog.page-calage[open]'],
  ['comparer', 'dialog.page-comparateur[open]'],
  ['plans-chantier', 'dialog.page-chantier[open]'],
  ['plateformes', 'dialog.page-plateformes[open]'],
  ['metre', 'dialog.page-metre[open]'],
  ['planning', 'dialog.page-planning[open]'],
  ['calculs', 'body.mode-leve'],
  ['calculatrice', 'dialog.fenetre-calculatrice[open]'],
];

test.use({ viewport: { width: 1280, height: 900 } });

for (const [cle, attendu] of APPLIS) {
  test(`L'appli « ${cle} » s'ouvre`, async ({ page }) => {
    const erreurs = await ouvrirTopo(page, { mode: 'expert' });
    await page.locator(`.tuile-appli[data-appli="${cle}"]`).click();
    await expect(page.locator(attendu).first()).toBeAttached();
    await page.waitForTimeout(500); // laisse le temps aux erreurs éventuelles d'arriver
    expect(erreurs).toEqual([]);
  });
}
