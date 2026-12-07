// 0.448.0 (demande n° 122) : Topo Tablette Windows, Réglages (Expert) : « ＋ Apprendre un bouton » de la tablette pour une
// action au choix (Enreg., programme suivant / précédent) ; liste des boutons appris (action modifiable, ✕).
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

test.use({ viewport: { width: 1280, height: 800 } });

test('Tablette Windows : apprendre un bouton pour « Enreg. », changer son action, l\'oublier', async ({ page }) => {
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  const ordres = () => page.evaluate(() => window.__messagesWindows.filter((m) => m.fonction === 'apprendreBouton').map((m) => m.args[0]));
  await page.locator('[data-pied="reglages"]').click();
  const zone = page.locator('.boutons-tablette-reglages');
  await expect(zone).toBeVisible();
  await expect(zone).toContainText('Boutons de la tablette');
  // Rien d'appris : le choix de l'action et « ＋ Apprendre un bouton ».
  await expect(zone.locator('[data-champ="action-nouveau-bouton"]')).toHaveValue('enreg');
  await zone.locator('[data-action="apprendre-bouton-tablette"]').click();
  expect(await ordres()).toEqual(['nouveau:enreg']);
  await expect(zone).toContainText('Appuie maintenant sur le bouton de la tablette');
  // Windows a retenu la touche Entrée (code 13) pour « Enreg. ».
  await page.evaluate(() => window.__topoWindows.boutons({ boutons: [{ code: 13, action: 'enreg' }], apprend: '', erreur: '' }));
  await expect(zone).toContainText('Entrée (code 13)');
  await expect(zone.locator('[data-champ="action-bouton-tablette"]')).toHaveValue('enreg');
  if (process.env.IMAGES) await page.screenshot({ path: 'tests-ecran/tmp/boutons-tablette.png' });
  // Changer son action, puis l'oublier.
  await zone.locator('[data-champ="action-bouton-tablette"]').selectOption('programme-suivant');
  await zone.locator('[data-action="retirer-bouton-tablette"]').click();
  expect(await ordres()).toEqual(['nouveau:enreg', 'action:13:programme-suivant', 'retirer:13']);
  // 2e bouton pour « Programme précédent ».
  await zone.locator('[data-champ="action-nouveau-bouton"]').selectOption('programme-precedent');
  await zone.locator('[data-action="apprendre-bouton-tablette"]').click();
  expect((await ordres()).at(-1)).toBe('nouveau:programme-precedent');
  expect(erreurs).toEqual([]);
});

test('Tablette Windows : la page dit à Windows quand elle attend la touche « Enreg. »', async ({ page }) => {
  await ouvrirTopo(page, { appli: 'tablette-windows', mode: 'expert' });
  // Le pont transmet activerToucheVolume (avant la 0.448.0 il ne faisait rien sous Windows).
  await page.evaluate(() => window.AppliAndroid.activerToucheVolume(true));
  const msg = await page.evaluate(() => window.__messagesWindows.filter((m) => m.fonction === 'activerToucheVolume').map((m) => m.args[0]));
  expect(msg.at(-1)).toBe(true);
});
