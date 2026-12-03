// 0.402.0 (demande n° 40) : au démarrage, le dernier utilisateur en jaune, les 2 d'avant, puis la recherche.
import { test, expect } from '@playwright/test';
import { ouvrirTopo } from './outils.js';

const UTILISATEURS = [
  { id: 'a', nom: 'GAUSSET', prenom: 'Quentin', abreviation: 'GAQ' },
  { id: 'b', nom: 'GARCIA', prenom: 'Ana', abreviation: 'GAA' },
  { id: 'c', nom: 'DE MATOS', prenom: 'Stéphan', abreviation: 'DES' },
  { id: 'd', nom: 'ZBINDEN', prenom: 'Luc', abreviation: 'ZBL' },
];

test('Qui utilise Topo ? : derniers en haut, recherche par lettres', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 1280 });
  await page.addInitScript((u) => {
    if (sessionStorage.getItem('essai-pret')) return;
    sessionStorage.setItem('essai-pret', '1');
    localStorage.setItem('topo-listes-partagees', JSON.stringify({ utilisateurs: u }));
    localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette essai', utilisateur: 'ZBINDEN Luc', utilisateursRecents: ['ZBINDEN Luc', 'GARCIA Ana', 'DE MATOS Stéphan'] }));
  }, UTILISATEURS);
  const erreurs = await ouvrirTopo(page, { appli: 'android' });
  // La fenêtre de démarrage s'ouvre toute seule (il y a une liste d'utilisateurs).
  const fenetre = page.locator('dialog.fenetre-utilisateur[open]');
  await expect(fenetre.locator('.dernier-utilisateur')).toContainText('ZBINDEN Luc');
  await expect(fenetre.locator('.derniers-utilisateurs [data-nom]')).toHaveText([/GARCIA Ana/, /DE MATOS Stéphan/]);
  await expect(fenetre.locator('.liste-utilisateurs [data-nom]')).toHaveText([/Invité/, /GAUSSET Quentin/]);
  await fenetre.locator('.recherche-utilisateur').fill('ga');
  await expect(fenetre.locator('.liste-utilisateurs [data-nom]')).toHaveText([/GARCIA Ana/, /GAUSSET Quentin/]);
  await fenetre.locator('.recherche-utilisateur').fill('gau');
  await fenetre.locator('.recherche-utilisateur').press('Enter');
  await expect(fenetre.locator('.dernier-utilisateur')).toHaveCount(0); // étape suivante (ou fenêtre fermée)
  const app = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-appareil')));
  expect(app.utilisateur).toBe('GAUSSET Quentin');
  expect(app.utilisateursRecents).toEqual(['GAUSSET Quentin', 'ZBINDEN Luc', 'GARCIA Ana']);
  expect(erreurs).toEqual([]);
});

// 0.413.0 : clavier de Topo ouvert (Topo Tablette Windows, paysage) : les personnes trouvées restent au-dessus du clavier.
test('Qui utilise Topo ? : le clavier de Topo ne cache pas les personnes trouvées', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript((u) => {
    if (sessionStorage.getItem('essai-pret')) return;
    sessionStorage.setItem('essai-pret', '1');
    localStorage.setItem('topo-listes-partagees', JSON.stringify({ utilisateurs: u }));
    localStorage.setItem('topo-appareil', JSON.stringify({ id: 'x', nom: 'Tablette essai', utilisateur: 'ZBINDEN Luc', utilisateursRecents: ['ZBINDEN Luc', 'GARCIA Ana', 'DE MATOS Stéphan'] }));
  }, UTILISATEURS);
  const erreurs = await ouvrirTopo(page, { appli: 'tablette-windows' });
  const fenetre = page.locator('dialog.fenetre-utilisateur[open]');
  await fenetre.locator('.recherche-utilisateur').click();
  const clavier = page.locator('.clavier-topo');
  await expect(clavier).toBeVisible();
  for (const t of ['g', 'a', 'u']) await clavier.locator(`[data-touche="${t}"]`).click();
  const trouve = fenetre.locator('.liste-utilisateurs [data-nom]', { hasText: 'GAUSSET Quentin' });
  await expect(trouve).toBeVisible();
  const bas = (await trouve.boundingBox()).y + (await trouve.boundingBox()).height;
  const haut = (await clavier.boundingBox()).y;
  await page.screenshot({ path: 'tests-ecran/tmp/clavier-utilisateur.png' });
  expect(bas).toBeLessThanOrEqual(haut);
  await trouve.click();
  const app = await page.evaluate(() => JSON.parse(localStorage.getItem('topo-appareil')));
  expect(app.utilisateur).toBe('GAUSSET Quentin');
  expect(erreurs).toEqual([]);
});
